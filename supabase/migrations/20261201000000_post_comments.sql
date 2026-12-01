-- ----------------------------------------------------------------
-- Pinned comments on posts: clients drop a pin on the exact spot,
-- the studio replies in the same thread and marks notes resolved.
-- Clients never touch this table directly; they go through server
-- functions that check the room password (service role).
-- ----------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.post_comments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  post_id uuid NOT NULL REFERENCES public.posts(id) ON DELETE CASCADE,
  company_id uuid NOT NULL REFERENCES public.companies(id) ON DELETE CASCADE,
  parent_id uuid REFERENCES public.post_comments(id) ON DELETE CASCADE,
  author text NOT NULL CHECK (author IN ('client', 'studio')),
  author_name text,
  body text NOT NULL CHECK (char_length(body) BETWEEN 1 AND 2000),
  -- pin position as a fraction of the media (0..1); null for replies / general notes
  x real CHECK (x IS NULL OR (x >= 0 AND x <= 1)),
  y real CHECK (y IS NULL OR (y >= 0 AND y <= 1)),
  -- which slide of a carousel the pin sits on
  media_index integer NOT NULL DEFAULT 0,
  resolved boolean NOT NULL DEFAULT false,
  resolved_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS post_comments_post_idx ON public.post_comments (post_id, created_at);
CREATE INDEX IF NOT EXISTS post_comments_company_idx ON public.post_comments (company_id);

ALTER TABLE public.post_comments ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Superadmin manages post comments" ON public.post_comments;
CREATE POLICY "Superadmin manages post comments" ON public.post_comments FOR ALL TO authenticated
  USING (public.has_role(auth.uid(), 'superadmin'))
  WITH CHECK (public.has_role(auth.uid(), 'superadmin'));

DO $$ BEGIN
  ALTER PUBLICATION supabase_realtime ADD TABLE public.post_comments;
EXCEPTION WHEN duplicate_object THEN NULL; END $$;
