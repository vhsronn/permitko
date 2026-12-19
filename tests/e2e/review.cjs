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
const pdf = name => ({ name, mimeType: 'application/pdf', buffer: Buffer.from('%PDF-1.4\n1 0 obj<<>>endobj\ntrailer<<>>\n%%EOF\n') });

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

  // ---------- PK-16: reviewing office evaluation results ----------
  const fireReview = sql(`select r.id from office_reviews r join reviewing_offices o on o.id=r.office_id where application_id='${appId}' and o.office_name='Fire (BFP)'`);
  const zoningReview = sql(`select r.id from office_reviews r join reviewing_offices o on o.id=r.office_id where application_id='${appId}' and o.office_name='Zoning'`);
  ({ ctx, p } = await signIn(b, 'ana@example.com'));
  await p.getByRole('link', { name: 'Santos Printing Services' }).click(); await p.waitForURL(`**/office/inspections/${fireReview}`);
  log(await seen(p.getByRole('heading', { name: 'Santos Printing Services' })) && await seen(p.getByText('Waiting for inspection')), 'the inspector opens the assigned inspection');
  const docLink = await p.locator('a[href*="token="]').first().getAttribute('href');
  log(docLink && (await fetch(docLink)).status === 200, 'the inspector can open the uploaded documents');
  await p.getByLabel(/^Returned/).check();
  await p.getByRole('button', { name: 'Save result' }).click();
  log(await seen(p.getByText('Say what the owner must fix before your office can approve.')), 'a return without remarks is refused');
  log(await p.getByLabel(/^Returned/).isChecked(), 'the choice is kept after the error');
  log(asUser('ana@example.com', `update office_reviews set result='approved', inspection_date=current_date + 5 where id='${fireReview}'`).includes('cannot be in the future'), 'the database refuses a future inspection date');
  log(asUser('ana@example.com', `update office_reviews set result='approved', inspection_date=current_date where id='${zoningReview}'`) === '' && sql(`select result from office_reviews where id='${zoningReview}'`) === 'pending', "an inspector can't record another office's result");
  await p.getByLabel(/^Approved/).check();
  await p.getByLabel('Remarks', { exact: true }).fill('Two serviced extinguishers and a marked exit. Passed.');
  await p.getByRole('button', { name: 'Save result' }).click(); await p.waitForURL('**?saved=1');
  log(sql(`select r.result||' '||u.email||' '||(r.reviewed_at is not null) from office_reviews r join auth.users u on u.id=r.reviewer_id where r.id='${fireReview}'`) === 'approved ana@example.com true', 'the result is saved with the inspector and the time');
  log(await seen(p.getByText('Result saved.')), 'the inspector sees that it is saved');
  await p.getByRole('link', { name: 'Completed inspections' }).first().click(); await p.waitForURL('**/office/completed');
  log(await seen(p.getByText('Two serviced extinguishers')) && await seen(p.getByText('Approved', { exact: true })), 'it is listed under Completed inspections');
  await p.goto(BASE + '/office');
  log(await seen(p.getByText('Nothing to inspect')), 'it leaves the assigned list');
  await p.goto(`${BASE}/office/inspections/${zoningReview}`);
  log(await seen(p.getByText('This page is not available')), "an inspector can't open another office's inspection");
  await ctx.close();
  ({ ctx, p } = await signIn(b, 'jose@example.com'));
  await p.goto(`${BASE}/admin/applications/${appId}`);
  log(await seen(p.getByText('1 of 3 offices have recorded their result.')) && await seen(p.getByText('Two serviced extinguishers')), 'the admin sees the office result');
  await ctx.close();

  // ---------- PK-17: approval and return with remarks ----------
  const approveBtn = p => p.getByRole('button', { name: 'Approve application' });
  ({ ctx, p } = await signIn(b, 'jose@example.com'));
  await p.goto(`${BASE}/admin/applications/${appId}`);
  log(await approveBtn(p).isDisabled() && await seen(p.getByText(/2 still have not/)), 'approval waits until every office has recorded its result');
  log(asUser('jose@example.com', `update applications set status='approved' where id='${appId}'`).includes('Wait until every reviewing office'), 'the database refuses an early approval');
  sql(`update office_reviews set result='approved', inspection_date=current_date where id=(select r.id from office_reviews r join reviewing_offices o on o.id=r.office_id where application_id='${appId}' and o.office_name='Barangay')`);
  sql(`update office_reviews set result='returned', inspection_date=current_date, remarks='The signboard is inside the road setback. Move it before re-inspection.' where id='${zoningReview}'`);
  await p.reload();
  log(await approveBtn(p).isDisabled() && await seen(p.getByText(/An office returned this application/)), 'an application an office returned cannot be approved');
  log(asUser('jose@example.com', `update applications set status='approved' where id='${appId}'`).includes('An office returned this application'), 'the database refuses that approval too');
  const remarksBox = p.getByLabel('Remarks for the owner');
  log((await remarksBox.inputValue()).startsWith('Zoning: The signboard is inside the road setback.'), "the return remarks start from the office's reason");
  await p.getByRole('button', { name: 'Return to the owner' }).click();
  await p.getByText('Returned to the owner').waitFor();
  log(sql(`select status||' | '||remarks from applications where id='${appId}'`).startsWith('returned | Zoning: The signboard'), 'the application is returned with the remarks');
  log(sql(`select message from notifications where application_id='${appId}' order by id desc limit 1`).includes('was returned: Zoning: The signboard'), 'the owner is notified with the remarks');
  log(asUser('ana@example.com', `update office_reviews set remarks='changed' where id='${fireReview}'`).includes('only be recorded while the application is with the reviewing offices'), 'office results are locked once the BPLO decides');
  await ctx.close();

  // A second application, approved all the way through.
  const renewalId = sql(`select a.id from applications a join businesses b on b.id=a.business_id where b.business_name='Santos Sari-Sari Store'`);
  sql(`update applications set gross_sales_declared=1200000 where id='${renewalId}'`);
  sql(`insert into application_documents (application_id, requirement_id, file_name, file_path, file_type) select '${renewalId}', r.id, r.name||'.pdf', 'test/'||r.id||'.pdf', 'application/pdf' from requirements r where r.is_active and r.is_required and 'renewal'=any(r.applies_to)`);
  log(asUser('maria@example.com', `update applications set status='submitted' where id='${renewalId}'`) === '', 'the owner submits a renewal');
  log(asUser('jose@example.com', `update applications set status='under_document_review' where id='${renewalId}'; update application_documents set verification_status='accepted' where application_id='${renewalId}'; select forward_to_offices('${renewalId}')`) === '', 'the admin accepts its documents and forwards it');
  sql(`update office_reviews set result='approved', inspection_date=current_date where application_id='${renewalId}'`);
  const renewalNo = sql(`select application_no from applications where id='${renewalId}'`);
  ({ ctx, p } = await signIn(b, 'jose@example.com'));
  await p.goto(`${BASE}/admin/applications/${renewalId}`);
  log(await seen(p.getByText('Every reviewing office approved.', { exact: false })) && await approveBtn(p).isEnabled(), 'approval is offered once every office approved');
  await approveBtn(p).click();
  await p.getByRole('heading', { name: 'Assessed fees' }).waitFor();
  log(sql(`select status from applications where id='${renewalId}'`) === 'for_payment', `${renewalNo} is approved and its fees are assessed`);
  log(sql(`select string_agg(new_status||' '||u.email, ', ' order by h.id) from status_history h join auth.users u on u.id=h.changed_by where application_id='${renewalId}' and new_status in ('approved','for_payment')`) === 'approved jose@example.com, for_payment jose@example.com', 'the approval is logged with the admin who approved it');
  log(sql(`select string_agg(message, ' | ' order by id) from notifications where application_id='${renewalId}'`).includes('is now approved'), 'the owner is notified of the approval');
  log(!(await p.getByRole('button', { name: 'Return to the owner' }).count()), 'an approved application can no longer be returned');
  await ctx.close();

  // ---------- PK-18: resubmission of returned applications ----------
  // The return also rejected the cedula, so the owner must replace it.
  sql(`update application_documents set verification_status='rejected', verifier_remarks='The cedula is not signed.' where application_id='${appId}' and requirement_id=(select id from requirements where name like 'Community%')`);
  ({ ctx, p } = await signIn(b, 'maria@example.com'));
  await p.goto(`${BASE}/owner/applications/${appId}`);
  log(await seen(p.getByText(/Zoning: The signboard is inside the road setback/)), 'the owner sees the return remarks');
  log(await seen(p.getByText('Replace 1 rejected document to resubmit.')) && await p.getByRole('button', { name: 'Resubmit application' }).isDisabled(), 'resubmitting is blocked until the rejected document is replaced');
  log(asUser('maria@example.com', `update applications set status='submitted' where id='${appId}'`).includes('Replace the rejected documents before resubmitting: Community tax certificate (cedula)'), 'the database refuses the resubmission too');
  await docRow(p, cedula).locator('input[type=file]').setInputFiles(pdf('cedula-signed.pdf'));
  for (let i = 0; i < 40 && !docs().includes('pending'); i++) await new Promise(r => setTimeout(r, 250));
  log(sql(`select file_name||' '||verification_status from application_documents d join requirements r on r.id=d.requirement_id where application_id='${appId}' and r.name like 'Community%'`) === 'cedula-signed.pdf pending', 'the replacement waits for a new check');
  await p.reload();
  log(await seen(p.getByText(/keeps the same number/)), 'the owner is told the application keeps its number');
  await p.getByRole('button', { name: 'Resubmit application' }).click(); await p.waitForURL('**?submitted=1');
  log(sql(`select status||' '||application_no from applications where id='${appId}'`) === `submitted ${appNo}`, `the resubmitted application keeps ${appNo}`);
  log(docs().split(',').filter(x => x === 'accepted').length === 4, 'documents accepted before stay accepted');
  await ctx.close();

  ({ ctx, p } = await signIn(b, 'jose@example.com'));
  log(await seen(p.locator('tr', { has: p.getByText(appNo) }).getByText('Resubmitted')), 'the queue marks it as resubmitted');
  await p.getByRole('link', { name: appNo }).click(); await p.waitForURL(`**/admin/applications/${appId}`);
  log(await seen(p.getByText('Resubmitted after a return')), 'the review page shows the earlier remarks');
  await p.getByRole('button', { name: 'Start document review' }).click();
  await docRow(p, cedula).getByRole('button', { name: `Accept ${cedula}` }).click();
  await docRow(p, cedula).getByText('Accepted', { exact: true }).waitFor();
  await p.getByRole('button', { name: /^Forward to 3 offices/ }).click();
  await p.getByRole('heading', { name: 'Reviewing offices' }).waitFor();
  log(sql(`select string_agg(o.office_name||':'||r.result, ',' order by o.office_name) from office_reviews r join reviewing_offices o on o.id=r.office_id where application_id='${appId}'`) === 'Barangay:approved,Fire (BFP):approved,Zoning:pending', 'forwarding again sends it back only to the office that returned it');
  sql(`update office_reviews set result='approved', inspection_date=current_date, remarks='Signboard moved. Passed.' where id='${zoningReview}'`);
  await p.reload(); await approveBtn(p).click();
  await p.getByRole('heading', { name: 'Assessed fees' }).waitFor();
  log(sql(`select status from applications where id='${appId}'`) === 'for_payment', 'the resubmitted application is approved');
  log(sql(`select string_agg(new_status::text, '>' order by id) from status_history where application_id='${appId}'`).endsWith('returned>submitted>under_document_review>for_office_review>approved>for_payment'), 'the status history shows the whole second round');
  await ctx.close();

  // ---------- A requirement turned off after its document was rejected ----------
  // Its document is no longer on any checklist, so it must not block resubmitting or forwarding.
  const lito = sql(`select id from auth.users where email='lito@example.com'`);
  const shop = sql(`insert into businesses (owner_id, business_name, business_type, address, barangay, capital_investment) values ('${lito}', 'Reyes Hardware', 'Retail', 'Rizal St.', 'Sala', 50000) returning id`).split('\n')[0];
  const edge = sql(`insert into applications (business_id, applicant_id, application_type) values ('${shop}', '${lito}', 'new') returning id`).split('\n')[0];
  sql(`insert into application_documents (application_id, requirement_id, file_name, file_path, file_type) select '${edge}', r.id, r.name||'.pdf', 'test/'||r.id, 'application/pdf' from requirements r where r.is_active and r.is_required and 'new'=any(r.applies_to) and cardinality(r.business_types)=0`);
  sql(`update applications set status='submitted' where id='${edge}'`); sql(`update applications set status='under_document_review' where id='${edge}'`);
  sql(`update application_documents set verification_status='rejected', verifier_remarks='Blurry' where application_id='${edge}' and requirement_id=(select id from requirements where name like 'Community%')`);
  sql(`update applications set status='returned', remarks='Replace the cedula.' where id='${edge}'`);
  sql(`update requirements set is_active=false where name like 'Community%'`);
  log(asUser('lito@example.com', `update applications set status='submitted' where id='${edge}'`) === '', 'an owner can resubmit when the rejected document is no longer required');
  log(asUser('jose@example.com', `update applications set status='under_document_review' where id='${edge}'; update application_documents d set verification_status='accepted' from requirements r where r.id=d.requirement_id and r.is_active and d.application_id='${edge}'; select forward_to_offices('${edge}')`) === '', 'the admin can forward it without the turned-off document');
  sql(`update requirements set is_active=true where name like 'Community%'`);

  await b.close();
})().catch(e => { console.error('ERROR', e.message); process.exit(1); });
