-- Sprint 3: real product shell. Accounts (Supabase Auth), firms, clients,
-- checklists, registrations with attribution, admin role and admin RPCs.
-- Every table has RLS. Admin checks run server-side in public.is_admin().

-- ---------- tables ----------

create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  email text not null,
  is_admin boolean not null default false,
  disabled_at timestamptz,
  created_at timestamptz not null default now()
);

create table if not exists public.firms (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null unique references public.profiles (id) on delete cascade,
  name text not null default '' check (char_length(name) <= 120),
  owner_name text not null default '' check (char_length(owner_name) <= 120),
  reply_to text check (reply_to is null or (char_length(reply_to) <= 254 and reply_to ~* '^[^@\s]+@[^@\s]+\.[^@\s]+$')),
  reminders_enabled boolean not null default true,
  reminder_every_days int not null default 7 check (reminder_every_days between 2 and 30),
  plan text check (plan in ('Solo', 'Firm')),
  disabled_at timestamptz,
  created_at timestamptz not null default now()
);

create table if not exists public.clients (
  id uuid primary key default gen_random_uuid(),
  firm_id uuid not null references public.firms (id) on delete cascade,
  name text not null check (char_length(name) between 1 and 120),
  email text check (email is null or (char_length(email) <= 254 and email ~* '^[^@\s]+@[^@\s]+\.[^@\s]+$')),
  return_type text not null default '' check (char_length(return_type) <= 60),
  last_reminded_at timestamptz,
  reminder_count int not null default 0,
  created_at timestamptz not null default now()
);
create index if not exists clients_firm_idx on public.clients (firm_id);

create table if not exists public.checklist_items (
  id uuid primary key default gen_random_uuid(),
  firm_id uuid not null references public.firms (id) on delete cascade,
  client_id uuid not null references public.clients (id) on delete cascade,
  label text not null check (char_length(label) between 1 and 120),
  position int not null default 0,
  received_at timestamptz,
  created_at timestamptz not null default now()
);
create index if not exists checklist_items_client_idx on public.checklist_items (client_id);

-- One row per account, written by the signup trigger. Attribution only.
create table if not exists public.registrations (
  id bigint generated always as identity primary key,
  user_id uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default now(),
  source text check (source ~ '^[a-z0-9._-]{1,40}$'),
  medium text check (medium ~ '^[a-z0-9._-]{1,40}$'),
  campaign text check (campaign ~ '^[a-z0-9._-]{1,80}$'),
  variant text check (variant in ('a', 'b')),
  plan text check (plan in ('Solo', 'Firm'))
);

create table if not exists public.reminder_log (
  id bigint generated always as identity primary key,
  firm_id uuid references public.firms (id) on delete cascade,
  client_id uuid references public.clients (id) on delete cascade,
  sent_at timestamptz not null default now(),
  items int not null,
  status text not null,
  error text
);

-- ---------- helpers (security definer, fixed search_path) ----------

create or replace function public.is_admin() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.profiles p
                 where p.id = auth.uid() and p.is_admin and p.disabled_at is null)
$$;

-- The caller's firm, or null if the account or firm is disabled.
create or replace function public.my_firm_id() returns uuid
language sql stable security definer set search_path = '' as $$
  select f.id from public.firms f join public.profiles p on p.id = f.owner_id
  where f.owner_id = auth.uid() and f.disabled_at is null and p.disabled_at is null
$$;

-- Keep a value only if it matches the pattern; signup must never fail on bad metadata.
create or replace function public.clean_tag(v text, pattern text) returns text
language sql immutable set search_path = '' as $$
  select case when v ~ pattern then v end
$$;

-- ---------- signup trigger: profile + firm + registration ----------

create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  m jsonb := coalesce(new.raw_user_meta_data, '{}'::jsonb);
  p text := case when m->>'plan' in ('Solo', 'Firm') then m->>'plan' end;
begin
  -- First-run setup: the /setup page signs up with setup_admin=true. It only counts while no admin exists.
  insert into public.profiles (id, email, is_admin)
  values (new.id, lower(new.email),
          coalesce(m->>'setup_admin', '') = 'true' and not exists (select 1 from public.profiles where is_admin));
  insert into public.firms (owner_id, name, owner_name, plan)
  values (new.id, left(coalesce(m->>'firm_name', ''), 120), left(coalesce(m->>'owner_name', ''), 120), p);
  insert into public.registrations (user_id, source, medium, campaign, variant, plan)
  values (new.id,
          public.clean_tag(m->>'utm_source', '^[a-z0-9._-]{1,40}$'),
          public.clean_tag(m->>'utm_medium', '^[a-z0-9._-]{1,40}$'),
          public.clean_tag(m->>'utm_campaign', '^[a-z0-9._-]{1,80}$'),
          public.clean_tag(m->>'variant', '^(a|b)$'),
          p);
  return new;
end $$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

-- Keep profiles.email in step when a user changes their address.
create or replace function public.handle_user_email_change() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  update public.profiles set email = lower(new.email) where id = new.id;
  return new;
end $$;

drop trigger if exists on_auth_user_email_changed on auth.users;
create trigger on_auth_user_email_changed after update of email on auth.users
  for each row when (old.email is distinct from new.email)
  execute function public.handle_user_email_change();

-- ---------- RLS ----------

alter table public.profiles enable row level security;
alter table public.firms enable row level security;
alter table public.clients enable row level security;
alter table public.checklist_items enable row level security;
alter table public.registrations enable row level security;
alter table public.reminder_log enable row level security;

revoke all on public.profiles, public.firms, public.clients, public.checklist_items,
  public.registrations, public.reminder_log from anon, authenticated;

-- profiles: read your own row (admins read all through admin_users()). No client writes.
create policy "read own profile" on public.profiles for select to authenticated
  using (id = auth.uid());
grant select on public.profiles to authenticated;

-- firms: owner reads and edits a few columns.
create policy "owner reads firm" on public.firms for select to authenticated
  using (owner_id = auth.uid());
create policy "owner updates firm" on public.firms for update to authenticated
  using (id = public.my_firm_id()) with check (id = public.my_firm_id());
grant select on public.firms to authenticated;
grant update (name, owner_name, reply_to, reminders_enabled, reminder_every_days) on public.firms to authenticated;

-- clients and checklist items: full CRUD inside your own, enabled firm.
create policy "firm manages clients" on public.clients for all to authenticated
  using (firm_id = public.my_firm_id()) with check (firm_id = public.my_firm_id());
grant select, delete on public.clients to authenticated;
grant insert (firm_id, name, email, return_type) on public.clients to authenticated;
grant update (name, email, return_type) on public.clients to authenticated;

create policy "firm manages checklist items" on public.checklist_items for all to authenticated
  using (firm_id = public.my_firm_id())
  with check (firm_id = public.my_firm_id()
              and exists (select 1 from public.clients c where c.id = client_id and c.firm_id = public.my_firm_id()));
grant select, delete on public.checklist_items to authenticated;
grant insert (firm_id, client_id, label, position, received_at) on public.checklist_items to authenticated;
grant update (label, position, received_at) on public.checklist_items to authenticated;

-- reminder_log: firm reads its own history.
create policy "firm reads reminder log" on public.reminder_log for select to authenticated
  using (firm_id = public.my_firm_id());
grant select on public.reminder_log to authenticated;

-- registrations: admin only (written by the trigger).
create policy "admin reads registrations" on public.registrations for select to authenticated
  using (public.is_admin());
grant select on public.registrations to authenticated;

-- Existing tables: admins can read; removal_requests handled through admin RPC.
create policy "admin reads leads" on public.leads for select to authenticated using (public.is_admin());
create policy "admin reads page views" on public.page_views for select to authenticated using (public.is_admin());
create policy "admin reads removal requests" on public.removal_requests for select to authenticated using (public.is_admin());
grant select on public.leads, public.page_views, public.removal_requests to authenticated;

-- Lets /setup show itself only until the first admin exists. Returns a boolean, nothing else.
create or replace function public.admin_exists() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.profiles where is_admin)
$$;
grant execute on function public.admin_exists() to anon, authenticated;

-- ---------- admin RPCs (each checks is_admin() server-side) ----------

create or replace function public.admin_users(q text default '')
returns table (user_id uuid, email text, is_admin boolean, disabled_at timestamptz, created_at timestamptz,
               last_sign_in_at timestamptz, confirmed boolean, firm_id uuid, firm_name text, owner_name text,
               plan text, clients bigint)
language plpgsql stable security definer set search_path = '' as $$
begin
  if not public.is_admin() then raise exception 'not allowed' using errcode = '42501'; end if;
  return query
    select p.id, p.email, p.is_admin, p.disabled_at, p.created_at, u.last_sign_in_at,
           u.email_confirmed_at is not null, f.id, f.name, f.owner_name, f.plan,
           (select count(*) from public.clients c where c.firm_id = f.id)
    from public.profiles p
    join auth.users u on u.id = p.id
    left join public.firms f on f.owner_id = p.id
    where coalesce(q, '') = ''
       or p.email ilike '%' || q || '%' or f.name ilike '%' || q || '%' or f.owner_name ilike '%' || q || '%'
    order by p.created_at desc
    limit 500;
end $$;

-- Disable or re-enable an account and its firm. Disabled users are also banned in Auth.
create or replace function public.admin_set_disabled(target uuid, disabled boolean) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not public.is_admin() then raise exception 'not allowed' using errcode = '42501'; end if;
  if target = auth.uid() then raise exception 'you cannot disable your own account'; end if;
  update public.profiles set disabled_at = case when disabled then now() end where id = target;
  update public.firms set disabled_at = case when disabled then now() end where owner_id = target;
  update auth.users set banned_until = case when disabled then 'infinity'::timestamptz end where id = target;
end $$;

-- Signup and traffic stats by channel and headline, for the last `days` days.
create or replace function public.admin_stats(days int default 30)
returns table (source text, variant text, views bigint, registrations bigint)
language plpgsql stable security definer set search_path = '' as $$
begin
  if not public.is_admin() then raise exception 'not allowed' using errcode = '42501'; end if;
  return query
    with v as (select coalesce(pv.source, '(direct)') s, coalesce(pv.variant, '-') va, count(*) n
               from public.page_views pv where pv.path = '/' and pv.created_at > now() - make_interval(days => days)
               group by 1, 2),
         r as (select coalesce(rg.source, '(direct)') s, coalesce(rg.variant, '-') va, count(*) n
               from public.registrations rg where rg.created_at > now() - make_interval(days => days)
               group by 1, 2)
    select coalesce(v.s, r.s), coalesce(v.va, r.va), coalesce(v.n, 0), coalesce(r.n, 0)
    from v full join r on v.s = r.s and v.va = r.va
    order by 3 desc, 4 desc;
end $$;

-- Mark a removal request handled. With delete_data, also remove that email's founding-list
-- rows and, if an account uses that email, delete the account (cascades to its firm data).
create or replace function public.admin_handle_removal(request_id bigint, delete_data boolean) returns void
language plpgsql security definer set search_path = '' as $$
declare e text;
begin
  if not public.is_admin() then raise exception 'not allowed' using errcode = '42501'; end if;
  select lower(email) into e from public.removal_requests where id = request_id;
  if e is null then raise exception 'request not found'; end if;
  if delete_data then
    delete from public.leads where lower(email) = e;
    delete from auth.users where lower(email) = e
      and id not in (select id from public.profiles where is_admin);
  end if;
  update public.removal_requests set handled_at = now() where id = request_id;
end $$;

revoke all on function public.admin_users(text), public.admin_set_disabled(uuid, boolean),
  public.admin_stats(int), public.admin_handle_removal(bigint, boolean),
  public.handle_new_user(), public.handle_user_email_change() from public, anon;
grant execute on function public.admin_users(text), public.admin_set_disabled(uuid, boolean),
  public.admin_stats(int), public.admin_handle_removal(bigint, boolean) to authenticated;
grant execute on function public.is_admin(), public.my_firm_id() to authenticated;
