-- Voice AI: Bangla read-aloud (tts) and live camera diagnosis (live_diagnosis).
-- Adds both features to the per-user hourly AI quota from 0027 and seeds
-- their admin-editable model rows. Limits for the earlier features are
-- unchanged. A tts use is one spoken chunk (about two sentences); a
-- live_diagnosis use is one live camera session (capped at 5 minutes by the
-- app and by the session token).

CREATE OR REPLACE FUNCTION public.consume_ai_quota(_feature text)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  uid uuid := auth.uid();
  max_per_hour integer;
  used integer;
BEGIN
  IF uid IS NULL THEN
    RETURN false;
  END IF;

  max_per_hour := CASE _feature
    WHEN 'chat' THEN 40
    WHEN 'follow_ups' THEN 60
    WHEN 'transcribe' THEN 30
    WHEN 'soil_extract' THEN 10
    WHEN 'tts' THEN 120
    WHEN 'live_diagnosis' THEN 6
    ELSE NULL
  END;
  IF max_per_hour IS NULL THEN
    RAISE EXCEPTION 'Unknown AI feature';
  END IF;

  -- Serialise concurrent calls for the same user+feature.
  PERFORM pg_advisory_xact_lock(hashtext(uid::text || ':' || _feature));

  SELECT count(*) INTO used
  FROM public.ai_usage_events
  WHERE user_id = uid AND feature = _feature
    AND created_at > now() - interval '1 hour';

  IF used >= max_per_hour THEN
    RETURN false;
  END IF;

  INSERT INTO public.ai_usage_events (user_id, feature) VALUES (uid, _feature);
  DELETE FROM public.ai_usage_events
  WHERE user_id = uid AND created_at < now() - interval '1 day';
  RETURN true;
END;
$$;

REVOKE ALL ON FUNCTION public.consume_ai_quota(text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.consume_ai_quota(text) TO authenticated, service_role;

INSERT INTO public.ai_model_settings (feature_key, provider, model, api_key_secret) VALUES
  ('tts', 'gemini', 'gemini-3.8-flash-lite-tts', 'GEMINI_API_KEY'),
  ('live_diagnosis', 'gemini', 'gemini-3.8-live', 'GEMINI_API_KEY')
ON CONFLICT (feature_key) DO NOTHING;
