-- Hourly call to the send-reminders Edge Function. The function itself is a no-op
-- until RESEND_API_KEY and REMINDERS_ENABLED=true are set as function secrets,
-- so this schedule is safe to apply before email is configured.
--
-- Before applying, store the shared secret in Vault (same value as the CRON_SECRET function secret):
--   select vault.create_secret('<random string>', 'chaselist_cron_secret');
create extension if not exists pg_cron;
create extension if not exists pg_net;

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
