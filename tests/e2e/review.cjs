// Sprint 3: the BPLO admin's review of a submitted application.
// Runs after application.cjs, which leaves Maria's new Services application submitted.
const { chromium } = require('playwright');
const { execSync } = require('child_process');
const BASE = 'http://localhost:3000';
const DB = 'postgresql://postgres:postgres@127.0.0.1:54322/postgres';
const sql = q => execSync(`psql ${DB} -tA -c "${q.replace(/"/g, '\\"')}"`).toString().trim();
// Runs SQL as a signed-in user, so row level security and triggers apply. Returns the error text, or '' on success.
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
const docRow = (p, name) => p.locator('li', { has: p.getByText(name, { exact: true }) });

(async () => {
  const appId = sql(`select a.id from applications a join businesses b on b.id=a.business_id where a.status='submitted' and b.business_type='Services' limit 1`);
  const appNo = sql(`select application_no from applications where id='${appId}'`);
  const docs = () => sql(`select string_agg(verification_status::text, ',' order by uploaded_at) from application_documents where application_id='${appId}'`);
  const b = await chromium.launch();

  // ---------- PK-14: application review and document verification ----------
  let { ctx, p } = await signIn(b, 'jose@example.com');
  await p.getByRole('link', { name: appNo }).click(); await p.waitForURL(`**/admin/applications/${appId}`);
  log(await seen(p.getByRole('heading', { name: `Review ${appNo}` })), 'the queue opens the review page of the application');
  log(await seen(p.getByText('Maria Santos')) && await seen(p.getByText('Services')), 'the review page shows the business and owner details');
  log(!(await p.getByRole('button', { name: /^Accept / }).count()), 'documents cannot be checked before the review starts');
  log(asUser('jose@example.com', `update application_documents set verification_status='accepted' where application_id='${appId}'`).includes('only be checked while the application is under document review'), 'the database refuses document checks before the review starts');
  await p.getByRole('button', { name: 'Start document review' }).click();
  await p.getByText('Under document review').first().waitFor();
  log(sql(`select status from applications where id='${appId}'`) === 'under_document_review', 'starting the review moves the application to Under document review');
  log(sql(`select h.new_status||' '||u.email from status_history h join auth.users u on u.id=h.changed_by where application_id='${appId}' order by h.id desc limit 1`) === 'under_document_review jose@example.com', 'the change is logged in the status history with the admin who made it');
  log(sql(`select message from notifications where application_id='${appId}' order by id desc limit 1`).includes('under document review'), 'the owner is notified');
  const link = await p.locator('li a[href*="token="]').first().getAttribute('href');
  log(link && (await fetch(link)).status === 200, 'the admin can open an uploaded file');

  for (const name of ['DTI business name registration', 'Barangay business clearance', 'Contract of lease or land title', 'Fire extinguisher service certificate']) {
    await docRow(p, name).getByRole('button', { name: `Accept ${name}` }).click();
    await docRow(p, name).getByText('Accepted', { exact: true }).waitFor();
  }
  log(docs().split(',').filter(s => s === 'accepted').length === 4, 'four documents are accepted');
  const cedula = 'Community tax certificate (cedula)';
  await docRow(p, cedula).getByRole('button', { name: `Reject ${cedula}` }).click();
  await docRow(p, cedula).getByLabel('Why is it rejected?').fill('The cedula is for 2025. Upload this year\'s cedula.');
  await docRow(p, cedula).getByRole('button', { name: 'Reject document' }).click();
  await docRow(p, cedula).getByText('Rejected', { exact: true }).waitFor();
  log(sql(`select verifier_remarks from application_documents d join requirements r on r.id=d.requirement_id where application_id='${appId}' and r.name like 'Community%'`).startsWith('The cedula is for 2025'), 'a document is rejected with remarks');
  log(sql(`select count(*) from application_documents where application_id='${appId}' and verified_by=(select id from auth.users where email='jose@example.com')`) === '5', 'the admin who checked each document is recorded');
  log(asUser('jose@example.com', `update application_documents set verification_status='rejected', verifier_remarks='  ' where application_id='${appId}'`).includes('Say why the document is rejected'), 'the database refuses a rejection without remarks');
  log(asUser('maria@example.com', `update application_documents set verification_status='accepted' where application_id='${appId}'`) === '' && docs().includes('rejected'), "the owner can't accept their own documents");
  await p.screenshot({ path: require('path').join(require('os').tmpdir(), 'permitko-review.png'), fullPage: true });
  await ctx.close();

  ({ ctx, p } = await signIn(b, 'maria@example.com'));
  await p.goto(`${BASE}/owner/applications/${appId}`);
  log(await seen(p.getByText("The cedula is for 2025.", { exact: false })), 'the owner sees why a document was rejected');
  await ctx.close();
  ({ ctx, p } = await signIn(b, 'ana@example.com'));
  await p.goto(`${BASE}/admin/applications/${appId}`);
  log(!p.url().includes('/admin/'), "office staff can't open the admin review page");
  await ctx.close();

  // ---------- PK-15: forwarding to reviewing offices ----------
  sql(`update reviewing_offices set business_types='{Food}' where office_name='Sanitary / Health'`);
  ({ ctx, p } = await signIn(b, 'jose@example.com'));
  await p.goto(`${BASE}/admin/applications/${appId}`);
  const forward = p.getByRole('button', { name: /^Forward to \d+ office/ });
  log(await seen(p.getByText(/Accept every document before forwarding/)) && await forward.isDisabled(), 'forwarding is blocked while a document is rejected, with the reason');
  log(asUser('jose@example.com', `select forward_to_offices('${appId}')`).includes('Accept every document'), 'the database refuses to forward with a rejected document');
  log(asUser('jose@example.com', `update applications set status='for_office_review' where id='${appId}'`).includes('Accept every document'), 'the database refuses a direct status change too');
  await docRow(p, cedula).getByRole('button', { name: `Accept ${cedula}` }).click();
  await docRow(p, cedula).getByText('Accepted', { exact: true }).waitFor();
  const offices = await p.locator('form li').allTextContents();
  log(offices.join(',') === 'Barangay,Fire (BFP),Zoning', `only offices that cover Services are listed: ${offices.join(', ')}`);
  await forward.click();
  await p.getByRole('heading', { name: 'Reviewing offices' }).waitFor();
  log(sql(`select status from applications where id='${appId}'`) === 'for_office_review', 'forwarding moves the application to For office review');
  log(sql(`select string_agg(o.office_name||':'||r.result, ',' order by o.office_name) from office_reviews r join reviewing_offices o on o.id=r.office_id where application_id='${appId}'`) === 'Barangay:pending,Fire (BFP):pending,Zoning:pending', 'it is assigned to each applicable office, waiting for inspection');
  log(await seen(p.getByText('0 of 3 offices have recorded their result.')), 'the review page shows the office progress');
  log(sql(`select message from notifications where application_id='${appId}' order by id desc limit 1`).includes('for office review'), 'the owner is notified');
  log(asUser('maria@example.com', `select forward_to_offices('${appId}')`).includes('Only a BPLO admin'), "an owner can't forward an application");
  await p.goto(BASE + '/admin');
  log(await seen(p.getByRole('heading', { name: 'With reviewing offices' })) && await seen(p.getByText('0 of 3')), 'the queue lists it under With reviewing offices');
  await ctx.close();
  ({ ctx, p } = await signIn(b, 'ana@example.com'));
  log(await seen(p.getByText('Santos Printing Services')), 'the Fire (BFP) inspector sees it in their assigned inspections');
  await ctx.close();

  await b.close();
})().catch(e => { console.error('ERROR', e.message); process.exit(1); });
