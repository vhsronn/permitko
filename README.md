# PermitKo

**Online Business Permit and Licensing System**
University of Cabuyao, College of Computing Studies, CSP109 Software Engineering 1

PermitKo lets business owners apply for new business permits and renewals online, upload requirements, view computed fees and track their application status. BPLO admins and reviewing offices (Zoning, Fire, Sanitary/Health, Barangay) evaluate applications, BPLO admins record payments and manage the system settings, and the system generates the receipt and a printable permit with a reference number.

## Tech stack

- **Next.js 16** (App Router, TypeScript, Tailwind CSS) for the web app
- **Supabase** for the PostgreSQL database, login, roles and document storage
- **Vercel** for hosting

## Getting started

1. Install Node.js 22 or later.
2. Install the packages:

   ```
   npm install
   ```

3. Copy `.env.example` to `.env.local` and fill in your Supabase project URL and publishable key (Supabase dashboard > Project Settings > API). Never commit `.env.local`.
4. Set up the database: follow [docs/database.md](docs/database.md) to run the migrations and seed data, and to make your first BPLO admin.
5. In the Supabase dashboard, open **Authentication > URL Configuration**. Set **Site URL** to `http://localhost:3000` (your Vercel address once deployed) and add `http://localhost:3000/auth/confirm` to **Redirect URLs**, so the email confirmation link opens PermitKo.
6. Start the app and open http://localhost:3000:

   ```
   npm run dev
   ```

### Notification emails (optional)

Every status change shows up under **Notifications** for the business owner. To also email them a copy, set an SMTP server in `.env.local` (and in Vercel's environment variables): `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS` and `EMAIL_FROM`. See `.env.example` for a Gmail example. With no `SMTP_HOST`, notifications stay in the app only. Treat `SMTP_PASS` as a secret: never commit it.

### Run Supabase on your computer (optional)

To develop without touching the shared Supabase project, run Supabase locally with Docker:

```
npx supabase start
```

This applies every migration and the seed data, and prints a local URL and publishable key: put them in `.env.local`. Confirmation emails go to a local inbox at http://127.0.0.1:54324 instead of real email. To see notification emails there too, set `SMTP_HOST=127.0.0.1` and `SMTP_PORT=54325` in `.env.local`. `npx supabase db reset` starts the local database over. `npx supabase stop` shuts it down.

If your network blocks Supabase's image registry, set `SUPABASE_INTERNAL_IMAGE_REGISTRY=docker.io` before `npx supabase start` to download the same images from Docker Hub.

Before you open a pull request, run the same checks as CI:

```
npm run lint
npm run typecheck
npm run build
```

## Modules

| Module | Purpose |
|---|---|
| Account and Profile Management | Registration, login, roles, business profile |
| Online Application | New and renewal forms, requirements checklist, document upload |
| Processing and Tracking | Routing, evaluation, approval or return with remarks, status, notifications |
| Assessment and Payment | Fee and tax computation, payment recording, receipt, permit generation |
| Reporting | Applications by status, businesses by type and barangay, collections, processing time |
| Administration | Users, requirements, fee rates, reviewing offices, audit log (used by the BPLO Admin) |

## Users

PermitKo has three kinds of users. BPLO staff and the administrator are one role, the BPLO Admin.

- **Business Owner**: applies for permits and renewals, uploads documents, tracks status, downloads the permit
- **BPLO Admin**: BPLO staff who process applications and also run the system. They verify documents, forward applications to the reviewing offices, approve or return them, record payments and release permits. They also manage user accounts, required documents, fee and tax rates, reviewing offices and the audit log
- **Reviewing Office Staff**: records evaluation and inspection results

## Project management

- **Naming rules:** issues are titled `PK-NN: Title`, branches are `feature/…`, `fix/…` or `docs/…`, and commits start with `feat:`, `fix:`, `docs:`, `refactor:`, `test:` or `chore:` and end with `(PK-NN)`. See [CONTRIBUTING.md](CONTRIBUTING.md).
- **Sprint plan:** [docs/sprint-plan.md](docs/sprint-plan.md). Five 2-day sprints from December 9 to December 18, 2026.
- **Sprints:** each sprint is a milestone named `Sprint N` under [Milestones](../../milestones).
- **Labels:** type (`backend`, `frontend`, `database`, `docs`, `testing`) plus one MoSCoW priority (`priority: M`, `priority: S`, `priority: C`). See the sprint plan for the full list.
- **Kanban board:** the PermitKo project under this repository's Projects tab (Todo, In Progress, Done).

## Status lifecycle

DRAFT, SUBMITTED, UNDER_DOCUMENT_REVIEW, FOR_OFFICE_REVIEW, RETURNED, APPROVED, FOR_PAYMENT, PAID, RELEASED

## Use of AI assistance

We used Claude (Anthropic) as an AI coding assistant for parts of this project, including code, tests, documentation, diagrams and the UI design. The team decided what to build, reviewed each change before merging it, tested the system with every user role and is responsible for the final result. Early commits carry a `Co-Authored-By: Claude` line and one is authored by Claude; from December 13 on, commits no longer carry that line, but the assistance continued in the same way.
