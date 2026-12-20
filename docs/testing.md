# System testing

PK-33. Every use case of PermitKo is tested end to end in a real browser (Playwright) against a local Supabase, by the suites in `tests/e2e`. How to run them: [tests/e2e/README.md](../tests/e2e/README.md).

**Last full run: December 20, 2026, on the release candidate. 248 checks, 248 passed.**

| Suite | What it covers | Checks |
|---|---|---|
| `auth` | Registration with email confirmation, sign-in, sign-out, role-based access | 22 |
| `business` | Business profiles and owner details | 14 |
| `application` | New and renewal applications, checklist, upload, draft, submit, return and resubmit | 27 |
| `review` | Document check, forwarding, office inspections, approval, return, resubmission | 67 |
| `notifications` | In-app notifications and email copies | 12 |
| `payments` | Fee assessment, payment, receipts, permit release, printing | 53 |
| `admin` | User accounts, fee and tax rates, reports and PDF export | 33 |
| `system` | Activity log, reviewing offices, required documents, status history, business records, the queue, the phone menu, and every page for each role | 20 |

Most suites also check the database rules directly, signed in as each role, so a rule holds even if someone calls the database without the app.

## Use cases

| Use case | Tested in | What is checked |
|---|---|---|
| UC-01 Register account | `auth` | Validation, confirmation email, every sign-up is a business owner |
| UC-02 Log in / log out | `auth`, `admin` | Wrong password, unconfirmed email, role home pages, deactivated accounts |
| UC-03 Manage business profile | `business` | Add and edit, required fields, locked while an application is open |
| UC-04 Apply for new business permit | `application` | Draft, one open application per business |
| UC-05 Apply for permit renewal | `application` | Needs a previous permit, prefilled gross sales |
| UC-06 Upload requirements | `application`, `review` | File type and size, private storage, signed links, replace |
| UC-07 View requirements checklist | `application`, `system` | Depends on application and business type, follows the admin's settings |
| UC-08 View assessed fees | `payments` | Breakdown, total, how to pay, other owners can't see it |
| UC-09 Track application status | `system` | Status history with return remarks |
| UC-10 Resubmit returned application | `application`, `review` | Same number, rejected documents must be replaced |
| UC-11 View notifications | `notifications` | Unread count, mark read, emails on every status change |
| UC-12 View and print receipt and permit | `payments` | Only the document prints, stays light in dark mode, owner-only |
| UC-13 Review submitted applications | `review`, `system` | Queue, review page, resubmitted marker, next steps |
| UC-14 Verify uploaded documents | `review` | Accept, reject with remarks, only during review |
| UC-15 Forward to reviewing offices | `review` | Only after every document is accepted, offices by business type |
| UC-16 Approve application | `review`, `payments` | Only when every office approved, fees assessed on approval |
| UC-17 Return with remarks | `review` | Remarks required, start from the reasons already given |
| UC-18 Record payment | `payments` | Amount must equal the assessment, unique OR number, final |
| UC-19 Generate receipt | `payments` | Unique number, issued only by the system |
| UC-20 Generate and release permit | `payments` | Unique permit and reference numbers, valid until December 31 |
| UC-21 Search application and business records | `system` | Search by permit or application number, filter by type and barangay |
| UC-22 / UC-31 Generate reports | `admin` | Numbers checked against the data, date range, PDF download |
| UC-23 View assigned applications | `review` | Only the office's own inspections |
| UC-24 Record evaluation / inspection result | `review` | Date not in the future, remarks to return |
| UC-25 Approve or return (office level) | `review` | Locked once the BPLO decides |
| UC-26 Manage user accounts and roles | `admin` | Add staff, give a role, deactivate, no self-lockout |
| UC-27 Manage required documents | `system` | Add a document and see it on the right checklists |
| UC-28 Configure fee and tax rates | `admin` | Validation, one active rate per fee and year, copy a year |
| UC-29 Manage reviewing offices | `system` | Add, unique names, turn off |
| UC-30 View audit log | `system` | Filter by record, changes are named |

## Bugs found and fixed

| Found in | Bug | Fixed in |
|---|---|---|
| Review of PK-28 | A rejected document whose requirement was later turned off blocked resubmission and forwarding, and was hidden from the owner | #58 |
| PK-27 | A user deactivated while signed in was stuck in a redirect loop between `/login` and `/dashboard` | #65 |
| PK-29 | Pages that need the signed-in profile crashed on the server for a deactivated user before the redirect | #66 |
| PK-29 | The fee pages read the date in a way Next.js doesn't allow while pre-rendering, logging an error | #66 |
| PK-33 | On a phone, the full list of links came before every page's content | This pull request |
| PK-33 | Paid applications waiting for their permit, and approved ones whose fees weren't assessed, weren't listed on the admin's queue | This pull request |

## Known limits

- Payments are made at the City Treasurer's Office and recorded by the BPLO. PermitKo does not take online payments.
- On the free Supabase plan, only a few emails can be sent per hour. If a confirmation email doesn't arrive, wait and try again, or set up an email server (see the README).
- The standard PDF fonts have no peso sign, so the PDF report writes amounts as "PHP 1,234.00".
