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

  // ---------- PK-23: payment recording with amount validation ----------
  const renewalNo = sql(`select application_no from applications where id='${renewal}'`);
  ({ ctx, p } = await signIn(b, 'jose@example.com'));
  await p.goto(`${BASE}/admin/applications/${printing}`);
  const pay = async (or, amount) => {
    await p.getByLabel('Official receipt (OR) number').fill(or);
    await p.getByLabel('Amount paid (PHP)').fill(amount);
    await p.getByRole('button', { name: 'Record payment' }).click();
  };
  await pay('2026-0451287', '5000');
  log(await seen(p.getByText('The amount must equal the assessed total of PHP 5,692.50.')), 'a payment that does not equal the assessed total is refused');
  log(await p.getByLabel('Official receipt (OR) number').inputValue() === '2026-0451287', 'the entered OR number is kept after the error');
  log(asUser('jose@example.com', `insert into payments (application_id, amount_paid, or_number, payment_date, recorded_by) values ('${printing}', 5692.50, 'X-1', current_date + 3, auth.uid())`).includes('cannot be in the future'), 'the database refuses a future payment date');
  log(asUser('maria@example.com', `insert into payments (application_id, amount_paid, or_number, payment_date, recorded_by) values ('${printing}', 5692.50, 'X-2', current_date, auth.uid())`).includes('row-level security'), "an owner can't record their own payment");
  await pay('2026-0451287', '5,692.50');
  await p.getByRole('heading', { name: 'Payment recorded' }).waitFor();
  log(sql(`select or_number||' '||amount_paid||' '||u.email from payments p join auth.users u on u.id=p.recorded_by where application_id='${printing}'`) === '2026-0451287 5692.50 jose@example.com', 'the payment is recorded with the OR number, amount and the admin who recorded it');
  log(asUser('jose@example.com', `update payments set amount_paid=1 where application_id='${printing}'`).includes('cannot be changed'), 'a recorded payment cannot be changed');
  log(asUser('jose@example.com', `insert into payments (application_id, amount_paid, or_number, payment_date, recorded_by) values ('${printing}', 5692.50, 'X-3', current_date, auth.uid())`) !== '', 'an application cannot be paid twice');
  await p.goto(`${BASE}/admin/applications/${renewal}`);
  await pay('2026-0451287', '16675');
  log(await seen(p.getByText('This OR number is already recorded for another payment.')), 'an OR number cannot be used twice');
  await p.getByRole('navigation', { name: 'Main' }).getByRole('link', { name: 'Payments' }).click(); await p.waitForURL('**/admin/payments');
  log(await seen(p.getByRole('cell', { name: '2026-0451287' })) && await seen(p.getByRole('link', { name: renewalNo })), 'the Payments page lists recorded payments and those still waiting');
  await ctx.close();

  // ---------- PK-24: receipt generation ----------
  const year = sql(`select to_char(now() at time zone 'Asia/Manila', 'YYYY')`);
  const receiptOf = id => sql(`select r.receipt_no from receipts r join payments p on p.id=r.payment_id where p.application_id='${id}'`);
  log(new RegExp(`^RCPT-${year}-\\d{5}$`).test(receiptOf(printing)), `recording a payment issues receipt ${receiptOf(printing)}`);
  log(sql(`select status from applications where id='${printing}'`) === 'paid', 'the application is now Paid');
  log(sql(`select h.new_status||' '||u.email from status_history h join auth.users u on u.id=h.changed_by where application_id='${printing}' order by h.id desc limit 1`) === 'paid jose@example.com', 'the change to Paid is logged with the admin');
  log(sql(`select message from notifications where application_id='${printing}' order by id desc limit 1`).includes('is now paid'), 'the owner is notified of the payment');
  log(asUser('jose@example.com', `update receipts set receipt_no='RCPT-FAKE'`).includes('issued by the system'), 'a receipt cannot be changed');
  log(asUser('jose@example.com', `insert into receipts (payment_id, receipt_no) select id, 'RCPT-FAKE' from payments limit 1`) !== '', 'a receipt cannot be made by hand');
  ({ ctx, p } = await signIn(b, 'jose@example.com'));
  await p.goto(`${BASE}/admin/applications/${renewal}`);
  await p.getByLabel('Official receipt (OR) number').fill('2026-0451288'); await p.getByLabel('Amount paid (PHP)').fill('16675.00');
  await p.getByRole('button', { name: 'Record payment' }).click(); await p.getByRole('heading', { name: /Payment recorded/ }).waitFor();
  log(await seen(p.getByText(receiptOf(renewal))) && receiptOf(renewal) !== receiptOf(printing), `each payment gets its own receipt number (${receiptOf(renewal)})`);
  await ctx.close();
  ({ ctx, p } = await signIn(b, 'maria@example.com'));
  await p.goto(`${BASE}/owner/applications/${printing}`);
  log(await seen(p.getByRole('heading', { name: 'Paid', exact: true })) && await seen(p.getByText(receiptOf(printing))), 'the owner sees the payment and receipt number');
  await p.goto(BASE + '/owner/payments');
  log(await seen(p.getByText(`Receipt ${receiptOf(printing)}`, { exact: false })), 'the owner Payments page lists the paid applications with their receipts');
  await ctx.close();

  // ---------- PK-25: permit generation and release ----------
  const permitOf = id => sql(`select permit_no||' '||reference_no||' '||issue_date||' '||expiry_date||' '||status from permits where application_id='${id}'`);
  log(asUser('jose@example.com', `select release_permit('${hardware}')`).includes('only after the fees are paid'), 'a permit is released only after payment');
  log(asUser('maria@example.com', `select release_permit('${printing}')`).includes('Only a BPLO admin'), "an owner can't release a permit");
  log(asUser('jose@example.com', `update applications set status='released' where id='${printing}'`).includes('Release the permit'), 'the database refuses Released without a permit');
  ({ ctx, p } = await signIn(b, 'jose@example.com'));
  await p.goto(`${BASE}/admin/applications/${printing}`);
  await p.getByRole('button', { name: 'Release permit' }).click();
  await p.getByRole('heading', { name: 'Permit released' }).waitFor();
  const today = sql(`select (now() at time zone 'Asia/Manila')::date`);
  log(new RegExp(`^BP-${year}-\\d{5} REF-${year}-[0-9A-F]{8} ${today} ${year}-12-31 active$`).test(permitOf(printing)), `the permit gets unique numbers and is valid until Dec 31: ${permitOf(printing)}`);
  log(sql(`select status from applications where id='${printing}'`) === 'released', 'the application is now Released');
  log(sql(`select message from notifications where application_id='${printing}' order by id desc limit 1`).includes('permit') , 'the owner is told the permit is ready');
  log(asUser('jose@example.com', `update permits set expiry_date='2030-12-31' where application_id='${printing}'`).includes('cannot be changed'), "a released permit's numbers and dates cannot be changed");
  await p.goto(`${BASE}/admin/applications/${renewal}`);
  await p.getByRole('button', { name: 'Release permit' }).click(); await p.getByRole('heading', { name: 'Permit released' }).waitFor();
  log(sql(`select status from permits where permit_no='BP-2026-00122'`) === 'expired', "releasing a renewal expires the business's previous permit");
  log(permitOf(renewal).split(' ')[0] !== permitOf(printing).split(' ')[0], 'each permit has its own number');
  await p.getByRole('navigation', { name: 'Main' }).getByRole('link', { name: 'Released permits' }).click(); await p.waitForURL('**/admin/permits');
  log(await seen(p.getByRole('link', { name: permitOf(printing).split(' ')[0] })) && await seen(p.getByText('Expired', { exact: true })), 'the Released permits page lists them, active and expired');
  await ctx.close();
  ({ ctx, p } = await signIn(b, 'maria@example.com'));
  await p.goto(`${BASE}/owner/applications/${printing}`);
  log(await seen(p.getByRole('heading', { name: 'Your permit is released' })) && await seen(p.getByText(permitOf(printing).split(' ')[0])), 'the owner sees the released permit');
  await ctx.close();

  // ---------- PK-26: receipt and permit view and print ----------
  const permitId = sql(`select id from permits where application_id='${printing}'`);
  const permitNo = sql(`select permit_no from permits where id='${permitId}'`);
  const receiptId = sql(`select r.id from receipts r join payments p on p.id=r.payment_id where p.application_id='${printing}'`);
  ({ ctx, p } = await signIn(b, 'maria@example.com'));
  await p.getByRole('navigation', { name: 'Main' }).getByRole('link', { name: 'Permits' }).click(); await p.waitForURL('**/owner/permits');
  log(await seen(p.getByRole('cell', { name: permitNo })) && await seen(p.getByRole('cell', { name: 'BP-2026-00122' })), 'the owner Permits page lists their permits, current and old');
  await p.locator('tr', { has: p.getByText(permitNo) }).getByRole('link', { name: 'View and print' }).click(); await p.waitForURL(`**/owner/permits/${permitId}`);
  log(await seen(p.getByRole('heading', { name: "Mayor's Permit" })) && await seen(p.getByText('Santos Printing Services')) && await seen(p.getByText(`December 31, ${year}`, { exact: false }).or(p.getByText(`Dec 31, ${year}`))), 'the permit shows the business, its number and the validity');
  await p.evaluate(() => { window.__printed = false; window.print = () => { window.__printed = true; }; });
  await p.getByRole('button', { name: 'Print permit' }).click();
  log(await p.evaluate(() => window.__printed), 'Print permit opens the print dialog');
  await p.emulateMedia({ media: 'print' });
  log(!(await p.getByRole('navigation', { name: 'Main' }).isVisible()) && !(await p.getByRole('button', { name: 'Print permit' }).isVisible()) && await p.getByRole('heading', { name: "Mayor's Permit" }).isVisible(), 'only the permit is printed, without the sidebar or buttons');
  await p.screenshot({ path: require('path').join(require('os').tmpdir(), 'permitko-permit-print.png'), fullPage: true });
  await p.emulateMedia({ media: 'screen' });
  await p.goto(`${BASE}/owner/receipts/${receiptId}`);
  log(await seen(p.getByRole('heading', { name: 'Payment receipt' })) && await seen(p.getByText('2026-0451287')) && await seen(p.getByText('₱5,692.50')), 'the receipt shows the receipt and OR numbers and the total paid');
  await p.screenshot({ path: require('path').join(require('os').tmpdir(), 'permitko-receipt.png'), fullPage: true });
  await ctx.close();
  ({ ctx, p } = await signIn(b, 'lito@example.com'));
  await p.goto(`${BASE}/owner/permits/${permitId}`);
  log(await seen(p.getByText('This page is not available')), "another owner can't open someone else's permit");
  await p.goto(`${BASE}/owner/receipts/${receiptId}`);
  log(await seen(p.getByText('This page is not available')), "another owner can't open someone else's receipt");
  await ctx.close();
  ({ ctx, p } = await signIn(b, 'jose@example.com'));
  await p.goto(`${BASE}/admin/applications/${printing}`);
  await p.getByRole('link', { name: 'View and print the permit' }).click(); await p.waitForURL(`**/admin/permits/${permitId}`);
  log(await seen(p.getByRole('heading', { name: "Mayor's Permit" })), 'the admin can open and print the permit too');
  await p.evaluate(() => { document.documentElement.dataset.theme = 'dark'; });
  log(await p.locator('article').evaluate(el => getComputedStyle(el).backgroundColor) === 'rgb(250, 251, 247)', 'the permit stays light in dark mode, like paper');
  await ctx.close();

  await b.close();
})().catch(e => { console.error('ERROR', e.message); process.exit(1); });
