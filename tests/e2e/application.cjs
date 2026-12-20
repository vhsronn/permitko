const { chromium } = require('playwright');
const { execSync } = require('child_process');
const BASE = 'http://localhost:3000';
const DB = 'postgresql://postgres:postgres@127.0.0.1:54322/postgres';
const sql = q => execSync(`psql ${DB} -tA -c "${q.replace(/"/g, '\\"')}"`).toString().trim();
const seen = async (loc, t = 8000) => { try { await loc.first().waitFor({ timeout: t }); return true; } catch { return false; } };
const log = (ok, msg) => { console.log((ok ? 'PASS ' : 'FAIL ') + msg); if (!ok) process.exitCode = 1; };
const pdf = name => ({ name, mimeType: 'application/pdf', buffer: Buffer.from('%PDF-1.4\n1 0 obj<<>>endobj\ntrailer<<>>\n%%EOF\n') });
async function signIn(b, email) {
  const ctx = await b.newContext({ viewport: { width: 1280, height: 1000 } }); const p = await ctx.newPage();
  await p.goto(BASE + '/login'); await p.fill('#email', email); await p.fill('#password', 'Permit2026');
  await p.click('button[type=submit]'); await p.waitForURL(/\/(owner|admin|office)/);
  return { ctx, p };
}
async function uploadFor(p, requirement, file) {
  const row = p.locator('li', { has: p.getByText(requirement, { exact: true }) });
  await row.locator('input[type=file]').setInputFiles(file);
}
async function waitDocs(appId, n) { for (let i = 0; i < 40; i++) { if (Number(sql(`select count(*) from application_documents where application_id='${appId}'`)) >= n) return true; await new Promise(r => setTimeout(r, 250)); } return false; }
(async () => {
  sql(`delete from applications where id='bbbbbbbb-0000-0000-0000-00000000000a'`); // leftover from the business test's lock check
  const b = await chromium.launch();
  let { ctx, p } = await signIn(b, 'maria@example.com');
  await p.getByRole('link', { name: 'Apply for a permit' }).click(); await p.waitForURL('**/applications/new');
  await p.getByText('Which business is this permit for?').waitFor();
  await p.getByLabel(/New business/).check();
  await p.getByRole('button', { name: 'Start application' }).click(); await p.waitForURL(/applications\/[0-9a-f-]{36}$/);
  const appId = p.url().split('/').pop();
  log(await seen(p.getByRole('heading', { name: 'Draft application' })), 'starting creates a draft application');
  log(sql(`select status from applications where id='${appId}'`) === 'draft', 'the draft is saved in the database');
  const reqNames = await p.locator('li > div > p:first-child').allTextContents();
  log(reqNames.length === 5, `the checklist for a new Services business has 5 requirements: ${reqNames.join(', ')}`);
  log(await p.getByRole('button', { name: 'Submit application' }).isDisabled(), 'submit is disabled while documents are missing');
  log(await seen(p.getByText('Upload 5 more required documents to submit.')), 'it says how many documents are missing');
  // bad files
  await uploadFor(p, 'DTI business name registration', { name: 'notes.txt', mimeType: 'text/plain', buffer: Buffer.from('hello') });
  log(await seen(p.getByText('Upload a PDF, JPG or PNG file.')), 'a .txt file is refused');
  await uploadFor(p, 'DTI business name registration', { name: 'huge.pdf', mimeType: 'application/pdf', buffer: Buffer.alloc(12 * 1024 * 1024, 1) });
  log(await seen(p.getByText(/larger than 10 MB/)), 'a 12 MB file is refused');
  // good files
  const required = ['DTI business name registration', 'Barangay business clearance', 'Contract of lease or land title', 'Community tax certificate (cedula)', 'Fire extinguisher service certificate'];
  for (const [i, r] of required.entries()) {
    await uploadFor(p, r, i === 1 ? { name: 'Brgy Clearance.png', mimeType: 'image/png', buffer: Buffer.from('89504e470d0a1a0a', 'hex') } : pdf(`${r}.pdf`));
    await waitDocs(appId, i + 1);
  }
  await p.reload(); await p.getByText('Requirements', { exact: true }).waitFor();
  log(Number(sql(`select count(*) from application_documents where application_id='${appId}'`)) === 5, 'all 5 documents are recorded');
  log(Number(sql(`select count(*) from storage.objects where bucket_id='documents' and name like '%${appId}%'`)) === 5, 'all 5 files are in the private documents bucket');
  const link = await p.locator('li a[href*="token="]').first().getAttribute('href');
  log(link && (await (await fetch(link)).status) === 200, 'an uploaded file opens through a signed link');
  log(await p.getByRole('button', { name: 'Submit application' }).isEnabled(), 'submit is enabled once everything is uploaded');
  await p.getByRole('button', { name: 'Submit application' }).click(); await p.waitForURL('**?submitted=1');
  const appNo = sql(`select application_no from applications where id='${appId}'`);
  log(/^BPLO-\d{4}-\d{5}$/.test(appNo) && await seen(p.getByText(`Your application number is ${appNo}`)), `submitting shows the application number ${appNo}`);
  log(sql(`select status from applications where id='${appId}'`) === 'submitted', 'the application is now submitted');
  log(!(await p.getByRole('button', { name: /Upload|Replace|Submit/ }).count()), 'a submitted application can no longer be changed');
  log(sql(`select message from notifications order by id desc limit 1`).includes(appNo), 'the owner gets a notification');
  await p.screenshot({ path: require('path').join(require('os').tmpdir(), 'permitko-app-submitted.png'), fullPage: true });
  // duplicate
  await p.goto(BASE + '/owner/applications/new'); await p.getByText('Which business is this permit for?').waitFor();
  await p.getByRole('button', { name: 'Start application' }).click(); await p.waitForURL(/existing=1/);
  log(p.url().includes(appId), 'starting a second application for the same business opens the open one');
  // renewal without and with a previous permit
  const owner = sql(`select id from auth.users where email='maria@example.com'`);
  sql(`insert into businesses (owner_id, business_name, business_type, address, barangay, capital_investment, gross_sales) values ('${owner}', 'Santos Sari-Sari Store', 'Retail', 'P. Burgos St.', 'Pulo', 80000, 1200000)`);
  await p.goto(BASE + '/owner/applications/new'); await p.getByText('Santos Sari-Sari Store').waitFor();
  await p.getByLabel(/Santos Sari-Sari Store/).check(); await p.getByLabel(/Renewal/).check();
  await p.getByRole('button', { name: 'Start application' }).click();
  log(await seen(p.getByText('A renewal needs a previous permit for this business. Apply as New instead.')), 'a renewal without a previous permit is refused with a clear reason');
  const store = sql(`select id from businesses where business_name='Santos Sari-Sari Store'`);
  sql(`insert into permits (business_id, permit_no, reference_no, issue_date, expiry_date, status) values ('${store}', 'BP-2026-00122', 'REF-2026-00122', '2026-01-08', '2026-12-31', 'active')`);
  log(await p.getByLabel(/Santos Sari-Sari Store/).isChecked() && await p.getByLabel(/Renewal/).isChecked(), 'the business and type stay chosen after the error');
  await p.getByRole('button', { name: 'Start application' }).click(); await p.waitForURL(/applications\/[0-9a-f-]{36}$/);
  const renewalId = p.url().split('/').pop();
  log(await seen(p.getByText('BP-2026-00122')), 'the renewal shows the previous permit');
  log(await p.locator('#gross_sales_declared').inputValue() === '1200000', 'gross sales are prefilled from the business profile');
  log(sql(`select previous_permit_id is not null from applications where id='${renewalId}'`) === 't', 'the renewal is linked to the previous permit');
  const renewalReqs = await p.locator('li > div > p:first-child').allTextContents();
  log(renewalReqs.length === 5 && renewalReqs.some(r => r.includes('Previous business permit')), `the renewal checklist differs from a new one: ${renewalReqs.join(', ')}`);
  await ctx.close();
  // returned and resubmitted
  sql(`update applications set status='under_document_review' where id='${appId}'`);
  sql(`update applications set status='returned', remarks='Page 1 of the lease contract is blurred. Upload a clear scan.' where id='${appId}'`);
  ({ ctx, p } = await signIn(b, 'maria@example.com'));
  await p.goto(`${BASE}/owner/applications/${appId}`);
  log(await seen(p.getByText('Page 1 of the lease contract is blurred.')), 'a returned application shows the BPLO remarks');
  await uploadFor(p, 'Contract of lease or land title', pdf('lease-clear.pdf'));
  for (let i = 0; i < 40 && sql(`select file_name from application_documents d join requirements r on r.id=d.requirement_id where application_id='${appId}' and r.name like 'Contract%'`) !== 'lease-clear.pdf'; i++) await new Promise(r => setTimeout(r, 250));
  log(sql(`select file_name from application_documents d join requirements r on r.id=d.requirement_id where application_id='${appId}' and r.name like 'Contract%'`) === 'lease-clear.pdf', 'the owner replaces the document');
  log(Number(sql(`select count(*) from storage.objects where bucket_id='documents' and name like '%${appId}%'`)) === 5, 'the old file is removed from storage');
  await p.reload(); await p.getByRole('button', { name: 'Resubmit application' }).click(); await p.waitForURL('**?submitted=1');
  log(sql(`select status||' '||application_no from applications where id='${appId}'`) === `submitted ${appNo}`, `resubmitting keeps the number ${appNo}`);
  await ctx.close();
  // another owner
  ({ ctx, p } = await signIn(b, 'lito@example.com'));
  await p.goto(`${BASE}/owner/applications/${appId}`);
  log(await seen(p.getByText('This page is not available')) && !(await p.getByText(appNo).count()), "another owner can't open Maria's application");
  await ctx.close(); await b.close();
})().catch(e => { console.error('ERROR', e.message); process.exit(1); });
