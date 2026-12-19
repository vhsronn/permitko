# PermitKo user guide

How to use PermitKo, for each kind of user. The online system is at **https://permitko.vercel.app**.

An application moves through these steps. Every change is shown in the application's **Status history**, and the business owner gets a notification.

| Step | Who acts | Status after |
|---|---|---|
| Fill in the application and upload the documents | Business owner | Draft |
| Submit | Business owner | Submitted |
| Check the documents | BPLO admin | Under document review |
| Forward to the reviewing offices | BPLO admin | For office review |
| Inspect and record the result | Reviewing offices | (each office: Approved or Returned) |
| Approve (fees are computed) | BPLO admin | For payment |
| Pay at the City Treasurer's Office, then record the payment | Business owner, then BPLO admin | Paid |
| Release the permit | BPLO admin | Released |

At either review step the BPLO admin can **return** the application with remarks. The owner fixes it and resubmits it, and it keeps the same application number.

## Business owner

### Create an account
1. Open PermitKo and click **Register**. Enter your name, email, mobile number and a password (at least 8 characters, with a letter and a number).
2. Open the confirmation email and click the link, then sign in.

### Add your business
1. Go to **My businesses** and click **Add business**.
2. Enter the business name, type, address and barangay, and the capital investment. For a renewal, also enter last year's gross sales.
3. Also fill in **Owner details** (home address and valid ID) once.

### Apply for a permit
1. On the **Dashboard**, click **Apply for a permit**. Choose the business, and **New** or **Renewal** (a renewal needs a previous permit).
2. The **requirements checklist** shows the documents for your application type and business type. Click **Upload** for each one (PDF, JPG or PNG, up to 10 MB). Your progress is saved as a draft.
3. When everything required is uploaded, click **Submit application**. You get an application number like `BPLO-2026-00001`.

### Follow your application
- Open the application from **Applications** to see its status, the **Status history**, and any remarks.
- **Notifications** lists every change, with an unread count in the sidebar. If email is set up, you also get each one by email.
- **If it is returned:** read the remarks, replace the documents marked **Rejected** (or fix what the remarks say), then click **Resubmit application**.

### Pay and get your permit
1. When the application is approved, **Payments** shows the fees, how each was computed, and the total.
2. Pay the total at the **City Treasurer's Office, Cabuyao City Hall**, giving your application number. Keep the official receipt.
3. The BPLO records your payment. Your **receipt** appears under **Payments** (click **View receipt** to print it).
4. When the BPLO releases your permit, open **Permits** and click **View and print**, then **Print permit**. Display it at your place of business.

## BPLO admin

### Process applications
1. **Application queue** lists applications to check (oldest first), those with the reviewing offices, and those ready for your next step.
2. Open an application and click **Start document review**. Open each file, then click **Accept**, or **Reject** with a reason.
3. When every document is accepted, click **Forward to N offices**. It goes to every active office that covers the business type.
4. When every office has approved, click **Approve application**. The fees are computed from this year's rates, and the owner is asked to pay.
5. To send it back instead, write the **remarks for the owner** (they start from the reasons already given) and click **Return to the owner**.

### Record a payment and release the permit
1. When the owner has paid, open the application (or go to **Payments**). Under **Record payment**, enter the OR number, the amount (it must equal the total exactly), the date and where it was paid.
2. A receipt is issued and the application is **Paid**.
3. Click **Release permit**. The permit gets its permit number and reference number, and is valid until December 31.
4. **Released permits** lists every permit. Click **View** to print a copy.

### Look things up
- **Business records**: search by business, owner, application number or permit number, and filter by type and barangay.
- **Reports**: choose a date range to see applications by status, by business type and barangay, collections, and processing time. Click **Export PDF** to download it.
- **Activity log**: every change to settings, payments, permits and user roles, with who made it.

### Settings
- **User accounts**: add staff accounts (BPLO admin or reviewing office staff), give an existing account a role, change roles and offices, or deactivate an account. You can't remove your own admin access.
- **Required documents**: add, edit or turn off documents, for new and/or renewal applications and for some or all business types.
- **Fees and tax rates**: the rates of each year. Add or edit a rate, or click **Copy 2026 rates to 2027** to start a new year. Changes apply to applications approved from then on.
- **Reviewing offices**: add, edit or turn off offices, and choose the business types each one inspects.

## Reviewing office staff

1. **Assigned inspections** lists the businesses the BPLO forwarded to your office.
2. Click a business to see its details and documents. After the inspection, enter the **inspection date**, choose **Approved** or **Returned**, add remarks (required for a return) and click **Save result**. You can change it until the BPLO decides.
3. **Completed inspections** lists every result your office recorded.

## Any user

- **Dark mode / Light mode** at the top right switches the colors.
- On a phone, the links are under the **Menu** button.
- Printed receipts and permits are always light, like paper.
