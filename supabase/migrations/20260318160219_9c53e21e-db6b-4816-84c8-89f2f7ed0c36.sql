
-- Fix 1: Protect sensitive profile fields from user modification
CREATE OR REPLACE FUNCTION public.protect_profile_sensitive_fields()
RETURNS TRIGGER AS $$
BEGIN
  NEW.role := OLD.role;
  NEW.is_verified := OLD.is_verified;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

CREATE TRIGGER enforce_profile_immutable_fields
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.protect_profile_sensitive_fields();

-- Fix 2: Drop and recreate broken policies on likes
DROP POLICY IF EXISTS "Users can like artworks" ON public.likes;
DROP POLICY IF EXISTS "Users can unlike artworks" ON public.likes;

CREATE POLICY "Users can like artworks" ON public.likes FOR INSERT
  WITH CHECK (EXISTS (SELECT 1 FROM profiles WHERE profiles.id = likes.user_id AND profiles.user_id = auth.uid()));

CREATE POLICY "Users can unlike artworks" ON public.likes FOR DELETE
  USING (EXISTS (SELECT 1 FROM profiles WHERE profiles.id = likes.user_id AND profiles.user_id = auth.uid()));

-- Fix 3: Drop and recreate broken policies on comments
DROP POLICY IF EXISTS "Users can create comments" ON public.comments;
DROP POLICY IF EXISTS "Users can update own comments" ON public.comments;
DROP POLICY IF EXISTS "Users can delete own comments" ON public.comments;

CREATE POLICY "Users can create comments" ON public.comments FOR INSERT
  WITH CHECK (EXISTS (SELECT 1 FROM profiles WHERE profiles.id = comments.user_id AND profiles.user_id = auth.uid()));

CREATE POLICY "Users can update own comments" ON public.comments FOR UPDATE
  USING (EXISTS (SELECT 1 FROM profiles WHERE profiles.id = comments.user_id AND profiles.user_id = auth.uid()));

CREATE POLICY "Users can delete own comments" ON public.comments FOR DELETE
  USING (EXISTS (SELECT 1 FROM profiles WHERE profiles.id = comments.user_id AND profiles.user_id = auth.uid()));

-- Fix 4: Drop and recreate broken policies on event_rsvps
DROP POLICY IF EXISTS "Users can RSVP to events" ON public.event_rsvps;
DROP POLICY IF EXISTS "Users can update own RSVP" ON public.event_rsvps;
DROP POLICY IF EXISTS "Users can delete own RSVP" ON public.event_rsvps;

CREATE POLICY "Users can RSVP to events" ON public.event_rsvps FOR INSERT
  WITH CHECK (EXISTS (SELECT 1 FROM profiles WHERE profiles.id = event_rsvps.user_id AND profiles.user_id = auth.uid()));

CREATE POLICY "Users can update own RSVP" ON public.event_rsvps FOR UPDATE
  USING (EXISTS (SELECT 1 FROM profiles WHERE profiles.id = event_rsvps.user_id AND profiles.user_id = auth.uid()));

CREATE POLICY "Users can delete own RSVP" ON public.event_rsvps FOR DELETE
  USING (EXISTS (SELECT 1 FROM profiles WHERE profiles.id = event_rsvps.user_id AND profiles.user_id = auth.uid()));
