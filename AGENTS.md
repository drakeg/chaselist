# Instructions for coding agents

Read this before changing anything in this repo.

## What this is

ChaseList, a document chaser for solo tax preparers and firms with up to 9 staff (see README.md). The early-access landing page is retired. The site is now the real product: a front page with sign-up, its own email and password accounts, a firm app (clients and checklists), scheduled reminder emails and an admin area. SPRINTS.md says what's next.

## Standards

Follow the Mad Mallard Development Standards in https://github.com/drakeg/madmallard-repository-standards unless this file says otherwise. In short: build, deploy, test, fix and redeploy quickly; keep SPRINTS.md, BACKLOG.md and RELEASES.md current; open reviewable PRs and include the PR link in every progress update.

## Layout

- `src/main.jsx`: routes by path (`/`, `/privacy`, `/signup`, `/login`, `/reset`, `/confirm`, `/setup`, `/app/*`, `/admin/*`); `vercel.json` rewrites every non-file path to `index.html`
- `src/lib/router.jsx`: tiny history router (`navigate`, `usePath`, `Link`). No router dependency.
- `src/lib/auth.jsx`: `AuthProvider` / `useAuth` (user, profile with `is_admin`, whether email works)
- `src/lib/client.js`: calls to the app's own API (`auth`, `api.from()`, `api.rpc()`), `page_views` and `removal_requests` inserts, `signupMeta()` for attribution
- `src/lib/track.js`: UTM capture and the headline A/B variant
- `src/App.jsx`: the front page and its copy; `src/Privacy.jsx`: /privacy and the removal-request form
- `src/auth/AuthPages.jsx`: sign up, sign in, password reset, first-run `/setup`, `RequireAuth`, shared `Field`
- `src/app/FirmApp.jsx`: app shell, clients list, client checklist, firm profile, account settings, checklist templates
- `src/admin/Admin.jsx`: users and firms, stats, removal requests, founding list with CSV export
- `server/`, `api/`: accounts, sessions, rate limits and data access, copied from [madmallard-auth-starter](https://github.com/drakeg/madmallard-auth-starter). Fix shared code there too.
- `server.config.js`: the tables and functions a browser may reach
- `db/migrations/`: schema, RLS and functions, applied once each on the first request after a deploy, so merging applies them. Never edit one that has shipped.
- `db/convert-supabase.sql`, `db/tests/legacy/`: the one-time move off Supabase Auth, and the old schema it's tested against
- `supabase/migrations/`: only the reminder schedule, which is already applied
- `supabase/functions/send-reminders/`: the reminder Edge Function (Resend). `supabase/config.toml` turns off JWT checks for it; it checks `x-cron-secret` instead.
- `supabase/queries/`: saved SQL for the dashboard
- `src/index.css`: design tokens at the top, then components

## Data and security rules

- Authentication stays in this repo's own code and tables. Never add a vendor's auth service.
- Every table has RLS. Firms see only their own rows through `public.my_firm_id()`. Never add a policy without a `to app_user` / `to app_anon` role and a firm or admin check.
- Admin is checked server-side: `public.is_admin()` in every admin RPC (`admin_users`, `admin_set_disabled`, `admin_stats`, `admin_handle_removal`) and admin read policy. Hiding a page in React is not a security control.
- Writes use column-level grants. If you add a column users may edit, grant UPDATE on that column only.
- Sign-up goes through `/api/auth/signup`; the `on_auth_user_created` trigger on `app_auth.users` creates the profile, the firm and a `registrations` row with UTM and headline variant. Don't write those rows from the browser.
- First admin: `/setup` only works while no admin exists; the server checks under a lock. No setup token, by design.
- Never commit a secret, and never prefix one with `VITE_`. Reminder function secrets live in the Supabase dashboard.
- `leads` is the old founding list. Keep it read-only (admin view and CSV export). Anonymous INSERT on `page_views` and `removal_requests` stays as it is.
- Reminders are off unless the function secrets `RESEND_API_KEY` and `REMINDERS_ENABLED=true` are set.

## Design and copy

- Keep the design system: white paper, `--red` form rules and box labels, `--ink` navy text, Courier Prime only for values typed into a form, square corners, no shadows, no card grids, no scroll-triggered animation. The one animation is the Received stamp, and it respects reduced motion.
- Copy is plain and specific, written for a tax preparer. No em dashes, no "not X but Y" lines, no stock AI words (seamless, robust, elevate, unlock). Keep facts and numbers as they are unless asked.
- Check every change at 1360px and 390px wide before opening a PR, including /app and /admin pages.

## Pace

Work in large batches. A PR can and should cover several sprint items at once. Build, check, open the PR, fix what review or testing finds, then start the next batch.

## Checks before a PR

```bash
npm run lint
npm run build
TEST_DATABASE_URL=postgres://... npm test   # wipes that database
```
