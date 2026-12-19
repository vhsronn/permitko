# Wireframes

These wireframes show the main screens of PermitKo before we built them. They help the team agree on what each page shows and what each user can do. The screens are designed in Figma, on the page "System UI/UX Design Prototype":

https://www.figma.com/design/orhDXuJkcPhrGbRjM1pkmt/PermitKo

## Design notes

- Brand colors are forest green and paper white.
- Headings use Newsreader. Body text uses Public Sans.
- Corners are 4px.
- Every screen has a light mode and a dark mode. Both are made from the same color variables. The dark copies are saved with the suffix `-dark`, for example `o2-dashboard-dark.png`.

Dark mode examples:

![O2 Dashboard in dark mode](wireframes/o2-dashboard-dark.png)

![S1 Application queue in dark mode](wireframes/s1-application-queue-dark.png)

## Business owner

### O1 Sign in

![O1 Sign in](wireframes/o1-sign-in.png)

The owner signs in with an email and password, or opens the "Create account" tab to register. The left side explains what PermitKo is for. This screen supports registering an account and logging in.

### O2 Dashboard

![O2 Dashboard](wireframes/o2-dashboard.png)

The owner lands here after signing in. The page shows a greeting, an alert when an application was returned, the owner's businesses with their permit status, and a list of all applications. A renewal season card offers to start a renewal. This screen supports tracking applications.

### O3 New application

![O3 New application](wireframes/o3-new-application.png)

Step 1 of 3 of the application. The owner chooses a new business or a renewal, then fills in the business information. For a renewal, the details are copied from the last permit. The owner can save a draft and come back later.

### O4 Upload requirements

![O4 Upload requirements](wireframes/o4-upload-requirements.png)

Step 2 of 3. The owner sees the list of required documents for the business type, with the file name and a status of uploaded or missing. The owner uploads or replaces each file, up to 10 MB, as a PDF or a photo. A side card shows how many files are uploaded before the owner can review and submit.

### O5 Application status

![O5 Application status](wireframes/o5-application-status.png)

The owner follows one application here by its number. A routing slip shows the result from each office: checked, cleared, returned or waiting. A status history lists every change with the date and remarks. If an office returns the application, the owner sees the remark and a "Fix and resubmit" button.

### O6 Fees to pay

![O6 Fees to pay](wireframes/o6-fees-to-pay.png)

After the offices approve, the owner sees the assessment of fees: the Mayor's permit fee, business tax, garbage fee, inspection fees and the total due. A "How to pay" card explains how to pay at the City Treasurer's Office. The owner can download the assessment as a PDF.

### O7 Permit

![O7 Permit](wireframes/o7-permit.png)

When the payment is recorded, the Mayor's Permit is released. The owner sees the permit with its number and validity dates, and can download or print it or view the official receipt. This screen supports permit release.

## BPLO admin

### S1 Application queue

![S1 Application queue](wireframes/s1-application-queue.png)

The admin sees the applications to process, oldest first. Counts at the top show how many are waiting for a document check, with reviewing offices, returned to the owner and for payment. The admin can search and filter, then opens an application with "Review". The side menu also leads to the settings pages.

### S2 Review application

![S2 Review application](wireframes/s2-review-application.png)

The admin checks each uploaded document and sees whether it is accepted, unreadable or not checked. The admin then chooses which reviewing offices to send the application to, or returns it to the owner with remarks.

### S3 Record payment

![S3 Record payment](wireframes/s3-record-payment.png)

The admin enters the official receipt number, the date paid, the amount and the payment mode. The system checks that the amount matches the assessment. When the admin saves, PermitKo generates the permit number and tells the owner the permit is ready.

### S4 Fees and tax rates

![S4 Fees and tax rates](wireframes/s4-fees-and-tax-rates.png)

The admin manages the rates the system uses to compute fees. Each fee shows what it applies to, its basis and its rate. The admin can add a fee or edit one, and choose the date it takes effect. Applications that were already assessed keep their current fees.

### S5 Reports

![S5 Reports](wireframes/s5-reports.png)

The admin picks a report and a date range. The page shows applications by status, collections by barangay, and totals such as average processing time and permits released. The admin can export the report as a PDF.

## Reviewing office

### R1 Inspection

![R1 Inspection](wireframes/r1-inspection.png)

An office staff member, for example from the Fire Office (BFP), sees only the businesses assigned to that office, with the schedule and status. After the inspection, the staff member records the date, the result (approved or returned) and remarks, then saves the result.

## How the screens connect

1. The owner registers and signs in (O1).
2. The owner starts an application and fills in the business details (O3).
3. The owner uploads the required documents (O4).
4. The BPLO admin checks the documents and sends the application to the reviewing offices (S1, S2).
5. Each reviewing office inspects and records its result (R1).
6. The owner follows the progress and fixes any returned item (O2, O5).
7. After approval, the owner sees the fees and pays at the City Treasurer (O6).
8. The admin records the payment (S3).
9. The permit is released and the owner prints it (O7).

The admin keeps the fee rates (S4) and the reports (S5) up to date.
