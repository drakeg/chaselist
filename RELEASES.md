# Releases

Production is whatever is on `main`, deployed by Vercel to https://chaselist-eight.vercel.app.

## Unreleased

- **Nothing runs on Supabase any more.** Reminder emails are sent by the app over SMTP, and turn on once email is set up. Start with an empty PostgreSQL database; the converter for the old one is gone.
- Password reset, sign-up and resend forms take the same time and give the same answer whether or not an address has an account
- **Accounts no longer use Supabase Auth.** Sign-up, sign-in, sessions, email links and password resets are built into ChaseList and run on any PostgreSQL 15+. Needs `DATABASE_URL` on the server; see "Deploying" in README.md.
- Changing your email now asks for your password, and changing your password signs out other devices
- The closed founding list no longer accepts new rows from the site
- Accounts replace the early-access list: Create account and Sign in on the front page; email and password sign-up with email confirmation, password reset and sign out (Supabase Auth); UTM and headline variant recorded per registration
- Firm app at /app: clients, per-client checklists from templates, firm profile, account settings
- Reminder emails (Edge Function `send-reminders`, Resend, hourly), switched off until the Resend key is set
- Admin at /admin: users and firms with disable, signup and traffic stats, removal requests with delete, founding-list view and CSV export
- First-run /setup page for the first admin
- Privacy page at /privacy with a removal-request form, linked from every signup form and the footer
- Headline A/B test: half of visitors see "Get every client document in without writing another reminder."; the variant is stored on each lead and page view
- Leads now also store utm_medium and utm_campaign
- Anonymous page-view counts (one row per browser session, no IP or user agent) in Supabase `page_views`
- Saved SQL: conversion by channel and headline, open removal requests

- Redesigned the landing page as a tax form: white paper, red form rules, navy ink, Public Sans with Courier Prime for filled-in values, and an animated Received stamp in the hero checklist
- Rewrote page copy in plainer language and removed em dashes and stock phrasing
- Replaced the illustrated hero with a working example checklist and the benefit cards with a ruled list
- Removed scroll fade-in animations and unused assets (hero.png, vite.svg, HeroArt)
- Added README badges, SPRINTS.md, BACKLOG.md, AGENTS.md, CONTRIBUTING.md and RELEASES.md
- New link-preview image (og.png) in the tax-form design, built from scripts/og.html
- Vercel Web Analytics page views
- Signups record their utm_source in leads.source as "position:channel" (for example hero:reddit), with saved SQL for daily signups by channel and tier

## 0.1.0 (December 2026)

- First landing page: hero, problem, how it works, benefits, pricing, FAQ and final call to action
- Email capture into Supabase `leads` with source and tier, insert-only RLS and a honeypot
- Deployed to Vercel
