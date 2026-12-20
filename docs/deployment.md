# Deployment

PermitKo runs on **Vercel** (the web app) and **Supabase** (database, login and file storage). The demo is at **https://permitko.vercel.app**, deployed from the `dev` branch.

## 1. Supabase

1. Create a project at supabase.com.
2. In **SQL Editor**, run every file in `supabase/migrations` in number order (`0001` to the last one), then `supabase/seed.sql`. Each should say "Success. No rows returned." Details: [database.md](database.md).
3. In **Authentication → URL Configuration**:
   - **Site URL**: the Vercel address, for example `https://permitko.vercel.app`.
   - **Redirect URLs**: add `https://permitko.vercel.app/auth/confirm` and `http://localhost:3000/auth/confirm`.
4. Make the first BPLO admin: register in the app, then run the SQL in [database.md](database.md#roles). After that, the admin adds other staff under **User accounts**.

## 2. Vercel

1. At vercel.com/new, import the GitHub repository.
2. Under **Settings → Environment Variables**, add these as **Config** (they are meant to be public), for Production, Preview and Development:

   | Name | Value |
   |---|---|
   | `NEXT_PUBLIC_SUPABASE_URL` | Supabase **Project Settings → API**: the project URL |
   | `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | the publishable key (`sb_publishable_…`) |
   | `NEXT_PUBLIC_SITE_URL` | the Vercel address, for example `https://permitko.vercel.app` |

   Never add the Supabase **secret** (`sb_secret_…`) or service role key. PermitKo doesn't use them.
3. Under **Settings → Environments → Production → Branch Tracking**, set the branch to **`dev`**, so every merged pull request goes live.
4. Deploy. The build runs `next build`; GitHub Actions also runs lint, typecheck and build on every pull request.

### Optional: notification emails

To email owners a copy of each notification, add `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS` and `EMAIL_FROM` in Vercel (mark `SMTP_PASS` as **Secret**), then redeploy. `.env.example` has a Gmail example. Without them, notifications show in the app only.

The free Supabase plan sends only a few sign-up and confirmation emails per hour. For more, set a custom SMTP server in Supabase under **Authentication → Emails → SMTP Settings**.

## 3. Updating

1. Merge the pull request into `dev`. Vercel deploys it in about a minute.
2. If it adds a file to `supabase/migrations`, run that file once in the Supabase **SQL Editor**. Each pull request says so under "After merging".
3. Never edit a migration that was already run. Add a new numbered file instead.

## 4. Release

When a version is final, open a pull request from `dev` into `main` with the `release` label, so `main` always holds a finished, working version.
