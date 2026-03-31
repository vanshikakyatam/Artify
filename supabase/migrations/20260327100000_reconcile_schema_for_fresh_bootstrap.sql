-- Reconcile the historical migration chain with the schema the current app expects.
-- This keeps fresh project replays compatible without requiring manual database fixes.

ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS email TEXT,
  ADD COLUMN IF NOT EXISTS is_blocked BOOLEAN NOT NULL DEFAULT false;

DO $$
BEGIN
  IF EXISTS (
    SELECT 1
    FROM information_schema.columns
    WHERE table_schema = 'public'
      AND table_name = 'profiles'
      AND column_name = 'user_id'
  ) THEN
    ALTER TABLE public.profiles
      ALTER COLUMN user_id DROP NOT NULL;
  END IF;
END
$$;

ALTER TABLE public.events
  ADD COLUMN IF NOT EXISTS artist_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE,
  ADD COLUMN IF NOT EXISTS image_url TEXT,
  ADD COLUMN IF NOT EXISTS event_date TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS category TEXT DEFAULT 'exhibition';

DO $$
BEGIN
  IF EXISTS (
    SELECT 1
    FROM information_schema.columns
    WHERE table_schema = 'public'
      AND table_name = 'events'
      AND column_name = 'organizer_id'
  ) THEN
    EXECUTE '
      UPDATE public.events
      SET artist_id = COALESCE(artist_id, organizer_id)
      WHERE artist_id IS NULL
    ';

    ALTER TABLE public.events
      ALTER COLUMN organizer_id DROP NOT NULL;
  END IF;

  IF EXISTS (
    SELECT 1
    FROM information_schema.columns
    WHERE table_schema = 'public'
      AND table_name = 'events'
      AND column_name = 'cover_image_url'
  ) THEN
    EXECUTE '
      UPDATE public.events
      SET image_url = COALESCE(image_url, cover_image_url)
      WHERE image_url IS NULL
    ';
  END IF;

  IF EXISTS (
    SELECT 1
    FROM information_schema.columns
    WHERE table_schema = 'public'
      AND table_name = 'events'
      AND column_name = 'start_date'
  ) THEN
    EXECUTE '
      UPDATE public.events
      SET event_date = COALESCE(event_date, start_date)
      WHERE event_date IS NULL
    ';

    ALTER TABLE public.events
      ALTER COLUMN start_date DROP NOT NULL;
  END IF;
END
$$;

UPDATE public.events
SET category = COALESCE(category, 'exhibition')
WHERE category IS NULL;

CREATE INDEX IF NOT EXISTS idx_events_event_date
ON public.events(event_date);

CREATE OR REPLACE VIEW public.artwork_engagement_stats AS
SELECT
  a.id AS artwork_id,
  COALESCE(l.like_count, 0) AS likes_count,
  COALESCE(c.comment_count, 0) AS comments_count,
  COALESCE(v.view_count, 0) AS views_count
FROM public.artworks a
LEFT JOIN (
  SELECT artwork_id, COUNT(*)::INT AS like_count
  FROM public.likes
  GROUP BY artwork_id
) l ON l.artwork_id = a.id
LEFT JOIN (
  SELECT artwork_id, COUNT(*)::INT AS comment_count
  FROM public.comments
  GROUP BY artwork_id
) c ON c.artwork_id = a.id
LEFT JOIN (
  SELECT artwork_id, COUNT(*)::INT AS view_count
  FROM public.artwork_views
  GROUP BY artwork_id
) v ON v.artwork_id = a.id;

CREATE OR REPLACE VIEW public.artist_public_stats AS
SELECT
  p.id AS artist_id,
  COALESCE(f.followers_count, 0) AS followers_count,
  COALESCE(a.artworks_count, 0) AS artworks_count
FROM public.profiles p
LEFT JOIN (
  SELECT following_id, COUNT(*)::INT AS followers_count
  FROM public.follows
  GROUP BY following_id
) f ON f.following_id = p.id
LEFT JOIN (
  SELECT artist_id, COUNT(*)::INT AS artworks_count
  FROM public.artworks
  GROUP BY artist_id
) a ON a.artist_id = p.id;

CREATE OR REPLACE VIEW public.event_attendance_stats AS
SELECT
  e.id AS event_id,
  COUNT(r.id)::INT FILTER (WHERE r.status = 'attending') AS attendees_count
FROM public.events e
LEFT JOIN public.event_rsvps r ON r.event_id = e.id
GROUP BY e.id;
