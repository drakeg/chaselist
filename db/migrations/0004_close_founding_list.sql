-- The early-access form is gone. Visitors can no longer add to the founding list, and
-- signed-in users get read access only, which the policy limits to admins.
revoke all on public.leads from app_anon, app_user;
grant select on public.leads to app_user;
