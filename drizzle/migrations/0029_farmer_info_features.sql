-- Farmer info features: Q&A with agriculture officers, community agri-input shop
-- directory, and a read-only Krishok Barta archive. Display names and expert
-- titles are filled from profiles by triggers, never trusted from the client.

-- ── Q&A with agriculture officers ────────────────────────────────────────────
CREATE TABLE public.expert_questions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  asker_name text NOT NULL DEFAULT 'একজন কৃষক',
  crop text,
  district text,
  title text NOT NULL CHECK (char_length(btrim(title)) BETWEEN 5 AND 200),
  body text NOT NULL DEFAULT '' CHECK (char_length(body) <= 3000),
  image_url text CHECK (image_url IS NULL OR image_url ~ '^https://'),
  status text NOT NULL DEFAULT 'open' CHECK (status IN ('open','answered')),
  answers_count integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX expert_questions_created_idx ON public.expert_questions(created_at DESC);
CREATE INDEX expert_questions_status_idx ON public.expert_questions(status, created_at DESC);
CREATE INDEX expert_questions_user_idx ON public.expert_questions(user_id);

CREATE TABLE public.expert_answers (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  question_id uuid NOT NULL REFERENCES public.expert_questions(id) ON DELETE CASCADE,
  user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  answerer_name text NOT NULL DEFAULT 'কৃষি কর্মকর্তা',
  answerer_title text,
  body text NOT NULL CHECK (char_length(btrim(body)) BETWEEN 2 AND 5000),
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX expert_answers_question_idx ON public.expert_answers(question_id, created_at);

GRANT SELECT, INSERT, DELETE ON public.expert_questions TO authenticated;
GRANT SELECT, INSERT, DELETE ON public.expert_answers TO authenticated;
GRANT ALL ON public.expert_questions, public.expert_answers TO service_role;
ALTER TABLE public.expert_questions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.expert_answers ENABLE ROW LEVEL SECURITY;

CREATE POLICY "read questions" ON public.expert_questions FOR SELECT TO authenticated USING (true);
CREATE POLICY "ask own question" ON public.expert_questions FOR INSERT TO authenticated
  WITH CHECK (user_id = auth.uid());
CREATE POLICY "delete own question or staff" ON public.expert_questions FOR DELETE TO authenticated
  USING (user_id = auth.uid() OR public.has_role(auth.uid(),'moderator') OR public.has_role(auth.uid(),'admin'));

CREATE POLICY "read answers" ON public.expert_answers FOR SELECT TO authenticated USING (true);
CREATE POLICY "experts answer" ON public.expert_answers FOR INSERT TO authenticated
  WITH CHECK (user_id = auth.uid() AND (public.has_role(auth.uid(),'expert') OR public.has_role(auth.uid(),'admin')));
CREATE POLICY "delete own answer or staff" ON public.expert_answers FOR DELETE TO authenticated
  USING (user_id = auth.uid() OR public.has_role(auth.uid(),'moderator') OR public.has_role(auth.uid(),'admin'));

CREATE FUNCTION public.expert_question_defaults() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF auth.uid() IS NOT NULL THEN NEW.user_id := auth.uid(); END IF;
  SELECT COALESCE(NULLIF(btrim(name),''), 'একজন কৃষক'), COALESCE(NEW.district, district)
    INTO NEW.asker_name, NEW.district FROM public.profiles WHERE id = NEW.user_id;
  NEW.asker_name := COALESCE(NEW.asker_name, 'একজন কৃষক');
  NEW.status := 'open';
  NEW.answers_count := 0;
  RETURN NEW;
END $$;
CREATE TRIGGER trg_expert_question_defaults BEFORE INSERT ON public.expert_questions
  FOR EACH ROW EXECUTE FUNCTION public.expert_question_defaults();

CREATE FUNCTION public.expert_answer_defaults() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF auth.uid() IS NOT NULL THEN NEW.user_id := auth.uid(); END IF;
  SELECT COALESCE(NULLIF(btrim(name),''), 'কৃষি কর্মকর্তা'),
         NULLIF(concat_ws(' · ', NULLIF(btrim(expert_specialty),''), NULLIF(btrim(expert_institution),'')), '')
    INTO NEW.answerer_name, NEW.answerer_title FROM public.profiles WHERE id = NEW.user_id;
  NEW.answerer_name := COALESCE(NEW.answerer_name, 'কৃষি কর্মকর্তা');
  RETURN NEW;
END $$;
CREATE TRIGGER trg_expert_answer_defaults BEFORE INSERT ON public.expert_answers
  FOR EACH ROW EXECUTE FUNCTION public.expert_answer_defaults();

CREATE FUNCTION public.expert_answer_after() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE q public.expert_questions;
BEGIN
  IF TG_OP = 'INSERT' THEN
    UPDATE public.expert_questions SET status = 'answered', answers_count = answers_count + 1
      WHERE id = NEW.question_id RETURNING * INTO q;
    IF q.user_id IS NOT NULL AND q.user_id <> NEW.user_id THEN
      INSERT INTO public.notifications (user_id, type, title, body, ref_id, ref_type)
      VALUES (q.user_id, 'expert_answer', 'আপনার প্রশ্নের উত্তর এসেছে',
              NEW.answerer_name || ' উত্তর দিয়েছেন: ' || left(q.title, 80), q.id, 'expert_question');
    END IF;
    RETURN NEW;
  END IF;
  UPDATE public.expert_questions
     SET answers_count = GREATEST(answers_count - 1, 0),
         status = CASE WHEN answers_count - 1 > 0 THEN 'answered' ELSE 'open' END
   WHERE id = OLD.question_id;
  RETURN OLD;
END $$;
CREATE TRIGGER trg_expert_answer_after AFTER INSERT OR DELETE ON public.expert_answers
  FOR EACH ROW EXECUTE FUNCTION public.expert_answer_after();

REVOKE ALL ON FUNCTION public.expert_question_defaults(), public.expert_answer_defaults(), public.expert_answer_after() FROM PUBLIC, anon, authenticated;

-- ── Agri-input shop directory (community-added, staff-verified) ─────────────
CREATE TABLE public.agri_shops (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  added_by uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  name text NOT NULL CHECK (char_length(btrim(name)) BETWEEN 2 AND 120),
  categories text[] NOT NULL DEFAULT '{}'
    CHECK (categories <@ ARRAY['fertilizer','seed','pesticide','machinery','nursery','other']::text[]),
  district text NOT NULL,
  upazila text,
  address text CHECK (char_length(address) <= 300),
  phone text CHECK (phone IS NULL OR phone ~ '^\+?[0-9]{10,14}$'),
  lat double precision CHECK (lat IS NULL OR lat BETWEEN 20 AND 27),
  lng double precision CHECK (lng IS NULL OR lng BETWEEN 88 AND 93),
  is_verified boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX agri_shops_area_idx ON public.agri_shops(district, upazila);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.agri_shops TO authenticated;
GRANT ALL ON public.agri_shops TO service_role;
ALTER TABLE public.agri_shops ENABLE ROW LEVEL SECURITY;
CREATE POLICY "read shops" ON public.agri_shops FOR SELECT TO authenticated USING (true);
CREATE POLICY "add shop" ON public.agri_shops FOR INSERT TO authenticated WITH CHECK (added_by = auth.uid());
CREATE POLICY "edit own shop or staff" ON public.agri_shops FOR UPDATE TO authenticated
  USING (added_by = auth.uid() OR public.has_role(auth.uid(),'moderator') OR public.has_role(auth.uid(),'admin'))
  WITH CHECK (added_by = auth.uid() OR public.has_role(auth.uid(),'moderator') OR public.has_role(auth.uid(),'admin'));
CREATE POLICY "delete own shop or staff" ON public.agri_shops FOR DELETE TO authenticated
  USING (added_by = auth.uid() OR public.has_role(auth.uid(),'moderator') OR public.has_role(auth.uid(),'admin'));

-- Only staff can set or keep the verified badge; any edit by a non-staff owner clears it.
CREATE FUNCTION public.agri_shop_guard() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE staff boolean := public.has_role(auth.uid(),'moderator') OR public.has_role(auth.uid(),'admin');
BEGIN
  IF auth.uid() IS NULL THEN RETURN NEW; END IF;
  IF TG_OP = 'INSERT' THEN NEW.added_by := auth.uid(); END IF;
  IF TG_OP = 'UPDATE' THEN NEW.added_by := OLD.added_by; NEW.created_at := OLD.created_at; END IF;
  IF NOT staff THEN NEW.is_verified := false; END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER trg_agri_shop_guard BEFORE INSERT OR UPDATE ON public.agri_shops
  FOR EACH ROW EXECUTE FUNCTION public.agri_shop_guard();
REVOKE ALL ON FUNCTION public.agri_shop_guard() FROM PUBLIC, anon, authenticated;

-- ── Krishok Barta archive (read-only, published items only) ─────────────────
CREATE FUNCTION public.get_krishok_barta_archive(
  p_search text DEFAULT NULL,
  p_before timestamptz DEFAULT NULL,
  p_limit integer DEFAULT 20
) RETURNS TABLE (
  post_id uuid, title text, source_url text, source_name text, tag text,
  content text, image_url text, published_at timestamptz
)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT p.id, i.title, i.source_url, i.source_name, d.tag, p.content, p.image_url, p.created_at
  FROM public.krishok_barta_items i
  JOIN public.posts p ON p.id = i.post_id
  LEFT JOIN public.krishok_barta_drafts d ON d.post_id = p.id
  WHERE (p_before IS NULL OR p.created_at < p_before)
    AND (NULLIF(btrim(p_search),'') IS NULL
         OR i.title ILIKE '%' || btrim(p_search) || '%'
         OR p.content ILIKE '%' || btrim(p_search) || '%')
  ORDER BY p.created_at DESC
  LIMIT LEAST(GREATEST(COALESCE(p_limit, 20), 1), 50);
$$;
REVOKE ALL ON FUNCTION public.get_krishok_barta_archive(text, timestamptz, integer) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_krishok_barta_archive(text, timestamptz, integer) TO anon, authenticated;
