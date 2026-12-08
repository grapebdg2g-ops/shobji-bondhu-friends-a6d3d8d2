-- Krishok Barta stopped after the 07:00 preparation job was added.
-- Cause: invoke_cron_hook uses pg_net's default request timeout (a few seconds),
-- but preparation (RSS + AI + publisher preview) takes ~8 s. pg_net drops the
-- connection, the hosted callback is cancelled before it releases its lease, and
-- the next call (the 08:00 publish fallback) sees an expired lease and pauses the
-- whole job, so every later day is skipped until an admin resumes it.

-- 1. A cron hook caller with an explicit timeout (same secret header, same URL).
CREATE OR REPLACE FUNCTION public.invoke_cron_hook_with_timeout(_path text, _timeout_ms integer)
RETURNS bigint
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, extensions
AS $$
DECLARE
  secret text;
  request_id bigint;
BEGIN
  SELECT value INTO secret FROM public.internal_secrets WHERE name = 'CRON_SECRET';
  IF secret IS NULL OR secret = '' THEN
    RAISE EXCEPTION 'CRON_SECRET is not configured';
  END IF;

  SELECT net.http_post(
    url := 'https://project--8650a8d8-8f85-4dd3-b151-3b951324aae3.lovable.app/api/public/hooks/' || _path,
    headers := jsonb_build_object('Content-Type', 'application/json', 'x-cron-secret', secret),
    body := '{}'::jsonb,
    timeout_milliseconds := _timeout_ms
  ) INTO request_id;

  RETURN request_id;
END;
$$;

REVOKE ALL ON FUNCTION public.invoke_cron_hook_with_timeout(text, integer) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.invoke_cron_hook_with_timeout(text, integer) TO service_role;

-- 2. 07:00 Dhaka preparation waits up to 2 minutes for the callback.
SELECT cron.unschedule('krishok-barta-prepare-daily')
WHERE EXISTS (SELECT 1 FROM cron.job WHERE jobname = 'krishok-barta-prepare-daily');

SELECT cron.schedule(
  'krishok-barta-prepare-daily',
  '0 1 * * *',
  $$ SELECT public.invoke_cron_hook_with_timeout('krishok-barta?stage=prepare', 120000); $$
);

-- 3. An interrupted run no longer stops every later day. It cannot have posted
--    (publication is a separate, locked step), so release the lease, keep the
--    reason visible, and skip only that day (attempt_date stays set).
CREATE OR REPLACE FUNCTION public.acquire_krishok_barta_preparation(p_date date,p_token uuid) RETURNS boolean LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE s public.krishok_barta_job_state;
BEGIN
 SELECT * INTO s FROM public.krishok_barta_job_state WHERE id=true FOR UPDATE;
 IF s.paused OR EXISTS(SELECT 1 FROM public.krishok_barta_drafts WHERE news_date=p_date) THEN RETURN false; END IF;
 IF s.lease_token IS NOT NULL THEN
   IF s.lease_until>=now() THEN RETURN false; END IF;
   UPDATE public.krishok_barta_job_state SET lease_token=NULL,lease_until=NULL,last_error='আগের সংবাদ প্রস্তুতি মাঝপথে থেমে গিয়েছিল',updated_at=now() WHERE id=true;
   s.lease_token := NULL;
 END IF;
 IF s.attempt_date=p_date THEN RETURN false; END IF;
 UPDATE public.krishok_barta_job_state SET lease_token=p_token,lease_until=now()+interval '30 minutes',attempt_date=p_date,last_error=NULL,updated_at=now() WHERE id=true;
 RETURN true;
END $$;
REVOKE ALL ON FUNCTION public.acquire_krishok_barta_preparation(date,uuid) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.acquire_krishok_barta_preparation(date,uuid) TO service_role;

-- 4. Recover from the pause this caused (only that specific pause, or a stale lease).
UPDATE public.krishok_barta_job_state
SET paused=false, pause_reason=NULL, lease_token=NULL, lease_until=NULL,
    last_error='স্বয়ংক্রিয়ভাবে আবার চালু: আগের প্রস্তুতি টাইমআউটে থেমে গিয়েছিল', updated_at=now()
WHERE id=true
  AND ((paused AND pause_reason='আগের সংবাদ প্রস্তুতির ফল অনিশ্চিত; যাচাই করে পুনরায় চালু করুন')
       OR (lease_token IS NOT NULL AND lease_until < now()));
