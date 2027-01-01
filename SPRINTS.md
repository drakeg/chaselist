# Sprints

ChaseList is now being built as the real product. On Dec 20, 2026 we dropped the early-access approach: the founding-list form is gone, and visitors create an account instead. Sprint 2's traffic plan still runs, but it now measures registrations, not founding-list signups.

Sprints are one week and carry a lot of work. The loop is: build a large batch, deploy a preview, test, fix, build the next batch. A sprint can pull items from the next sprint or BACKLOG.md as soon as its own list is done. Each sprint ends with a production deploy and a short update: what shipped, signup numbers, PR links, blockers, next priority.

## Sprint 0: landing page (done, Dec 2026)

- Vite + React landing page with hero, pricing and final-CTA capture forms
- Supabase `leads` table with insert-only RLS and a honeypot field
- Deployed to Vercel at chaselist-eight.vercel.app

## Sprint 1: polish and instrument (Dec 18 to Dec 24)

Goal: a page we're not embarrassed to send people to, and numbers we can trust.

- [x] Visual refresh: tax-form design, copy rewritten without stock phrasing (PR for this sprint)
- [x] Project docs: SPRINTS, BACKLOG, AGENTS, CONTRIBUTING, RELEASES, README badges
- [x] Regenerate `public/og.png` in the new design
- [x] Add privacy-friendly page-view counting (Vercel Web Analytics) so conversion rate is measurable
- [x] Add `utm_source` capture to `leads.source` so each channel can be compared
- [x] Saved SQL for daily signups by source and tier
- [x] Privacy page at /privacy: what we store, what we don't, removal-request form
- [x] Pulled forward: utm_medium and utm_campaign on leads, headline A/B test (variant on leads and page views), anonymous page-view counts in Supabase, saved SQL for conversion by channel and variant

Done when: analytics shows visits, `page_views` fills in, a test signup appears in `leads` with its UTM source, and the new OG image renders in a link preview.

## Sprint 2: drive traffic and decide (Dec 26 to Jan 16)

Three weeks, because holiday traffic is slow. Goal: enough visits from real tax preparers to make a decision.

- [ ] Post in 3 places preparers gather (r/taxpros, a tax-pro Facebook group, a state society forum), following each one's rules on self-promotion
- [ ] Email or DM 20 solo preparers directly with a short note and the link
- [ ] Optional small paid test: $100 to $150 of search ads on "client document portal for tax preparers" and similar terms
- [ ] Book 5 short calls with signups; ask how they chase documents today and what they pay
- [ ] Weekly numbers in the sprint update: visits, registrations, conversion, Solo vs Firm picks (all in /admin/stats)

### Go/no-go gate (Jan 16)

Go if all of these hold:

- At least 300 visits from target channels
- Registration rate of 8% or better from those visits, or at least 40 registrations in total
- At least 10 registrations chose a plan (shows price acceptance)
- At least 3 of 5 calls describe chasing documents as a weekly problem they'd pay to remove

No-go: write a one-paragraph post-mortem in RELEASES.md, archive the repo, move on.
Unclear: one more traffic week with changed headline or price, then decide.

## Sprint 3: product shell (Dec 20 to Dec 27)

Goal: a real account a preparer can sign up for, with an admin view of who signed up and from where. One PR.

- [x] Front page keeps the tax-form design; early-access forms replaced by Create account and Sign in; UTM and headline variant recorded on registration (`registrations` table, written by the signup trigger)
- [x] Supabase Auth: email and password, email confirmation, password reset, sign out; routes /signup, /login, /reset, /app with route protection
- [x] First-run /setup page creates the first admin (no token)
- [x] Firm app: firm profile (firm name, owner, reply-to, reminder schedule), account settings (change email, change password), clients and per-client checklists from 1040, Schedule C, S-corp and monthly-books templates
- [x] Reminder emails: `send-reminders` Edge Function with Resend, run hourly by pg_cron; ships switched off until the Resend key is set
- [x] Admin at /admin: users and firms (list, search, disable), signup and traffic stats by channel and headline, removal requests (mark handled, delete data), founding list (view, CSV export)
- [x] RLS on every table; admin checked server-side
- [x] Privacy page updated for accounts
- [x] Applied migrations `accounts_firms_admin`, `reminder_schedule` and `tighten_function_grants` (Dec 21)
- [x] Replaced Supabase Auth with ChaseList's own authentication (Dec 30)
- [x] Moved reminder emails into the app, over SMTP; nothing depends on Supabase (Jan 1)
- [ ] Set `DATABASE_URL` in Vercel to a new Neon database; optional `SMTP_URL`, `MAIL_FROM`, `APP_URL`
- [ ] Create the admin account at /setup right after deploy
- [x] Deployed `send-reminders` and stored the Vault secret `chaselist_cron_secret` (tested: right secret runs, wrong secret gets 403)
- [ ] Email: add `SMTP_URL` and `MAIL_FROM` when email is ready; that also turns reminders on
- [x] After merge: extract the auth and admin pieces into a reusable starter for PitchKit, Lost Plates and the other apps

Done when: a new preparer can sign up, confirm, add a client with a checklist, and Greg sees the registration with its channel in /admin/stats.

## Sprint 4: client upload link and billing (next)

- Unique per-client link with no login; phone camera upload; files encrypted at rest in S3-compatible storage; items check off on upload
- Reminder emails carry the upload link
- Stripe subscriptions at $49 and $149; enforce 25 free checklists
- Invite the founding list (`leads`) by email

## Gate outcome

Go/no-go now decides whether to keep building past Sprint 4, not whether to start. Accounts, checklists and reminders shipped in Sprint 3; upload links and billing are Sprint 4.
