-- Krishok Barta staged publication: prepare today's draft at 07:00 Dhaka (01:00 UTC).
-- Publication stays on the existing 08:00 Dhaka job. Uses the shared cron secret via
-- invoke_cron_hook, so no credential is stored in this migration.
SELECT cron.unschedule('krishok-barta-prepare-daily')
WHERE EXISTS (SELECT 1 FROM cron.job WHERE jobname = 'krishok-barta-prepare-daily');

SELECT cron.schedule(
  'krishok-barta-prepare-daily',
  '0 1 * * *',
  $$ SELECT public.invoke_cron_hook('krishok-barta?stage=prepare'); $$
);
