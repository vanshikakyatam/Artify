CREATE TABLE IF NOT EXISTS public.artwork_views (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  artwork_id UUID REFERENCES public.artworks(id) ON DELETE CASCADE NOT NULL,
  user_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now() NOT NULL
);

ALTER TABLE public.artwork_views ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Artwork views are viewable by everyone"
ON public.artwork_views
FOR SELECT
USING (true);

CREATE POLICY "Anyone can create artwork views"
ON public.artwork_views
FOR INSERT
WITH CHECK (true);

CREATE INDEX IF NOT EXISTS idx_artwork_views_artwork
ON public.artwork_views(artwork_id);

CREATE INDEX IF NOT EXISTS idx_artwork_views_created
ON public.artwork_views(created_at DESC);
