# ChaseList — landing page

Validation landing page for ChaseList, a flat-price document chaser for solo tax preparers and small firms. Collects founding-list emails.

- Stack: Vite + React, self-hosted Inter and Source Serif 4 fonts
- Signups: Supabase project `chaselist`, table `public.leads` (email, created_at, source, tier). Row-level security lets anyone insert and nobody read, update or delete from the site.
- Env (optional; defaults are built in): `VITE_SUPABASE_URL`, `VITE_SUPABASE_PUBLISHABLE_KEY`

```bash
npm install
npm run dev     # local
npm run build   # production build in dist/
```

See signups: Supabase dashboard, Table Editor, `leads`.
