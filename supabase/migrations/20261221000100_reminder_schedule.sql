-- Hourly call to the send-reminders Edge Function. The function itself is a no-op
-- until RESEND_API_KEY and REMINDERS_ENABLED=true are set as function secrets,
-- so this schedule is safe to apply before email is configured.
--
-- Before applying, store a random shared secret in Vault:
--   select vault.create_secret('<random string>', 'chaselist_cron_secret');
-- The Edge Function checks the header against Vault through check_cron_secret(),
-- so the secret only lives in one place.
create extension if not exists pg_cron;
create extension if not exists pg_net;

create or replace function public.check_cron_secret(s text) returns boolean
language sql stable security definer set search_path = '' as $$
  select s is not null and s = (select decrypted_secret from vault.decrypted_secrets where name = 'chaselist_cron_secret')
$$;
revoke all on function public.check_cron_secret(text) from public, anon, authenticated;
grant execute on function public.check_cron_secret(text) to service_role;

select cron.unschedule('chaselist-send-reminders')
where exists (select 1 from cron.job where jobname = 'chaselist-send-reminders');

select cron.schedule(
  'chaselist-send-reminders',
  '17 * * * *',
  $$
  select net.http_post(
    url := 'https://ztzyrsmkdqqxrdmguzco.supabase.co/functions/v1/send-reminders',
    headers := jsonb_build_object(
      'Content-Type', 'application/json',
      'x-cron-secret', (select decrypted_secret from vault.decrypted_secrets where name = 'chaselist_cron_secret')
    ),
    body := '{}'::jsonb
  );
  $$
);
