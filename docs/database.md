# Database

The PermitKo database lives in Supabase (PostgreSQL). The schema follows the Class Diagram, and the business rules are enforced in the database itself, so every screen and every API call follows them.

## Files

| File | What it does |
|---|---|
| `supabase/migrations/0001_schema.sql` | Tables, status values and indexes |
| `supabase/migrations/0002_functions_and_triggers.sql` | Business rules: status order, required documents, application numbers, status history, notifications, audit log |
| `supabase/migrations/0003_row_level_security.sql` | Who can see and change each table |
| `supabase/migrations/0004_document_storage.sql` | The private `documents` bucket for uploaded requirements |
| `supabase/migrations/0005_document_review.sql` | The BPLO admin's document check: only during document review, remarks required to reject |
| `supabase/migrations/0006_office_forwarding.sql` | Forwarding to every active office that covers the business type, only once every document is accepted |
| `supabase/migrations/0007_office_results.sql` | Reviewing office results: only while the application is with the offices, with the inspection date, remarks required to return |
| `supabase/migrations/0008_approval.sql` | Final approval only when every reviewing office approved |
| `supabase/migrations/0009_resubmission.sql` | Resubmitting a returned application only after every rejected document is replaced |
| `supabase/migrations/0010_notification_email.sql` | Email copies of notifications: records when each one was emailed |
| `supabase/migrations/0011_inactive_requirements.sql` | Fix: documents of turned-off requirements no longer block forwarding or resubmission |
| `supabase/migrations/0012_fee_assessment.sql` | Fee and tax assessment from the fee rates, done when an application is approved |
| `supabase/migrations/0013_payment_recording.sql` | Payment recording: only For payment, the amount must equal the assessed total, no future dates, payments are final |
| `supabase/migrations/0014_receipts.sql` | A receipt (RCPT-2026-00001) for every payment, and the change to Paid |
| `supabase/migrations/0015_permit_release.sql` | Permit release: unique permit and reference numbers, valid until December 31, older permits expire |
| `supabase/migrations/0016_user_management.sql` | User accounts: the admin's account list with emails, and safety rules for role changes |
| `supabase/migrations/0017_fee_rate_rules.sql` | Fee rate validation, one active rate per fee, business type and year, and copying a year's rates |
| `supabase/migrations/0018_reports.sql` | Report numbers for a date range: applications, businesses, collections and processing time |
| `supabase/seed.sql` | Reviewing offices, requirements and 2026 fee rates. Safe to run more than once |

Never edit a migration that has already been applied. Add a new numbered file instead.

## Apply it to a Supabase project

**Option A, Supabase CLI**

```
npx supabase login
npx supabase link --project-ref <your-project-ref>
npx supabase db push
```

Then run `supabase/seed.sql` in the SQL editor.

**Option B, SQL editor**

In the Supabase dashboard, open **SQL Editor** and run every migration file in order (0001, 0002 and so on), then `supabase/seed.sql`.

## Roles

| Role | How someone gets it |
|---|---|
| `business_owner` | Every new sign-up |
| `bplo_admin` | Given by another BPLO admin, or in the SQL editor for the first one |
| `office_staff` | Given by a BPLO admin, together with the office they belong to |

A sign-up can never choose its own role. To make the first BPLO admin, sign up normally, then run this in the SQL editor:

```sql
update public.profiles set role = 'bplo_admin'
where id = (select id from auth.users where email = 'admin@example.com');
```

To make someone reviewing office staff:

```sql
update public.profiles
set role = 'office_staff',
    office_id = (select id from public.reviewing_offices where office_name = 'Fire (BFP)')
where id = (select id from auth.users where email = 'inspector@example.com');
```

## Rules the database enforces

- An application always starts as a draft and moves only in this order: draft, submitted, under document review, for office review, approved, for payment, paid, released. It can be returned from either review step, and a returned application can be resubmitted.
- Only the applicant submits or resubmits. Every other step is done by a BPLO admin.
- An application cannot be submitted until every required document for its type (new or renewal) and business type is uploaded.
- The application number (`BPLO-2026-00001`) is created on the first submit and kept on resubmit.
- A returned application can be resubmitted only after every rejected document is replaced. Documents accepted before stay accepted. A document whose requirement the BPLO has turned off no longer counts, for resubmitting or forwarding.
- Returning an application needs remarks for the owner.
- Documents are accepted or rejected only while the application is under document review, and a rejection needs remarks.
- An application is forwarded only when every document is accepted. It goes to every active reviewing office that covers its business type (an office with no business types covers all). On a resubmission, offices that returned it review it again.
- Office staff record Approved or Returned with the inspection date (not in the future) for their own office only, and only while the application is with the offices. Returning needs remarks.
- Fees are assessed only after approval, from the active fee rates of the current year that cover the business type. Fixed fees are the rate's amount. Business tax is a percent of the declared capital (new) or last year's gross sales (renewal). A percent-of-fees rate is taken of all the other fees. Minimum and maximum amounts are applied, and amounts are rounded to the centavo. Assessing moves the application to For payment.
- A fee rate needs a name, a rate of 0 or more (at most 100 for percents), a minimum no larger than its maximum, and a year. Each fee has at most one active rate per business type and year.
- A payment is recorded only for an application that is For payment. The amount must equal the assessed total, the OR number is required and unique, and the payment date cannot be in the future. One payment per application, and a recorded payment cannot be changed or removed.
- Recording a payment issues a receipt with a unique number (RCPT-2026-00001) and moves the application to Paid, in the same step. Receipts are made only by the system and never changed.
- A permit is released only after payment. It gets a unique permit number (BP-2026-00001) and reference number, is valid until December 31 of the year it is issued, and its numbers and dates never change. Releasing it moves the application to Released and expires the business's older permits.
- The BPLO approves an application only when every reviewing office approved it. If any office returned it, the BPLO returns it to the owner with remarks instead.
- Every status change is written to the status history and sends the owner a notification. When an email server is set up, the app also emails each notification once.
- Owners cannot set the application number, accept their own documents, or change their role. Office staff can only record results for their own office.
- Changes to fees, requirements, offices, payments, permits and user roles are written to the audit log.
- A BPLO admin cannot remove their own admin access or deactivate their own account, office staff must have an office, and a deactivated account cannot sign in.

## Who sees what

| Data | Business owner | Reviewing office staff | BPLO admin |
|---|---|---|---|
| Own profile, businesses, applications, documents, fees, payments, permits | Yes | | All |
| Applications assigned to their office | | Yes | All |
| Offices, requirements, fee rates | Read | Read | Read and change |
| Audit log | | | Read |

## Testing

The rules were tested on PostgreSQL 16 with a full application lifecycle: sign-up, submit, review, forward, office result, return, resubmit. The test also tried to break every rule above: self-promotion, submitting without documents, skipping steps, returning without remarks, reading another owner's data, and forging application numbers and document approvals.
