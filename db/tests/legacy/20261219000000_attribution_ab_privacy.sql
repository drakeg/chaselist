-- Sprint 1 finish: UTM medium/campaign and headline variant on leads,
-- anonymous page-view counts, and removal requests. All additive.

alter table public.leads
  add column if not exists medium text check (medium ~ '^[a-z0-9._-]{1,40}$'),
  add column if not exists campaign text check (campaign ~ '^[a-z0-9._-]{1,80}$'),
  add column if not exists variant text check (variant in ('a', 'b'));

-- One row per browser session per page. No IP, no user agent, no identifiers.
create table if not exists public.page_views (
  id bigint generated always as identity primary key,
  created_at timestamptz not null default now(),
  path text not null check (path in ('/', '/privacy')),
  source text check (source ~ '^[a-z0-9._-]{1,40}$'),
  medium text check (medium ~ '^[a-z0-9._-]{1,40}$'),
  campaign text check (campaign ~ '^[a-z0-9._-]{1,80}$'),
  variant text check (variant in ('a', 'b'))
);
alter table public.page_views enable row level security;
create policy "anon can insert page views" on public.page_views
  for insert to anon with check (true);

create table if not exists public.removal_requests (
  id bigint generated always as identity primary key,
  created_at timestamptz not null default now(),
  email text not null check (char_length(email) <= 254 and email ~* '^[^@\s]+@[^@\s]+\.[^@\s]+$'),
  handled_at timestamptz
);
alter table public.removal_requests enable row level security;
create policy "anon can insert removal requests" on public.removal_requests
  for insert to anon with check (handled_at is null);

-- anon gets column-level INSERT only, matching leads. Nothing else.
grant insert (medium, campaign, variant) on public.leads to anon;
revoke all on public.page_views, public.removal_requests from anon, authenticated;
grant insert (path, source, medium, campaign, variant) on public.page_views to anon;
grant insert (email) on public.removal_requests to anon;
