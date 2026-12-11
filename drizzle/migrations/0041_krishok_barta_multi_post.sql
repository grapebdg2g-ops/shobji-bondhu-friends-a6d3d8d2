-- Krishok Barta: up to 3 news posts a day, 2 hours apart (08:00, 10:00, 12:00 Dhaka).
-- Preparation stores one draft per AI pick (slot 1..3); each publish call posts the next
-- ready slot whose time has come. Safe with several triggers: the draft row is locked.

ALTER TABLE public.krishok_barta_drafts ADD COLUMN IF NOT EXISTS slot smallint NOT NULL DEFAULT 1;

DO $$
DECLARE c text;
BEGIN
  FOR c IN
    SELECT con.conname FROM pg_constraint con
    WHERE con.conrelid = 'public.krishok_barta_drafts'::regclass AND con.contype = 'u'
      AND pg_get_constraintdef(con.oid) = 'UNIQUE (news_date)'
  LOOP
    EXECUTE format('ALTER TABLE public.krishok_barta_drafts DROP CONSTRAINT %I', c);
  END LOOP;
END $$;

ALTER TABLE public.krishok_barta_drafts
  ADD CONSTRAINT krishok_barta_drafts_date_slot_key UNIQUE (news_date, slot),
  ADD CONSTRAINT krishok_barta_drafts_slot_range CHECK (slot BETWEEN 1 AND 3);

CREATE OR REPLACE FUNCTION public.publish_krishok_barta_draft(p_date date) RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE d public.krishok_barta_drafts; bot uuid; published_id uuid; local_now timestamp := now() AT TIME ZONE 'Asia/Dhaka';
BEGIN
 IF local_now::date <> p_date THEN RETURN NULL; END IF;
 IF EXISTS(SELECT 1 FROM public.krishok_barta_job_state WHERE paused) OR EXISTS(SELECT 1 FROM public.ai_model_settings WHERE feature_key='krishok_barta' AND NOT is_active) THEN RETURN NULL; END IF;
 SELECT * INTO d FROM public.krishok_barta_drafts
  WHERE news_date=p_date AND status='ready' AND coalesce(image_url,'')<>''
    AND local_now::time >= time '08:00' + make_interval(hours => (slot-1)*2)
  ORDER BY slot LIMIT 1 FOR UPDATE SKIP LOCKED;
 IF NOT FOUND THEN RETURN NULL; END IF;
 SELECT value::uuid INTO bot FROM public.internal_secrets WHERE name='krishok_barta_user_id';
 IF bot IS NULL THEN RAISE EXCEPTION 'News author missing'; END IF;
 INSERT INTO public.posts(user_id,user_name,content,image_url,type) VALUES(bot,'কৃষক বার্তা',d.content,d.image_url,'general') RETURNING id INTO published_id;
 INSERT INTO public.krishok_barta_items(source_url,title,source_name,post_id) VALUES(d.source_url,d.title,d.source_name,published_id);
 UPDATE public.krishok_barta_drafts SET status='published',post_id=published_id,published_at=now() WHERE id=d.id;
 RETURN published_id;
END $$;
REVOKE ALL ON FUNCTION public.publish_krishok_barta_draft(date) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.publish_krishok_barta_draft(date) TO service_role;
