# Backlog

Unscheduled work, roughly in priority order within each group. Pull items into SPRINTS.md when a sprint is planned.

## Landing page

- Regenerate `public/og.png` in the tax-form design
- Vercel Web Analytics for visit counts
- Store `utm_source` / `utm_campaign` with each lead
- Privacy page and a removal-request address
- A/B test the headline (needs analytics first)
- Short screen recording of the checklist flow once a prototype exists

## Product MVP (after the go/no-go gate)

- Preparer accounts with Supabase Auth; first-run admin setup page with email and password when no admin exists
- Client records: name, email, phone, return type
- Checklist templates: 1040, Schedule C, S-corp (1120-S), 1099 contractor, monthly bookkeeping
- Editable checklists per client
- Per-client upload link with an unguessable token, no client login
- Mobile camera capture and file upload, size and type limits
- Files encrypted at rest in Supabase Storage, signed URLs for download
- Reminder schedules (email first, SMS later) that stop when every item is in
- Dashboard: complete, stuck, never opened, last activity
- Stripe subscriptions: Solo $49 (150 active checklists), Firm $149 (unlimited)
- Export to the firm's Google Drive
- Audit log of uploads and downloads (supports FTC Safeguards Rule work)
- Written information security plan for the product itself

## Later

- SMS reminders via Twilio
- Branded client pages (firm logo and color)
- Dropbox and OneDrive export
- Import client lists from Drake, Lacerte and ProSeries exports
- Docker Compose for running the whole app on a LAN test box
