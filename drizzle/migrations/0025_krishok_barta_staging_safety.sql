CREATE TABLE public.krishok_barta_job_state (
 id boolean PRIMARY KEY DEFAULT true CHECK(id),
 paused boolean NOT NULL DEFAULT false,
 pause_reason text,
 lease_token uuid,
 lease_until timestamptz,
 attempt_date date,
 last_error text,
 updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.krishok_barta_job_state TO authenticated;
GRANT ALL ON public.krishok_barta_job_state TO service_role;
ALTER TABLE public.krishok_barta_job_state ENABLE ROW LEVEL SECURITY;
CREATE POLICY admin_news_job_state ON public.krishok_barta_job_state FOR SELECT TO authenticated USING(public.has_role(auth.uid(),'admin'));
INSERT INTO public.krishok_barta_job_state(id) VALUES(true);

CREATE FUNCTION public.acquire_krishok_barta_preparation(p_date date,p_token uuid) RETURNS boolean LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE s public.krishok_barta_job_state;
BEGIN
 SELECT * INTO s FROM public.krishok_barta_job_state WHERE id=true FOR UPDATE;
 IF s.paused OR EXISTS(SELECT 1 FROM public.krishok_barta_drafts WHERE news_date=p_date) THEN RETURN false; END IF;
 IF s.lease_token IS NOT NULL THEN
   IF s.lease_until<now() THEN
     UPDATE public.krishok_barta_job_state SET paused=true,pause_reason='আগের সংবাদ প্রস্তুতির ফল অনিশ্চিত; যাচাই করে পুনরায় চালু করুন',updated_at=now() WHERE id=true;
   END IF;
   RETURN false;
 END IF;
 IF s.attempt_date=p_date THEN RETURN false; END IF;
 UPDATE public.krishok_barta_job_state SET lease_token=p_token,lease_until=now()+interval '30 minutes',attempt_date=p_date,last_error=NULL,updated_at=now() WHERE id=true;
 RETURN true;
END $$;
REVOKE ALL ON FUNCTION public.acquire_krishok_barta_preparation(date,uuid) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.acquire_krishok_barta_preparation(date,uuid) TO service_role;

CREATE FUNCTION public.finish_krishok_barta_preparation(p_token uuid,p_error text DEFAULT NULL,p_pause boolean DEFAULT false) RETURNS void LANGUAGE sql SECURITY DEFINER SET search_path=public AS $$
 UPDATE public.krishok_barta_job_state SET lease_token=NULL,lease_until=NULL,last_error=p_error,paused=p_pause,pause_reason=CASE WHEN p_pause THEN p_error ELSE NULL END,updated_at=now() WHERE id=true AND lease_token=p_token;
$$;
REVOKE ALL ON FUNCTION public.finish_krishok_barta_preparation(uuid,text,boolean) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.finish_krishok_barta_preparation(uuid,text,boolean) TO service_role;

CREATE FUNCTION public.resume_krishok_barta_preparation() RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
BEGIN
 IF NOT public.has_role(auth.uid(),'admin') THEN RAISE EXCEPTION 'Not allowed'; END IF;
 UPDATE public.krishok_barta_job_state SET paused=false,pause_reason=NULL,lease_token=NULL,lease_until=NULL,attempt_date=NULL,last_error=NULL,updated_at=now() WHERE id=true;
END $$;
REVOKE ALL ON FUNCTION public.resume_krishok_barta_preparation() FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.resume_krishok_barta_preparation() TO authenticated;

CREATE FUNCTION public.publish_krishok_barta_draft(p_date date) RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE d public.krishok_barta_drafts; bot uuid; published_id uuid;
BEGIN
 IF (now() AT TIME ZONE 'Asia/Dhaka')::date <> p_date OR (now() AT TIME ZONE 'Asia/Dhaka')::time < time '08:00' THEN RETURN NULL; END IF;
 IF EXISTS(SELECT 1 FROM public.krishok_barta_job_state WHERE paused) OR EXISTS(SELECT 1 FROM public.ai_model_settings WHERE feature_key='krishok_barta' AND NOT is_active) THEN RETURN NULL; END IF;
 SELECT * INTO d FROM public.krishok_barta_drafts WHERE news_date=p_date FOR UPDATE;
 IF NOT FOUND OR d.status='published' OR coalesce(d.image_url,'')='' THEN RETURN NULL; END IF;
 SELECT value::uuid INTO bot FROM public.internal_secrets WHERE name='krishok_barta_user_id';
 IF bot IS NULL THEN RAISE EXCEPTION 'News author missing'; END IF;
 INSERT INTO public.posts(user_id,user_name,content,image_url,type) VALUES(bot,'কৃষক বার্তা',d.content,d.image_url,'general') RETURNING id INTO published_id;
 INSERT INTO public.krishok_barta_items(source_url,title,source_name,post_id) VALUES(d.source_url,d.title,d.source_name,published_id);
 UPDATE public.krishok_barta_drafts SET status='published',post_id=published_id,published_at=now() WHERE id=d.id;
 RETURN published_id;
END $$;
REVOKE ALL ON FUNCTION public.publish_krishok_barta_draft(date) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.publish_krishok_barta_draft(date) TO service_role;