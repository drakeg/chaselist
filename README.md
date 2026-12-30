# ChaseList

[![Website](https://img.shields.io/website?url=https%3A%2F%2Fchaselist-eight.vercel.app&label=site)](https://chaselist-eight.vercel.app)
[![Last commit](https://img.shields.io/github/last-commit/drakeg/chaselist)](https://github.com/drakeg/chaselist/commits/main)
[![Open issues](https://img.shields.io/github/issues/drakeg/chaselist)](https://github.com/drakeg/chaselist/issues)
[![License](https://img.shields.io/github/license/drakeg/chaselist)](LICENSE)
[![Top language](https://img.shields.io/github/languages/top/drakeg/chaselist)](https://github.com/drakeg/chaselist)

ChaseList is a flat-price document chaser for solo tax preparers and firms with up to 9 staff. Each client gets one checklist link, and ChaseList sends reminders until every document is in.

Live at https://chaselist-eight.vercel.app.

## Stack

- Vite + React, deployed on Vercel from `main`
- Self-hosted fonts: Public Sans, Courier Prime
- Accounts, sessions and data access: this repo's own server (`server/`), on any PostgreSQL 15+. No auth vendor.
- Row-level security keeps each firm to its own rows
- Reminder emails still run as a Supabase Edge Function; see BACKLOG.md

## Run it

```bash
npm install
cp .env.example .env.local   # set DATABASE_URL
npm run dev      # site and API on http://localhost:5173
npm run lint
npm run build    # production build in dist/
npm start        # serve dist/ and the API on port 3000, on any machine
TEST_DATABASE_URL=postgres://... npm test   # wipes that database
```

The database tables are created on the first request. Open `/setup` right away to create the admin account.

## Deploying

Set `DATABASE_URL` in Vercel (Production), then deploy. The database user must own the tables and be able to create roles. Use a connection pooler address if your provider has one. `SMTP_URL`, `MAIL_FROM` and `APP_URL` are optional: with them, new accounts confirm their email and people can reset their own password. Without them, `npm run reset-link -- <email> <site address>` prints a reset link.

### Moving the original Supabase database

Take a backup, then point `DATABASE_URL` at the same database and deploy. The first request moves accounts, passwords, policies and functions to the app's own authentication in one transaction. If it can't, nothing changes and the server log says why. People sign in once more with the same password. The old version of the site stops working at that point, so going back means restoring the backup. Preview deployments refuse to convert.

## Reading the founding list

`/admin/founding`, with CSV export.

## Project docs

- [SPRINTS.md](SPRINTS.md): sprint plan and the go/no-go gate
- [BACKLOG.md](BACKLOG.md): everything not yet scheduled
- [AGENTS.md](AGENTS.md): instructions for coding agents
- [CONTRIBUTING.md](CONTRIBUTING.md): branches, PRs, checks
- [RELEASES.md](RELEASES.md): what shipped and when
