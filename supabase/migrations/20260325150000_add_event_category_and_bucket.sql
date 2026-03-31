ALTER TABLE public.events
ADD COLUMN IF NOT EXISTS category TEXT DEFAULT 'exhibition';

UPDATE public.events
SET category = COALESCE(category, 'exhibition')
WHERE category IS NULL;

ALTER TABLE public.events
ALTER COLUMN category SET DEFAULT 'exhibition';

INSERT INTO storage.buckets (id, name, public)
SELECT 'event-images', 'event-images', true
WHERE NOT EXISTS (
  SELECT 1 FROM storage.buckets WHERE id = 'event-images'
);

DROP POLICY IF EXISTS "Event images are publicly accessible" ON storage.objects;
CREATE POLICY "Event images are publicly accessible"
ON storage.objects FOR SELECT
USING (bucket_id = 'event-images');

DROP POLICY IF EXISTS "Authenticated users can upload event images" ON storage.objects;
CREATE POLICY "Authenticated users can upload event images"
ON storage.objects FOR INSERT
WITH CHECK (bucket_id = 'event-images' AND auth.role() = 'authenticated');

DROP POLICY IF EXISTS "Users can update their own event images" ON storage.objects;
CREATE POLICY "Users can update their own event images"
ON storage.objects FOR UPDATE
USING (bucket_id = 'event-images' AND auth.role() = 'authenticated');

DROP POLICY IF EXISTS "Users can delete their own event images" ON storage.objects;
CREATE POLICY "Users can delete their own event images"
ON storage.objects FOR DELETE
USING (bucket_id = 'event-images' AND auth.role() = 'authenticated');
