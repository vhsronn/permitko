// Sprint 5: the BPLO admin's settings and reports. Runs last.
const { chromium } = require('playwright');
const { execSync } = require('child_process');
const BASE = 'http://localhost:3000';
const DB = 'postgresql://postgres:postgres@127.0.0.1:54322/postgres';
const sql = q => execSync(`psql ${DB} -tA -c "${q.replace(/"/g, '\\"')}"`).toString().trim();
const asUser = (email, q) => {
  const uid = sql(`select id from auth.users where email='${email}'`);
  try {
    execSync(`psql ${DB} -tA -v ON_ERROR_STOP=1`, { input: `begin; set local role authenticated; select set_config('request.jwt.claims', '{"sub":"${uid}","role":"authenticated"}', true); ${q}; commit;`, stdio: ['pipe', 'pipe', 'pipe'] });
    return '';
  } catch (e) { return e.stderr.toString(); }
};
const seen = async (loc, t = 8000) => { try { await loc.first().waitFor({ timeout: t }); return true; } catch { return false; } };
const log = (ok, msg) => { console.log((ok ? 'PASS ' : 'FAIL ') + msg); if (!ok) process.exitCode = 1; };
async function signIn(b, email, password = 'Permit2026') {
  const ctx = await b.newContext({ viewport: { width: 1280, height: 1000 } }); const p = await ctx.newPage();
  await p.goto(BASE + '/login'); await p.fill('#email', email); await p.fill('#password', password);
  await p.click('button[type=submit]');
  return { ctx, p };
}

(async () => {
  const b = await chromium.launch();

  // ---------- PK-27: user account and role management ----------
  let { ctx, p } = await signIn(b, 'jose@example.com'); await p.waitForURL(/\/admin/);
  await p.getByRole('navigation', { name: 'Main' }).getByRole('link', { name: 'User accounts' }).click(); await p.waitForURL('**/admin/users');
  log(await seen(p.getByText('maria@example.com')) && await seen(p.getByText('ana@example.com')), 'the admin sees every account with its email');
  log(asUser('maria@example.com', 'select * from admin_users()').includes('Only a BPLO admin'), "an owner can't list accounts");
  await p.getByRole('link', { name: 'Add staff account' }).click(); await p.waitForURL('**/admin/users/new');
  await p.getByLabel('Full name').fill('Carlo Bautista'); await p.getByLabel('Email').fill('carlo@example.com');
  await p.getByLabel('Temporary password').fill('Permit2026');
  await p.getByRole('button', { name: 'Add account' }).click();
  log(await seen(p.getByText('Choose the office this staff member belongs to.')), 'office staff need an office');
  await p.getByLabel('Office', { exact: true }).selectOption({ label: 'Zoning' });
  await p.getByLabel('Temporary password').fill('Permit2026');
  await p.getByRole('button', { name: 'Add account' }).click(); await p.waitForURL(/created=/);
  log(sql(`select p.role||' '||o.office_name from profiles p join auth.users u on u.id=p.id join reviewing_offices o on o.id=p.office_id where u.email='carlo@example.com'`) === 'office_staff Zoning', 'adding a staff account creates it with its role and office');
  const inbox = await (await fetch('http://127.0.0.1:54324/api/v1/messages?limit=50')).json();
  log(inbox.messages.some(m => m.To.some(t => t.Address === 'carlo@example.com')), 'the new staff member is emailed a confirmation link');
  log(await seen(p.getByText('jose@example.com')), 'the admin stays signed in after adding an account');
  sql(`update auth.users set email_confirmed_at=now() where email='carlo@example.com'`);
  await p.goto(BASE + '/admin/users/new');
  await p.getByLabel('Full name').fill('Lito Reyes'); await p.getByLabel('Email').fill('lito@example.com');
  await p.getByLabel(/^BPLO admin/).check(); await p.getByLabel('Temporary password').fill('Whatever123');
  await p.getByRole('button', { name: 'Add account' }).click(); await p.waitForURL(/updated=/);
  log(sql(`select p.role from profiles p join auth.users u on u.id=p.id where u.email='lito@example.com'`) === 'bplo_admin', 'an existing account is given the role instead of a new one being made');
  const lito = sql(`select id from auth.users where email='lito@example.com'`);
  await p.goto(`${BASE}/admin/users/${lito}`);
  await p.getByLabel(/^Business owner/).check(); await p.getByRole('button', { name: 'Save account' }).click(); await p.waitForURL(/saved=1/);
  log(sql(`select role from profiles where id='${lito}'`) === 'business_owner', 'the admin changes an account back to business owner');
  const jose = sql(`select id from auth.users where email='jose@example.com'`);
  await p.goto(`${BASE}/admin/users/${jose}`);
  log(await p.getByLabel(/^Business owner/).isDisabled() && await seen(p.getByText("you can't remove your admin access")), 'an admin cannot demote or deactivate their own account here');
  log(asUser('jose@example.com', `update profiles set role='business_owner' where id='${jose}'`).includes('cannot remove your own admin access'), 'the database refuses it too');
  const ana = sql(`select id from auth.users where email='ana@example.com'`);
  await p.goto(`${BASE}/admin/users/${ana}`);
  await p.getByLabel(/^Active/).uncheck(); await p.getByRole('button', { name: 'Save account' }).click(); await p.waitForURL(/saved=1/);
  log(await seen(p.locator('tr', { hasText: 'ana@example.com' }).getByText('Deactivated')), 'the admin deactivates an account');
  log(sql(`select count(*) from audit_logs where entity='profiles' and entity_id='${ana}'`) !== '0', 'role and status changes are in the activity log');
  await ctx.close();
  ({ ctx, p } = await signIn(b, 'ana@example.com'));
  log(await seen(p.getByText('This account is deactivated.')), 'a deactivated account cannot sign in');
  await ctx.close();
  ({ ctx, p } = await signIn(b, 'carlo@example.com')); await p.waitForURL(/\/office/);
  log(await seen(p.getByRole('heading', { name: 'Inspections for Zoning' })), 'the new staff member signs in to their office');
  sql(`update profiles set is_active=false where id=(select id from auth.users where email='carlo@example.com')`);
  await p.goto(BASE + '/office');
  await p.waitForURL(/\/login/);
  log(p.url().includes('deactivated=1') && await seen(p.getByText('This account is deactivated.')), 'a user deactivated while signed in is signed out with a message, not stuck in a loop');
  await ctx.close();
  sql(`update profiles set is_active=true where id in ('${ana}', (select id from auth.users where email='carlo@example.com'))`);

  await b.close();
})().catch(e => { console.error('ERROR', e.message); process.exit(1); });
