# Sprint Plan

Five sprints of 2 days each, starting December 9, 2026 and ending December 18, 2026. Each sprint is a GitHub milestone and an iteration in the PermitKo project board.

| Sprint | Dates | Goal | Issues |
|---|---|---|---|
| Sprint 1 | Dec 09 to Dec 10, 2026 | Project setup, database and accounts | 7 |
| Sprint 2 | Dec 11 to Dec 12, 2026 | Business profiles and online application | 6 |
| Sprint 3 | Dec 13 to Dec 14, 2026 | Processing, review and tracking | 7 |
| Sprint 4 | Dec 15 to Dec 16, 2026 | Assessment, payment and permit release | 6 |
| Sprint 5 | Dec 17 to Dec 18, 2026 | Administration, reports, testing and release | 8 |

## Sprint 1: Project setup, database and accounts

Dec 09 to Dec 10, 2026

- [ ] PK-01: Set up repository structure, branching rules and README
- [ ] PK-02: Choose the tech stack and set up the development environment
- [ ] PK-03: Design the database schema from the class diagram
- [ ] PK-04: Create database migrations and seed data
- [ ] PK-05: Register account with email verification (UC-01)
- [ ] PK-06: Log in / Log out with role-based access (UC-02)
- [ ] PK-07: Create UI wireframes for the main pages

## Sprint 2: Business profiles and online application

Dec 11 to Dec 12, 2026

- [ ] PK-08: Manage business profile (UC-03)
- [ ] PK-09: New business permit application form (UC-04)
- [ ] PK-10: Permit renewal prefilled from the previous permit (UC-05)
- [ ] PK-11: Requirements checklist by application type and business type (UC-07)
- [ ] PK-12: Upload requirement documents (UC-06)
- [ ] PK-13: Save draft, submit and generate the application number

## Sprint 3: Processing, review and tracking

Dec 13 to Dec 14, 2026

- [ ] PK-14: Review submitted applications and verify documents (UC-13, UC-14)
- [ ] PK-15: Forward applications to reviewing offices (UC-15)
- [ ] PK-16: Reviewing office evaluation results (UC-23 to UC-25)
- [ ] PK-17: Approve or return applications with remarks (UC-16, UC-17)
- [ ] PK-18: Resubmit a returned application (UC-10)
- [ ] PK-19: Track application status and status history (UC-09)
- [ ] PK-20: In-app and email notifications (UC-11)

## Sprint 4: Assessment, payment and permit release

Dec 15 to Dec 16, 2026

- [ ] PK-21: Compute fees and taxes from the configured fee rates
- [ ] PK-22: View assessed fees (UC-08)
- [ ] PK-23: Record payment with amount validation (UC-18)
- [ ] PK-24: Generate receipt (UC-19)
- [ ] PK-25: Generate and release the permit (UC-20)
- [ ] PK-26: View and print the receipt and permit (UC-12)

## Sprint 5: Administration, reports, testing and release

Dec 17 to Dec 18, 2026

- [ ] PK-27: Manage user accounts and roles (UC-26)
- [ ] PK-28: Manage required documents (UC-27)
- [ ] PK-29: Configure fee and tax rates (UC-28)
- [ ] PK-30: Manage reviewing offices (UC-29)
- [ ] PK-31: Audit log (UC-30)
- [ ] PK-32: Reports with date filters and PDF export (UC-22, UC-31)
- [ ] PK-33: System testing and bug fixes
- [ ] PK-34: Deploy the system and finish the documentation

## Labels

Every issue has one or more **type** labels and exactly one **priority** label.

| Label | Meaning |
|---|---|
| `backend` | API routes, server logic, scheduled jobs |
| `frontend` | UI screens and components |
| `database` | Tables, migrations, seed data |
| `docs` | Documentation, diagrams, reports |
| `testing` | Test cases, UAT, regression |
| `priority: M` | MoSCoW: Must |
| `priority: S` | MoSCoW: Should |
| `priority: C` | MoSCoW: Could |
| `bug` | Defects found in testing |
| `blocked` | Waiting on another issue |
| `uat` | User acceptance testing feedback |
| `release` | Release pull request dev → main (Project Manager) |

## Board columns

- **Todo**: planned for the sprint, not started
- **In Progress**: being worked on
- **Done**: finished and merged

Move a card to In Progress when you start it, and close the issue (or merge its pull request) to move it to Done.
