const { chromium } = require('playwright');
const { execSync } = require('child_process');
const BASE = 'http://localhost:3000', MAIL = 'http://127.0.0.1:54324';
const DB = 'postgresql://postgres:postgres@127.0.0.1:54322/postgres';
const sql = q => execSync(`psql ${DB} -tA -c "${q.replace(/"/g, '\\"')}"`).toString().trim();
const log = (ok, msg) => console.log((ok ? 'PASS ' : 'FAIL ') + msg);
async function confirmLink(email) {
  for (let i = 0; i < 20; i++) {
    const list = await (await fetch(`${MAIL}/api/v1/search?query=to:${encodeURIComponent(email)}`)).json();
    if (list.messages && list.messages.length) {
      const m = await (await fetch(`${MAIL}/api/v1/message/${list.messages[0].ID}`)).json();
      const href = (m.HTML || m.Text).match(/https?:\/\/[^"'\s<>]+verify[^"'\s<>]+/);
      if (href) return href[0].replace(/&amp;/g, '&');
    }
    await new Promise(r => setTimeout(r, 500));
  }
  throw new Error('no email for ' + email);
}
async function register(browser, name, email) {
  const ctx = await browser.newContext(); const p = await ctx.newPage();
  await p.goto(BASE + '/register');
  await p.fill('#fullName', name); await p.fill('#email', email);
  await p.fill('#password', 'Permit2026'); await p.fill('#confirmPassword', 'Permit2026');
  await p.click('button[type=submit]');
  await p.getByText('Check your email.').waitFor();
  const link = await confirmLink(email);
  await p.goto(link); await p.waitForURL(/\/(owner|admin|office|login)/);
  const url = p.url();
  await ctx.close();
  return url;
}
async function signIn(browser, email, password = 'Permit2026') {
  const ctx = await browser.newContext(); const p = await ctx.newPage();
  await p.goto(BASE + '/login');
  await p.fill('#email', email); await p.fill('#password', password);
  await p.click('button[type=submit]');
  await p.waitForLoadState('networkidle');
  return { ctx, p };
}
(async () => {
  const b = await chromium.launch();
  const u1 = await register(b, 'Maria Santos', 'maria@example.com');
  log(u1.endsWith('/owner'), `owner confirms email and lands on /owner (${u1})`);
  await register(b, 'Jose Dela Cruz', 'jose@example.com');
  await register(b, 'Ana Reyes', 'ana@example.com');
  sql(`update profiles set role='bplo_admin' where id=(select id from auth.users where email='jose@example.com')`);
  sql(`update profiles set role='office_staff', office_id=(select id from reviewing_offices where office_name='Fire (BFP)') where id=(select id from auth.users where email='ana@example.com')`);
  log(sql(`select p.role from profiles p join auth.users u on u.id=p.id where u.email='maria@example.com'`) === 'business_owner', 'new sign-up is a business owner');

  let { ctx, p } = await signIn(b, 'maria@example.com', 'wrong-pass1');
  log(await p.getByText('The email or password is incorrect.').isVisible(), 'wrong password shows a clear error');
  await ctx.close();

  for (const [email, home, heading] of [['maria@example.com', '/owner', 'Maria'], ['jose@example.com', '/admin', 'Applications to process'], ['ana@example.com', '/office', 'Inspections for Fire (BFP)']]) {
    ({ ctx, p } = await signIn(b, email));
    log(new URL(p.url()).pathname === home, `${email} signs in to ${home} (${new URL(p.url()).pathname})`);
    log(await p.getByRole('heading', { level: 1 }).filter({ hasText: heading }).isVisible(), `${home} heading mentions "${heading}"`);
    for (const other of ['/owner', '/admin', '/office'].filter(x => x !== home)) {
      await p.goto(BASE + other); await p.waitForLoadState('networkidle');
      log(new URL(p.url()).pathname === home, `${email} opening ${other} is sent back to ${home}`);
    }
    await p.goto(BASE + '/login'); await p.waitForLoadState('networkidle');
    log(new URL(p.url()).pathname === home, `${email} opening /login while signed in goes to ${home}`);
    await p.screenshot({ path: require('path').join(require('os').tmpdir(), `permitko-home-${home.slice(1)}.png`) });
    await p.getByRole('button', { name: 'Sign out' }).click(); await p.waitForURL(/\/login/);
    await p.goto(BASE + home); await p.waitForLoadState('networkidle');
    log(new URL(p.url()).pathname === '/login', `after sign-out, ${home} needs sign-in again`);
    await ctx.close();
  }
  log(Number(sql(`select count(*) from audit_logs where action='login'`)) >= 3, 'logins are written to the audit log');
  await b.close();
})().catch(e => { console.error('ERROR', e.message); process.exit(1); });
