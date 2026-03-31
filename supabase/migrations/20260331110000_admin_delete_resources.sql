CREATE OR REPLACE FUNCTION public.is_admin_user()
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.profiles
    WHERE id = auth.uid()
      AND role = 'admin'
      AND COALESCE(is_blocked, false) = false
  );
$$;

DROP POLICY IF EXISTS "Admins can delete artworks" ON public.artworks;
CREATE POLICY "Admins can delete artworks"
ON public.artworks FOR DELETE
TO authenticated
USING (public.is_admin_user());

DROP POLICY IF EXISTS "Admins can delete events" ON public.events;
CREATE POLICY "Admins can delete events"
ON public.events FOR DELETE
TO authenticated
USING (public.is_admin_user());

DROP POLICY IF EXISTS "Admins can delete comments" ON public.comments;
CREATE POLICY "Admins can delete comments"
ON public.comments FOR DELETE
TO authenticated
USING (public.is_admin_user());

DROP POLICY IF EXISTS "Admins can delete artwork images" ON storage.objects;
CREATE POLICY "Admins can delete artwork images"
ON storage.objects FOR DELETE
TO authenticated
USING (
  bucket_id = 'artworks'
  AND public.is_admin_user()
);

DROP POLICY IF EXISTS "Admins can delete event images" ON storage.objects;
CREATE POLICY "Admins can delete event images"
ON storage.objects FOR DELETE
TO authenticated
USING (
  bucket_id = 'event-images'
  AND public.is_admin_user()
);
