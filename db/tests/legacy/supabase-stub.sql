-- Minimal stand-in for the Supabase platform so migrations run on plain Postgres (tests only).
-- Includes Supabase's permissive default privileges, so a missing REVOKE fails the tests.
do $$ begin
  create role anon nologin; create role authenticated nologin; create role service_role nologin bypassrls;
exception when duplicate_object then null; end $$;
create schema auth;
create table auth.users (
  id uuid primary key default gen_random_uuid(), email text, raw_user_meta_data jsonb, encrypted_password text,
  email_confirmed_at timestamptz, last_sign_in_at timestamptz, banned_until timestamptz,
  created_at timestamptz not null default now()
);
create function auth.uid() returns uuid language sql stable as
  $$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
grant usage on schema auth, public to anon, authenticated, service_role;
alter default privileges in schema public grant all on tables to anon, authenticated, service_role;
alter default privileges in schema public grant execute on functions to anon, authenticated, service_role;
-- The founding list as the live project had it before the first migration in supabase/migrations.
create table public.leads (id uuid primary key default gen_random_uuid(), created_at timestamptz not null default now(), email text not null,
  source text constraint leads_source_check check (source in ('hero', 'pricing')), tier text);
alter table public.leads enable row level security;
