-- Pre-launch security hardening (review of 2026-12-05).
-- 1. Author names on posts/comments/prices/exchanges come from the author's
--    profile, never from client input (stops impersonation such as posting
--    as an "official" account).
-- 2. Post like/comment counters can only be changed by the counter triggers,
--    not by the post owner.
-- 3. Suspended users can no longer edit posts, exchanges or prices, or add
--    prices (inserts of posts/comments/exchanges already required this).
-- 4. Per-user hourly quota for AI features that had none (chat, follow-up
--    suggestions, voice transcription, soil report extraction).
-- 5. Image buckets: 10 MB limit and image MIME types only.
-- 6. app_installs: only signed-in users may record an install (no anonymous
--    spam inserts).
-- Service-role writes (news bot, cron hooks) have no auth.uid() and are
-- unaffected; internal trigger cascades (pg_trigger_depth() > 1) are too.

-- 1 + 2 -------------------------------------------------------------------

CREATE OR REPLACE FUNCTION public.enforce_author_identity()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  p_name text;
  p_district text;
BEGIN
  IF auth.uid() IS NULL OR pg_trigger_depth() > 1 THEN
    RETURN NEW;
  END IF;

  IF TG_OP = 'UPDATE' THEN
    NEW.user_name := OLD.user_name;
    IF TG_TABLE_NAME = 'posts' THEN
      NEW.user_district := OLD.user_district;
      NEW.likes_count := OLD.likes_count;
      NEW.comments_count := OLD.comments_count;
    END IF;
    RETURN NEW;
  END IF;

  SELECT pr.name, pr.district INTO p_name, p_district
  FROM public.profiles pr
  WHERE pr.id = NEW.user_id;

  NEW.user_name := COALESCE(NULLIF(btrim(p_name), ''), 'কৃষক');
  IF TG_TABLE_NAME = 'posts' THEN
    NEW.user_district := p_district;
    NEW.likes_count := 0;
    NEW.comments_count := 0;
  END IF;
  RETURN NEW;
END;
$$;

REVOKE ALL ON FUNCTION public.enforce_author_identity() FROM PUBLIC, anon, authenticated;

DROP TRIGGER IF EXISTS trg_enforce_author_identity ON public.posts;
CREATE TRIGGER trg_enforce_author_identity
  BEFORE INSERT OR UPDATE ON public.posts
  FOR EACH ROW EXECUTE FUNCTION public.enforce_author_identity();

DROP TRIGGER IF EXISTS trg_enforce_author_identity ON public.post_comments;
CREATE TRIGGER trg_enforce_author_identity
  BEFORE INSERT OR UPDATE ON public.post_comments
  FOR EACH ROW EXECUTE FUNCTION public.enforce_author_identity();

DROP TRIGGER IF EXISTS trg_enforce_author_identity ON public.prices;
CREATE TRIGGER trg_enforce_author_identity
  BEFORE INSERT OR UPDATE ON public.prices
  FOR EACH ROW EXECUTE FUNCTION public.enforce_author_identity();

DROP TRIGGER IF EXISTS trg_enforce_author_identity ON public.exchanges;
CREATE TRIGGER trg_enforce_author_identity
  BEFORE INSERT OR UPDATE ON public.exchanges
  FOR EACH ROW EXECUTE FUNCTION public.enforce_author_identity();

-- 3 -----------------------------------------------------------------------

DROP POLICY IF EXISTS "Users update own posts" ON public.posts;
CREATE POLICY "Users update own posts"
  ON public.posts FOR UPDATE TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id AND public.is_active_user(auth.uid()));

DROP POLICY IF EXISTS "Users update own exchanges" ON public.exchanges;
CREATE POLICY "Users update own exchanges"
  ON public.exchanges FOR UPDATE TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id AND public.is_active_user(auth.uid()));

DROP POLICY IF EXISTS "Users can update own prices" ON public.prices;
CREATE POLICY "Users can update own prices"
  ON public.prices FOR UPDATE TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id AND public.is_active_user(auth.uid()));

DROP POLICY IF EXISTS "Users can insert own prices" ON public.prices;
CREATE POLICY "Users can insert own prices"
  ON public.prices FOR INSERT TO authenticated
  WITH CHECK (auth.uid() = user_id AND public.is_active_user(auth.uid()));

-- 4 -----------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS public.ai_usage_events (
  id bigserial PRIMARY KEY,
  user_id uuid NOT NULL,
  feature text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS ai_usage_events_user_feature_time_idx
  ON public.ai_usage_events (user_id, feature, created_at DESC);
ALTER TABLE public.ai_usage_events ENABLE ROW LEVEL SECURITY;
-- No policies: clients never read or write this table directly.
REVOKE ALL ON public.ai_usage_events FROM anon, authenticated;
GRANT ALL ON public.ai_usage_events TO service_role;

-- Returns true and records one use when the caller is under the hourly limit
-- for the feature; returns false (records nothing) when the limit is reached.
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

-- 5 -----------------------------------------------------------------------

UPDATE storage.buckets
SET file_size_limit = 10485760,
    allowed_mime_types = ARRAY['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'image/heic', 'image/heif']
WHERE id IN ('avatars', 'feed-images', 'exchange-images');

-- 6 -----------------------------------------------------------------------

DROP POLICY IF EXISTS "Anyone can record their own install" ON public.app_installs;
CREATE POLICY "Signed-in users record their own install"
  ON public.app_installs FOR INSERT TO authenticated
  WITH CHECK (auth.uid() = user_id);
REVOKE INSERT ON public.app_installs FROM anon;
