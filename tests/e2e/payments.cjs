// Sprint 4: fees, payment, receipt and permit. Runs after review.cjs and
// notifications.cjs, which leave two of Maria's applications assessed (For
// payment) and Lito's Reyes Hardware application with the offices.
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
const appOf = name => sql(`select a.id from applications a join businesses b on b.id=a.business_id where b.business_name='${name}' order by a.created_at desc limit 1`);
const total = id => sql(`select total_amount from assessments where application_id='${id}'`);

(async () => {
  const printing = appOf('Santos Printing Services');
  const renewal = appOf('Santos Sari-Sari Store');
  const hardware = appOf('Reyes Hardware');
  const b = await chromium.launch();

  // ---------- PK-21: fee and tax computation ----------
  log(total(printing) === '5692.50', `a new Services business: 0.70% of PHP 350,000 capital plus fixed fees and 15% fire fee = PHP ${total(printing)}`);
  log(sql(`select x->>'amount' from assessments, jsonb_array_elements(breakdown) x where application_id='${printing}' and x->>'fee'='Business tax'`) === '2450.00', 'the business tax of a new business uses the declared capital');
  log(total(renewal) === '16675.00', `a Retail renewal: 1% of PHP 1,200,000 gross sales plus fees = PHP ${total(renewal)}`);
  log(asUser('maria@example.com', `select compute_assessment('${renewal}')`).includes('Only a BPLO admin'), "an owner can't assess fees");
  log(asUser('jose@example.com', `select compute_assessment('${hardware}')`).includes('only after the application is approved'), 'fees are assessed only after approval');
  // Approve Reyes Hardware without assessing it, to try the Assess fees button.
  sql(`update office_reviews set result='approved', inspection_date=current_date where application_id='${hardware}'`);
  sql(`update applications set status='approved' where id='${hardware}'`);
  log(asUser('jose@example.com', `update applications set status='for_payment' where id='${hardware}'`).includes('Assess the fees before'), 'the database refuses For payment without an assessment');
  sql(`update fee_rates set is_active=false`);
  let { ctx, p } = await signIn(b, 'jose@example.com');
  await p.goto(`${BASE}/admin/applications/${hardware}`);
  await p.getByRole('button', { name: 'Assess fees' }).click();
  log(await seen(p.getByText(/No fee rates are set for \d{4}/)), 'with no fee rates for the year, the admin is told to add them');
  sql(`update fee_rates set is_active=true`);
  await p.getByRole('button', { name: 'Assess fees' }).click();
  await p.getByRole('heading', { name: 'Assessed fees' }).waitFor();
  log(total(hardware) === '3450.00' && sql(`select status from applications where id='${hardware}'`) === 'for_payment', `a new Retail business is taxed on its capital: PHP ${total(hardware)}, now For payment`);
  log(await seen(p.getByText('₱3,450.00')) && await seen(p.getByText(/1\.00% of declared capital/)), 'the admin sees the breakdown and total');
  log(sql(`select message from notifications where application_id='${hardware}' order by id desc limit 1`).includes('fees are ready to pay'), 'the owner is told the fees are ready to pay');
  await ctx.close();

  // ---------- PK-22: assessed fees view ----------
  const printingNo = sql(`select application_no from applications where id='${printing}'`);
  ({ ctx, p } = await signIn(b, 'maria@example.com'));
  await p.getByRole('navigation', { name: 'Main' }).getByRole('link', { name: 'Payments' }).click(); await p.waitForURL('**/owner/payments');
  log(await seen(p.getByText('₱5,692.50')) && await seen(p.getByText('₱16,675.00')), 'the owner sees the total of each application to pay');
  log(await seen(p.getByText(/0\.70% of declared capital/)) && await seen(p.getByText(/1\.00% of last year's gross sales/)), 'the owner sees how each fee was computed');
  log(await seen(p.getByText(`give the application number ${printingNo}`, { exact: false })), 'the owner is told how to pay, with the application number');
  log(!(await p.getByText('₱3,450.00').count()), "an owner doesn't see another owner's fees");
  await p.goto(`${BASE}/owner/applications/${printing}`);
  log(await seen(p.getByRole('heading', { name: 'Approved. Your fees are ready to pay.' })) && await seen(p.getByText('Total to pay')), 'the application page shows the fees to pay');
  await ctx.close();

  await b.close();
})().catch(e => { console.error('ERROR', e.message); process.exit(1); });
