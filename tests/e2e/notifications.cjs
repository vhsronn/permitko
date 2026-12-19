// PK-20: in-app and email notifications. Runs after review.cjs, whose status
// changes created notifications for Maria and emailed them to the local inbox.
// Needs SMTP_HOST=127.0.0.1 and SMTP_PORT=54325 in .env.local.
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
async function signIn(b, email) {
  const ctx = await b.newContext({ viewport: { width: 1280, height: 1000 } }); const p = await ctx.newPage();
  await p.goto(BASE + '/login'); await p.fill('#email', email); await p.fill('#password', 'Permit2026');
  await p.click('button[type=submit]'); await p.waitForURL(/\/(owner|admin|office)/);
  return { ctx, p };
}

(async () => {
  const maria = sql(`select id from auth.users where email='maria@example.com'`);
  const appId = sql(`select a.id from applications a join businesses b on b.id=a.business_id where b.business_name='Santos Printing Services'`);
  const appNo = sql(`select application_no from applications where id='${appId}'`);
  const unread = () => Number(sql(`select count(*) from notifications where user_id='${maria}' and not is_read`));

  // ---------- Email ----------
  const inbox = await (await fetch('http://127.0.0.1:54324/api/v1/messages?limit=200')).json();
  const mails = inbox.messages.filter(m => m.To.some(t => t.Address === 'maria@example.com') && m.Subject.includes(appNo));
  const subjects = mails.map(m => m.Subject);
  log(['under document review', 'for office review', 'was returned', 'is now submitted', 'is now approved', 'fees are ready to pay'].every(s => subjects.some(x => x.includes(s))), `the owner is emailed on every status change (${mails.length} emails for ${appNo})`);
  const returned = mails.find(m => m.Subject.includes('was returned'));
  const body = await (await fetch(`http://127.0.0.1:54324/api/v1/message/${returned.ID}`)).json();
  log(body.Text.includes('Hi Maria') && body.Text.includes('Zoning: The signboard') && body.Text.includes(`/owner/applications/${appId}`), 'the email greets the owner, gives the remarks and links to the application');
  log(sql(`select count(*) from notifications where application_id='${appId}' and emailed_at is null`) === '0', "each of the application's notifications is emailed once");
  log(asUser('lito@example.com', `select * from claim_email_notifications('${appId}')`).includes('Not allowed'), "another owner can't claim someone else's notifications");

  // ---------- In-app ----------
  const b = await chromium.launch();
  let { ctx, p } = await signIn(b, 'maria@example.com');
  const before = unread();
  const navLink = p.getByRole('navigation', { name: 'Main' }).getByRole('link', { name: /Notifications/ });
  log(before > 0 && await seen(navLink.getByText(String(before), { exact: true })), `the sidebar shows ${before} unread notifications`);
  await navLink.click(); await p.waitForURL('**/owner/notifications');
  const first = await p.locator('main li').first().textContent();
  log(first.includes('fees are ready to pay'), 'the newest notification is first');
  log(await seen(p.getByText(/was returned: Zoning: The signboard/)), 'the list includes the return remarks');
  await p.locator('main li').first().getByRole('button').click(); await p.waitForURL(/owner\/applications\//);
  log(unread() === before - 1, 'opening a notification marks it read and shows the application');
  await p.goto(BASE + '/owner/notifications');
  await p.getByRole('button', { name: 'Mark all as read' }).click();
  await p.getByText("You're all caught up.", { exact: false }).waitFor();
  log(unread() === 0, 'Mark all as read clears the unread count');
  log(!(await navLink.locator('span[aria-label$="unread"]').count()), 'the sidebar count disappears');
  log(asUser('maria@example.com', `update notifications set message='x' where user_id<>'${maria}'`) === '' && sql(`select count(*) from notifications where message='x'`) === '0', "an owner can't change other people's notifications");
  await ctx.close();
  ({ ctx, p } = await signIn(b, 'jose@example.com'));
  log(!(await p.getByRole('link', { name: /Notifications/ }).count()), 'staff have no Notifications page');
  await ctx.close();
  await b.close();
})().catch(e => { console.error('ERROR', e.message); process.exit(1); });
