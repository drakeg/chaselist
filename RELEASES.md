# Releases

Production is whatever is on `main`, deployed by Vercel to https://chaselist-eight.vercel.app.

## Unreleased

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
