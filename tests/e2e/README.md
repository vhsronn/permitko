# Browser tests

End-to-end tests that drive the real app in a browser (Playwright) against a local Supabase. They cover sign-up with email confirmation, sign-in and role-based access (`auth`), business profiles (`business`), the application flow from draft to submit, renewal, return and resubmit (`application`), the BPLO review, office inspections, approval and resubmission (`review`), in-app and email notifications (`notifications`), fees, payment, receipts and permits (`payments`), the admin's settings and reports (`admin`), and a system test of the remaining pages and every page for each role (`system`). The use case coverage is in [docs/testing.md](../../docs/testing.md).

## Before you run them

1. Docker running, and local Supabase started: `npx supabase start`
2. `.env.local` pointing at the local Supabase (URL and publishable key from `npx supabase start`), with `SMTP_HOST=127.0.0.1` and `SMTP_PORT=54325` so notification emails reach the local inbox
3. `psql` on your PATH (the tests use it to set up roles and check the database)
4. Playwright with Chromium: `npm i -D playwright` then `npx playwright install chromium`
5. The app built and running on port 3000: `npm run build` then `npx next start -p 3000`

## Run

```
node tests/e2e/run.cjs
```

This resets the local database (all local data is deleted), clears the local inbox, then runs `auth`, `business`, `application`, `review`, `notifications`, `payments`, `admin` and `system` in that order. Each check prints `PASS` or `FAIL`.
