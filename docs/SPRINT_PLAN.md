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

- [ ] Set up repository structure, branching rules and README
- [ ] Choose the tech stack and set up the development environment
- [ ] Design the database schema from the class diagram
- [ ] Create database migrations and seed data
- [ ] UC-01 Register account with email verification
- [ ] UC-02 Log in / Log out with role-based access
- [ ] Create UI wireframes for the main pages

## Sprint 2: Business profiles and online application

Dec 11 to Dec 12, 2026

- [ ] UC-03 Manage business profile
- [ ] UC-04 New business permit application form
- [ ] UC-05 Permit renewal prefilled from the previous permit
- [ ] UC-07 Requirements checklist by application type and business type
- [ ] UC-06 Upload requirement documents
- [ ] Save draft, submit and generate the application number

## Sprint 3: Processing, review and tracking

Dec 13 to Dec 14, 2026

- [ ] UC-13/UC-14 Review submitted applications and verify documents
- [ ] UC-15 Forward applications to reviewing offices
- [ ] UC-23 to UC-25 Reviewing office evaluation results
- [ ] UC-16/UC-17 Approve or return applications with remarks
- [ ] UC-10 Resubmit a returned application
- [ ] UC-09 Track application status and status history
- [ ] UC-11 In-app and email notifications

## Sprint 4: Assessment, payment and permit release

Dec 15 to Dec 16, 2026

- [ ] Compute fees and taxes from the configured fee rates
- [ ] UC-08 View assessed fees
- [ ] UC-18 Record payment with amount validation
- [ ] UC-19 Generate receipt
- [ ] UC-20 Generate and release the permit
- [ ] UC-12 View and print the receipt and permit

## Sprint 5: Administration, reports, testing and release

Dec 17 to Dec 18, 2026

- [ ] UC-26 Manage user accounts and roles
- [ ] UC-27 Manage required documents
- [ ] UC-28 Configure fee and tax rates
- [ ] UC-29 Manage reviewing offices
- [ ] UC-30 Audit log
- [ ] UC-22/UC-31 Reports with date filters and PDF export
- [ ] System testing and bug fixes
- [ ] Deploy the system and finish the documentation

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
