// PK-33: system testing. Covers the pages that had no browser tests yet
// (activity log, reviewing offices, required documents, status history,
// business records), the admin's queue, the phone menu, and a crawl of every
// page for each role that fails on any error page or browser error. Runs last.
const { chromium, devices } = require('playwright');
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
async function signIn(b, email, opts = { viewport: { width: 1280, height: 1000 } }) {
  const ctx = await b.newContext(opts); const p = await ctx.newPage();
  await p.goto(BASE + '/login'); await p.fill('#email', email); await p.fill('#password', 'Permit2026');
  await p.click('button[type=submit]'); await p.waitForURL(/\/(owner|admin|office)/);
  await p.locator('nav[aria-label=Main]').waitFor({ state: 'attached' });
  return { ctx, p };
}
const vis = loc => loc.filter({ visible: true });
const nav = (p, name) => p.getByRole('navigation', { name: 'Main' }).getByRole('link', { name });

(async () => {
  const b = await chromium.launch();
  const printing = sql(`select a.id from applications a join businesses b on b.id=a.business_id where b.business_name='Santos Printing Services'`);
  const permitNo = sql(`select permit_no from permits where application_id='${printing}'`);
  const hardware = sql(`select a.id from applications a join businesses b on b.id=a.business_id where b.business_name='Reyes Hardware'`);

  // ---------- Activity log (PK-31, UC-30) ----------
  let { ctx, p } = await signIn(b, 'jose@example.com');
  await nav(p, 'Activity log').click(); await p.waitForURL('**/admin/activity-log');
  await p.locator('tbody tr').first().waitFor();
  await p.selectOption('#entity', 'fee_rates'); await vis(p.getByRole('button', { name: 'Filter' })).click(); await p.waitForURL(/entity=fee_rates/);
  const records = await p.locator('tbody tr td:nth-child(4)').allTextContents();
  log(records.length > 0 && records.every(r => r === 'Fee rate'), `the activity log filters by record (${records.length} fee rate changes)`);
  log(await seen(p.getByText('Signboard fee')), 'each entry names what was changed');

  // ---------- Reviewing offices (PK-30, UC-29) ----------
  await nav(p, 'Reviewing offices').click(); await p.waitForURL('**/admin/offices');
  await vis(p.getByRole('link', { name: 'Add office' })).click(); await p.waitForURL('**/admin/offices/new');
  await vis(p.getByLabel('Office name')).fill('CENRO'); await vis(p.getByLabel('Food')).check(); await vis(p.getByLabel('Manufacturing')).check();
  await vis(p.getByRole('button', { name: 'Save office' })).click(); await p.waitForURL(/\/admin\/offices$/);
  log(await seen(p.getByRole('cell', { name: 'Food, Manufacturing' })), 'the admin adds an office for some business types');
  await vis(p.getByRole('link', { name: 'Add office' })).click(); await vis(p.getByLabel('Office name')).fill('CENRO'); await vis(p.getByRole('button', { name: 'Save office' })).click();
  log(await seen(p.getByText('An office with this name already exists.')), 'two offices cannot have the same name');
  const cenro = sql(`select id from reviewing_offices where office_name='CENRO'`);
  await p.goto(`${BASE}/admin/offices/${cenro}`); await vis(p.getByLabel(/^Active/)).uncheck(); await vis(p.getByRole('button', { name: 'Save office' })).click(); await p.waitForURL(/\/admin\/offices$/);
  log(sql(`select is_active from reviewing_offices where id='${cenro}'`) === 'f', 'an office is turned off instead of deleted');

  // ---------- Required documents (PK-28, UC-27) ----------
  await nav(p, 'Required documents').click(); await p.waitForURL('**/admin/requirements');
  await vis(p.getByRole('link', { name: 'Add document' })).click(); await p.waitForURL('**/admin/requirements/new');
  await vis(p.getByLabel('Document name')).fill('Sanitary permit'); await vis(p.getByLabel('Renewal')).uncheck(); await vis(p.getByLabel('Food')).check();
  await vis(p.getByRole('button', { name: 'Save document' })).click(); await p.waitForURL(/\/admin\/requirements$/);
  log(await seen(p.getByText('Sanitary permit')), 'the admin adds a required document for new Food businesses');
  await ctx.close();
  const maria = sql(`select id from auth.users where email='maria@example.com'`);
  const food = sql(`insert into businesses (owner_id, business_name, business_type, address, barangay, capital_investment) values ('${maria}', 'Santos Carinderia', 'Food', 'Rizal St.', 'Pulo', 60000) returning id`).split('\n')[0];
  const foodApp = sql(`insert into applications (business_id, applicant_id, application_type) values ('${food}', '${maria}', 'new') returning id`).split('\n')[0];
  ({ ctx, p } = await signIn(b, 'maria@example.com'));
  await p.goto(`${BASE}/owner/applications/${foodApp}`);
  log(await seen(p.getByText('Sanitary permit', { exact: true })), "the new document appears on a Food owner's checklist");
  await p.goto(`${BASE}/owner/applications/${printing}`);
  log(!(await p.getByText('Sanitary permit', { exact: true }).count()), "and not on a Services owner's checklist");

  // ---------- Status history (PK-19, UC-09) ----------
  const history = Number(sql(`select count(*) from status_history where application_id='${printing}'`));
  await p.locator('h2', { hasText: 'Status history' }).waitFor();
  log(await p.locator('section', { has: p.locator('h2', { hasText: 'Status history' }) }).locator('li').count() === history, `the owner sees all ${history} status changes`);
  log(await seen(p.getByText(/Zoning: The signboard/)), 'the history shows why the application was returned');
  await ctx.close();
  sql(`update requirements set is_active=false where name='Sanitary permit'`);

  // ---------- Business records (UC-21) and the queue ----------
  log(asUser('jose@example.com', `insert into payments (application_id, amount_paid, or_number, payment_date, recorded_by) select '${hardware}', total_amount, '2026-0451300', current_date, auth.uid() from assessments where application_id='${hardware}'`) === '', 'a third payment is recorded');
  ({ ctx, p } = await signIn(b, 'jose@example.com'));
  log(await seen(p.getByRole('heading', { name: 'Ready for your next step' })) && await seen(p.locator('tr', { hasText: 'Reyes Hardware' }).getByText('Release the permit')), 'the queue lists paid applications waiting for their permit');
  await nav(p, 'Business records').click(); await p.waitForURL('**/admin/businesses');
  await vis(p.getByLabel('Search')).fill(permitNo); await vis(p.getByRole('button', { name: 'Search' })).click(); await p.waitForURL(/q=/);
  log(await p.locator('tbody tr').count() === 1 && await seen(p.getByText('Santos Printing Services')), `searching ${permitNo} finds its business`);
  await p.goto(`${BASE}/admin/businesses?type=Food`);
  log(await seen(p.getByText('Santos Carinderia')) && !(await p.getByText('Santos Printing Services').count()), 'business records filter by type');
  await ctx.close();

  // ---------- Phone menu ----------
  ({ ctx, p } = await signIn(b, 'jose@example.com', { ...devices['iPhone 13'] }));
  const menu = p.getByRole('button', { name: 'Menu' });
  log(await menu.isVisible() && !(await nav(p, 'Reports').isVisible()), 'on a phone the links fold into a Menu button');
  await menu.click();
  log(await nav(p, 'Reports').isVisible(), 'Menu opens the links');
  await nav(p, 'Reports').click(); await p.waitForURL('**/admin/reports');
  log(!(await nav(p, 'Payments').isVisible()) && await p.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth), 'the menu closes after choosing a page, and nothing scrolls sideways');
  await ctx.close();

  // ---------- Every page, every role ----------
  for (const email of ['maria@example.com', 'jose@example.com', 'carlo@example.com']) {
    ({ ctx, p } = await signIn(b, email));
    const problems = [];
    p.on('console', m => { if (m.type() === 'error') problems.push(`console: ${m.text().slice(0, 120)}`); });
    p.on('pageerror', e => problems.push(`page error: ${String(e).slice(0, 120)}`));
    const start = await p.$$eval('nav[aria-label=Main] a', as => as.map(a => a.getAttribute('href')));
    const done = new Set(); const todo = [...start];
    while (todo.length && done.size < 80) {
      const url = todo.shift(); if (!url || done.has(url) || url.includes('/pdf')) continue; done.add(url);
      const r = await p.goto(BASE + url, { waitUntil: 'networkidle' });
      if (r.status() >= 400 || await p.getByText(/This page is not available|Something went wrong|Application error/).count()) problems.push(`${url}: status ${r.status()}`);
      if (start.includes(url)) for (const h of await p.$$eval('main a[href^="/"]', as => as.map(a => a.getAttribute('href')))) if (!done.has(h)) todo.push(h);
    }
    log(problems.length === 0, `${email.split('@')[0]}: ${done.size} pages open without errors${problems.length ? ': ' + problems.join('; ') : ''}`);
    await ctx.close();
  }

  await b.close();
})().catch(e => { console.error('ERROR', e.message); process.exit(1); });
