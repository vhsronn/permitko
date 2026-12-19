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

  // ---------- PK-29: fee and tax rate settings ----------
  const year = Number(sql(`select extract(year from now() at time zone 'Asia/Manila')`));
  ({ ctx, p } = await signIn(b, 'jose@example.com')); await p.waitForURL(/\/admin/);
  await p.getByRole('navigation', { name: 'Main' }).getByRole('link', { name: 'Fees and tax rates' }).click(); await p.waitForURL('**/admin/fees');
  await p.locator('tbody tr').first().waitFor();
  log(await p.locator('tbody tr').count() === Number(sql(`select count(*) from fee_rates where effective_year=${year}`)), `the page lists the ${year} rates`);
  await p.getByRole('link', { name: 'Add fee rate' }).click(); await p.waitForURL('**/admin/fees/new**');
  const fill = async (name, rate) => { await p.locator('#fee_name').fill(name); await p.locator('#rate_value').fill(rate); await p.getByRole('button', { name: 'Save fee rate' }).click(); };
  await p.getByLabel(/^Business tax/).check(); await fill('Business tax', '150');
  log(await seen(p.getByText('A percent cannot be more than 100.')), 'a percent above 100 is refused');
  await p.getByLabel(/^Fixed amount/).check(); await p.locator('#min_amount').fill('500'); await p.locator('#max_amount').fill('100'); await fill('Signboard fee', '150');
  log(await seen(p.getByText('The maximum must be at least the minimum.')), 'a maximum below the minimum is refused');
  await p.locator('#min_amount').fill(''); await p.locator('#max_amount').fill(''); await fill('Garbage fee', '400');
  log(await seen(p.getByText(`Garbage fee already has an active rate for every business type in ${year}`)), 'a second active rate for the same fee and year is refused');
  await p.getByLabel(/^Fixed amount/).check(); await fill('Signboard fee', '150'); await p.waitForURL(/saved=1/);
  log(sql(`select fee_type||' '||rate_value from fee_rates where fee_name='Signboard fee'`) === 'fixed 150.0000', 'a new fixed fee is added');
  await p.locator('tr', { hasText: 'Garbage fee' }).getByRole('link', { name: 'Edit' }).click(); await p.waitForURL(/\/admin\/fees\/[0-9a-f-]{36}$/);
  await p.locator('#rate_value:visible').fill('350'); await p.getByRole('button', { name: 'Save fee rate' }).click(); await p.waitForURL(/saved=1/);
  log(sql(`select rate_value from fee_rates where fee_name='Garbage fee' and effective_year=${year}`) === '350.0000', 'an existing rate is edited');
  log(sql(`select count(*) from audit_logs where entity='fee_rates' and action='update'`) !== '0', 'rate changes are in the activity log');
  await p.getByRole('button', { name: `Copy ${year} rates to ${year + 1}` }).click(); await p.waitForURL(/copied=/);
  log(sql(`select count(*) from fee_rates where effective_year=${year + 1}`) === sql(`select count(*) from fee_rates where effective_year=${year} and is_active`), `the ${year} rates are copied to ${year + 1}`);
  log(asUser('maria@example.com', `update fee_rates set rate_value=0`) === '' && sql(`select count(*) from fee_rates where rate_value=0`) === '0', "an owner can't change fee rates");
  await ctx.close();

  // ---------- PK-32: reports with date filters and PDF export ----------
  ({ ctx, p } = await signIn(b, 'jose@example.com')); await p.waitForURL(/\/admin/);
  await p.getByRole('navigation', { name: 'Main' }).getByRole('link', { name: 'Reports' }).click(); await p.waitForURL('**/admin/reports');
  const r = JSON.parse(sql(`select report_summary(date_trunc('month', now() at time zone 'Asia/Manila')::date, (now() at time zone 'Asia/Manila')::date)`));
  log(r.collections.total === 22367.5 && r.collections.payments === 2, `collections this month: PHP ${r.collections.total} from ${r.collections.payments} payments`);
  log(r.by_status.released === 2 && r.processing.released === 2 && r.processing.average_days !== null, `${r.received} applications received, 2 released, ${r.processing.average_days} days on average`);
  log(r.by_type.some(t => t.name === 'Services' && t.released === 1) && r.by_barangay.length > 0, 'applications are counted by business type and barangay');
  log(await seen(p.getByText('₱22,367.50')) && await seen(p.getByRole('heading', { name: 'By barangay' })), 'the Reports page shows the totals and tables');
  const today = sql(`select (now() at time zone 'Asia/Manila')::date`);
  await p.locator('#from').fill(today); await p.locator('#to').fill(today); await p.getByRole('button', { name: 'Show report' }).click(); await p.waitForURL(/from=/);
  log(p.url().includes(`from=${today}`) && await seen(p.getByRole('link', { name: 'Export PDF' })), 'the date range filters the report');
  const pdf = await p.request.get(`${BASE}/admin/reports/pdf?from=${today.slice(0, 8)}01&to=${today}`);
  const body = await pdf.body();
  log(pdf.status() === 200 && pdf.headers()['content-type'] === 'application/pdf' && body.subarray(0, 5).toString() === '%PDF-' && (pdf.headers()['content-disposition'] ?? '').includes('.pdf'), `Export PDF downloads a PDF file (${body.length} bytes)`);
  await p.goto(`${BASE}/admin/reports?from=${today}&to=2020-01-01`);
  log(await seen(p.getByText('The start date must be on or before the end date.')), 'a backwards date range is refused');
  await ctx.close();
  ({ ctx, p } = await signIn(b, 'maria@example.com')); await p.waitForURL(/\/owner/);
  log((await p.request.get(`${BASE}/admin/reports/pdf`)).headers()['content-type'] !== 'application/pdf', "an owner can't download reports");
  log(asUser('maria@example.com', `select report_summary(current_date - 30, current_date)`).includes('Only a BPLO admin'), "an owner can't read report data");
  await ctx.close();

  await b.close();
})().catch(e => { console.error('ERROR', e.message); process.exit(1); });
