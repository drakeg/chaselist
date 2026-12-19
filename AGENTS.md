# Instructions for coding agents

Read this before changing anything in this repo.

## What this is

A validation landing page for ChaseList (see README.md). Its only job is to explain the product to solo tax preparers and collect founding-list emails into Supabase. Don't add product features here until SPRINTS.md says the go/no-go gate passed.

## Standards

Follow the Mad Mallard Development Standards in https://github.com/drakeg/madmallard-repository-standards unless this file says otherwise. In short: build, deploy, test, fix and redeploy quickly; keep SPRINTS.md, BACKLOG.md and RELEASES.md current; open reviewable PRs and include the PR link in every progress update.

## Layout

- `src/App.jsx`: all page sections and their copy
- `src/components/CaptureForm.jsx`: the email form (honeypot, validation, success state)
- `src/lib/supabase.js`: inserts into `leads`, `page_views` and `removal_requests` with the publishable key
- `src/lib/track.js`: UTM capture and the headline A/B variant
- `src/Privacy.jsx`: the /privacy page (chosen in `main.jsx` by path; `vercel.json` rewrites /privacy)
- `supabase/migrations/`: schema changes, applied to the live project before the PR that needs them is merged
- `supabase/queries/`: saved SQL for reading results in the Supabase SQL editor
- `src/index.css`: design tokens at the top, then components

## Rules

- The Supabase key in the code is the publishable key and is safe in the browser. Never commit a secret or service-role key.
- `leads`, `page_views` and `removal_requests` RLS allow anonymous INSERT only. Don't loosen it; read signups from the dashboard or with a service key outside the repo.
- Keep the design system: white paper, `--red` form rules and box labels, `--ink` navy text, Courier Prime only for values typed into a form, square corners, no shadows, no card grids, no scroll-triggered animation. The one animation is the Received stamp, and it respects reduced motion.
- Copy is plain and specific, written for a tax preparer. No em dashes, no "not X but Y" lines, no stock AI words (seamless, robust, elevate, unlock). Keep facts and numbers as they are unless asked.
- Check every change at 1360px and 390px wide before opening a PR.

## Pace

Work in large batches. A PR can and should cover several sprint items at once. Build, check, open the PR, fix what review or testing finds, then start the next batch.

## Checks before a PR

```bash
npm run lint
npm run build
```
