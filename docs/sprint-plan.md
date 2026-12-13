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

- [ ] PK-01: Repository, branches, and README
- [ ] PK-02: Tech stack and development environment setup
- [ ] PK-03: Database schema from the class diagram
- [ ] PK-04: Database migrations and seed data
- [ ] PK-05: Account registration with email verification
- [ ] PK-06: Login, logout, and role-based access
- [ ] PK-07: Wireframes for core screens

## Sprint 2: Business profiles and online application

Dec 11 to Dec 12, 2026

- [ ] PK-08: Business profile management
- [ ] PK-09: New business permit application form
- [ ] PK-10: Permit renewal prefilled from the previous permit
- [ ] PK-11: Requirements checklist by application and business type
- [ ] PK-12: Requirement document upload
- [ ] PK-13: Draft saving, submission, and application number

## Sprint 3: Processing, review and tracking

Dec 13 to Dec 14, 2026

- [ ] PK-14: Application review and document verification
- [ ] PK-15: Forwarding to reviewing offices
- [ ] PK-16: Reviewing office evaluation results
- [ ] PK-17: Approval and return with remarks
- [ ] PK-18: Resubmission of returned applications
- [ ] PK-19: Application status tracking and history
- [ ] PK-20: In-app and email notifications

## Sprint 4: Assessment, payment and permit release

Dec 15 to Dec 16, 2026

- [ ] PK-21: Fee and tax computation from fee rates
- [ ] PK-22: Assessed fees view
- [ ] PK-23: Payment recording with amount validation
- [ ] PK-24: Receipt generation
- [ ] PK-25: Permit generation and release
- [ ] PK-26: Receipt and permit view and print

## Sprint 5: Administration, reports, testing and release

Dec 17 to Dec 18, 2026

- [ ] PK-27: User account and role management
- [ ] PK-28: Required documents management
- [ ] PK-29: Fee and tax rate settings
- [ ] PK-30: Reviewing office management
- [ ] PK-31: Audit log viewer
- [ ] PK-32: Reports with date filters and PDF export
- [ ] PK-33: System testing and bug fixes
- [ ] PK-34: Deployment and final documentation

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
