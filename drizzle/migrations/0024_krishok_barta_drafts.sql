CREATE TABLE public.krishok_barta_drafts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  news_date date NOT NULL UNIQUE,
  title text NOT NULL,
  source_url text NOT NULL,
  source_name text,
  tag text,
  content text NOT NULL,
  image_url text,
  status text NOT NULL DEFAULT 'ready' CHECK (status IN ('ready','published')),
  post_id uuid,
  created_at timestamptz NOT NULL DEFAULT now(),
  published_at timestamptz
);
GRANT ALL ON public.krishok_barta_drafts TO service_role;
ALTER TABLE public.krishok_barta_drafts ENABLE ROW LEVEL SECURITY;