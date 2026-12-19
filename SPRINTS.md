# Sprints

ChaseList is in validation. The landing page is live, and the next job is to get qualified traffic to it and decide, on numbers, whether to build the product. Product sprints (3 onward) only start if Sprint 2 ends in a "go".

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
- [ ] Weekly numbers in the sprint update: visits, signups, conversion, Solo vs Firm picks

### Go/no-go gate (Jan 16)

Go if all of these hold:

- At least 300 visits from target channels
- Signup rate of 8% or better from those visits, or at least 40 signups in total
- At least 10 signups chose a tier (shows price acceptance)
- At least 3 of 5 calls describe chasing documents as a weekly problem they'd pay to remove

No-go: write a one-paragraph post-mortem in RELEASES.md, archive the repo, move on.
Unclear: one more traffic week with changed headline or price, then decide.

## Sprint 3 onward: MVP (only on "go")

Target: one paying firm using it before the April 15 deadline. Rough order, each about one week:

1. **Accounts and checklists.** Preparer sign-up (first-run admin setup page, no token), client records, checklist templates for 1040, Schedule C, S-corp.
2. **Client upload link.** Unique per-client link, no login, phone camera upload, files encrypted at rest in Supabase Storage.
3. **Reminders.** Scheduled email reminders that stop when the list completes; dashboard with complete, stuck and never opened.
4. **Billing and export.** Stripe subscriptions at $49 and $149, Google Drive export, invite the founding list.

Details for these live in BACKLOG.md until the gate passes.
