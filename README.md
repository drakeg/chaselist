# ChaseList

[![Website](https://img.shields.io/website?url=https%3A%2F%2Fchaselist-eight.vercel.app&label=site)](https://chaselist-eight.vercel.app)
[![Last commit](https://img.shields.io/github/last-commit/drakeg/chaselist)](https://github.com/drakeg/chaselist/commits/main)
[![Open issues](https://img.shields.io/github/issues/drakeg/chaselist)](https://github.com/drakeg/chaselist/issues)
[![License](https://img.shields.io/github/license/drakeg/chaselist)](LICENSE)
[![Top language](https://img.shields.io/github/languages/top/drakeg/chaselist)](https://github.com/drakeg/chaselist)

ChaseList is a flat-price document chaser for solo tax preparers and firms with up to 9 staff. Each client gets one checklist link, and ChaseList sends reminders until every document is in.

This repo is the validation landing page. It collects founding-list emails so we can decide whether to build the product. Live at https://chaselist-eight.vercel.app.

## Stack

- Vite + React, deployed on Vercel from `main`
- Self-hosted fonts: Public Sans, Courier Prime
- Signups: Supabase project `chaselist`, table `public.leads` (`email`, `created_at`, `source`, `tier`). Row-level security allows anonymous insert only; nobody can read, update or delete rows from the site.

## Run it

```bash
npm install
npm run dev      # http://localhost:5173
npm run lint
npm run build    # production build in dist/
npm run preview  # serve dist/ on the LAN with --host
```

Optional env vars (defaults are built in): `VITE_SUPABASE_URL`, `VITE_SUPABASE_PUBLISHABLE_KEY`.

## Reading the signups

Supabase dashboard, Table Editor, `leads`. `source` says which form was used (`hero`, `pricing`, `final-cta`), and `tier` is set when someone picked Solo or Firm.

```sql
select source, tier, count(*) from leads group by 1, 2 order by 3 desc;
```

## Project docs

- [SPRINTS.md](SPRINTS.md): sprint plan and the go/no-go gate
- [BACKLOG.md](BACKLOG.md): everything not yet scheduled
- [AGENTS.md](AGENTS.md): instructions for coding agents
- [CONTRIBUTING.md](CONTRIBUTING.md): branches, PRs, checks
- [RELEASES.md](RELEASES.md): what shipped and when
