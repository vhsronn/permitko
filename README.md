# PermitKo

**Online Business Permit and Licensing System**
University of Cabuyao, College of Computing Studies, CSP113 Software Engineering 1

PermitKo lets business owners apply for new business permits and renewals online, upload requirements, view computed fees and track their application status. BPLO staff and reviewing offices (Zoning, Fire, Sanitary/Health, Barangay) evaluate applications, staff record payments, and the system generates the receipt and a printable permit with a reference number.

## Modules

| Module | Purpose |
|---|---|
| Account and Profile Management | Registration, login, roles, business profile |
| Online Application | New and renewal forms, requirements checklist, document upload |
| Processing and Tracking | Routing, evaluation, approval or return with remarks, status, notifications |
| Assessment and Payment | Fee and tax computation, payment recording, receipt, permit generation |
| Reporting | Applications by status, businesses by type and barangay, collections, processing time |
| Administration | Users, requirements, fee rates, reviewing offices, audit log |

## Users

- **Business Owner**: applies for permits and renewals, uploads documents, tracks status, downloads the permit
- **BPLO Staff / Evaluator**: verifies documents, forwards to offices, approves or returns, records payments, releases permits
- **Reviewing Office Staff**: records evaluation and inspection results
- **Administrator**: manages users, requirements, fee rates and offices

## Project management

- **Sprint plan:** [docs/SPRINT_PLAN.md](docs/SPRINT_PLAN.md). Five 2-day sprints from December 9 to December 18, 2026.
- **Sprints:** each sprint is a milestone under [Milestones](../../milestones).
- **Labels:** type (`backend`, `frontend`, `database`, `docs`, `testing`) plus one MoSCoW priority (`priority: M`, `priority: S`, `priority: C`). See the sprint plan for the full list.
- **Kanban board:** the PermitKo project under this repository's Projects tab (Todo, In Progress, Done).

## Status lifecycle

DRAFT, SUBMITTED, UNDER_DOCUMENT_REVIEW, FOR_OFFICE_REVIEW, RETURNED, APPROVED, FOR_PAYMENT, PAID, RELEASED
