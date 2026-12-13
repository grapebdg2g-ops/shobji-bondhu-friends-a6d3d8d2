-- Let scheduled jobs reach the app wherever it is hosted (Lovable, Vercel, own
-- server). Until now the hook URL was hard-coded to the Lovable domain.
-- The base URL now comes from public.internal_secrets ('APP_BASE_URL'), with the
-- old Lovable URL as the default, so nothing changes until it is set:
--   SELECT public.set_app_base_url('https://your-app.vercel.app');

CREATE OR REPLACE FUNCTION public.cron_hook_base_url()
RETURNS text
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT COALESCE(
    NULLIF(rtrim((SELECT value FROM public.internal_secrets WHERE name = 'APP_BASE_URL'), '/'), ''),
    'https://project--8650a8d8-8f85-4dd3-b151-3b951324aae3.lovable.app'
  );
$$;

REVOKE ALL ON FUNCTION public.cron_hook_base_url() FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.cron_hook_base_url() TO service_role;

CREATE OR REPLACE FUNCTION public.set_app_base_url(_url text)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF _url IS NULL OR _url !~ '^https://[^/]+' THEN
    RAISE EXCEPTION 'APP_BASE_URL must start with https://';
  END IF;
  INSERT INTO public.internal_secrets (name, value)
  VALUES ('APP_BASE_URL', rtrim(_url, '/'))
  ON CONFLICT (name) DO UPDATE SET value = EXCLUDED.value, updated_at = now();
END;
$$;

REVOKE ALL ON FUNCTION public.set_app_base_url(text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.set_app_base_url(text) TO service_role;

CREATE OR REPLACE FUNCTION public.invoke_cron_hook(_path text)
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
    url := public.cron_hook_base_url() || '/api/public/hooks/' || _path,
    headers := jsonb_build_object('Content-Type', 'application/json', 'x-cron-secret', secret),
    body := '{}'::jsonb
  ) INTO request_id;

  RETURN request_id;
END;
$$;

REVOKE ALL ON FUNCTION public.invoke_cron_hook(text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.invoke_cron_hook(text) TO service_role;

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
    url := public.cron_hook_base_url() || '/api/public/hooks/' || _path,
    headers := jsonb_build_object('Content-Type', 'application/json', 'x-cron-secret', secret),
    body := '{}'::jsonb,
    timeout_milliseconds := _timeout_ms
  ) INTO request_id;

  RETURN request_id;
END;
$$;

REVOKE ALL ON FUNCTION public.invoke_cron_hook_with_timeout(text, integer) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.invoke_cron_hook_with_timeout(text, integer) TO service_role;
