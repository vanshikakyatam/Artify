-- Align auth/profile policies with the live schema where profiles.id = auth.users.id

-- Profiles policies
DROP POLICY IF EXISTS "Users can update own profile" ON public.profiles;
DROP POLICY IF EXISTS "Users can insert own profile" ON public.profiles;

CREATE POLICY "Users can update own profile"
ON public.profiles FOR UPDATE
USING (auth.uid() = id);

CREATE POLICY "Users can insert own profile"
ON public.profiles FOR INSERT
WITH CHECK (auth.uid() = id);

-- Artworks policies
DROP POLICY IF EXISTS "Artists can insert artworks" ON public.artworks;
DROP POLICY IF EXISTS "Artists can update own artworks" ON public.artworks;
DROP POLICY IF EXISTS "Artists can delete own artworks" ON public.artworks;

CREATE POLICY "Artists can insert artworks"
ON public.artworks FOR INSERT
WITH CHECK (
  EXISTS (
    SELECT 1
    FROM public.profiles
    WHERE profiles.id = artworks.artist_id
      AND profiles.id = auth.uid()
      AND profiles.role = 'artist'
  )
);

CREATE POLICY "Artists can update own artworks"
ON public.artworks FOR UPDATE
USING (
  EXISTS (
    SELECT 1
    FROM public.profiles
    WHERE profiles.id = artworks.artist_id
      AND profiles.id = auth.uid()
  )
);

CREATE POLICY "Artists can delete own artworks"
ON public.artworks FOR DELETE
USING (
  EXISTS (
    SELECT 1
    FROM public.profiles
    WHERE profiles.id = artworks.artist_id
      AND profiles.id = auth.uid()
  )
);

-- Event policies
DROP POLICY IF EXISTS "Artists can create events" ON public.events;
DROP POLICY IF EXISTS "Organizers can update own events" ON public.events;
DROP POLICY IF EXISTS "Organizers can delete own events" ON public.events;

CREATE POLICY "Artists can create events"
ON public.events FOR INSERT
WITH CHECK (
  EXISTS (
    SELECT 1
    FROM public.profiles
    WHERE profiles.id = events.artist_id
      AND profiles.id = auth.uid()
      AND profiles.role = 'artist'
  )
);

CREATE POLICY "Organizers can update own events"
ON public.events FOR UPDATE
USING (
  EXISTS (
    SELECT 1
    FROM public.profiles
    WHERE profiles.id = events.artist_id
      AND profiles.id = auth.uid()
  )
);

CREATE POLICY "Organizers can delete own events"
ON public.events FOR DELETE
USING (
  EXISTS (
    SELECT 1
    FROM public.profiles
    WHERE profiles.id = events.artist_id
      AND profiles.id = auth.uid()
  )
);

-- Follows policies
DROP POLICY IF EXISTS "Users can follow others" ON public.follows;
DROP POLICY IF EXISTS "Users can unfollow" ON public.follows;

CREATE POLICY "Users can follow others"
ON public.follows FOR INSERT
WITH CHECK (
  EXISTS (
    SELECT 1
    FROM public.profiles
    WHERE profiles.id = follows.follower_id
      AND profiles.id = auth.uid()
  )
);

CREATE POLICY "Users can unfollow"
ON public.follows FOR DELETE
USING (
  EXISTS (
    SELECT 1
    FROM public.profiles
    WHERE profiles.id = follows.follower_id
      AND profiles.id = auth.uid()
  )
);

-- Likes policies
DROP POLICY IF EXISTS "Users can like artworks" ON public.likes;
DROP POLICY IF EXISTS "Users can unlike artworks" ON public.likes;

CREATE POLICY "Users can like artworks"
ON public.likes FOR INSERT
WITH CHECK (
  EXISTS (
    SELECT 1
    FROM public.profiles
    WHERE profiles.id = likes.user_id
      AND profiles.id = auth.uid()
  )
);

CREATE POLICY "Users can unlike artworks"
ON public.likes FOR DELETE
USING (
  EXISTS (
    SELECT 1
    FROM public.profiles
    WHERE profiles.id = likes.user_id
      AND profiles.id = auth.uid()
  )
);

-- Comments policies
DROP POLICY IF EXISTS "Users can create comments" ON public.comments;
DROP POLICY IF EXISTS "Users can update own comments" ON public.comments;
DROP POLICY IF EXISTS "Users can delete own comments" ON public.comments;

CREATE POLICY "Users can create comments"
ON public.comments FOR INSERT
WITH CHECK (
  EXISTS (
    SELECT 1
    FROM public.profiles
    WHERE profiles.id = comments.user_id
      AND profiles.id = auth.uid()
  )
);

CREATE POLICY "Users can update own comments"
ON public.comments FOR UPDATE
USING (
  EXISTS (
    SELECT 1
    FROM public.profiles
    WHERE profiles.id = comments.user_id
      AND profiles.id = auth.uid()
  )
);

CREATE POLICY "Users can delete own comments"
ON public.comments FOR DELETE
USING (
  EXISTS (
    SELECT 1
    FROM public.profiles
    WHERE profiles.id = comments.user_id
      AND profiles.id = auth.uid()
  )
);

-- RSVP policies
DROP POLICY IF EXISTS "Users can RSVP to events" ON public.event_rsvps;
DROP POLICY IF EXISTS "Users can update own RSVP" ON public.event_rsvps;
DROP POLICY IF EXISTS "Users can delete own RSVP" ON public.event_rsvps;

CREATE POLICY "Users can RSVP to events"
ON public.event_rsvps FOR INSERT
WITH CHECK (
  EXISTS (
    SELECT 1
    FROM public.profiles
    WHERE profiles.id = event_rsvps.user_id
      AND profiles.id = auth.uid()
  )
);

CREATE POLICY "Users can update own RSVP"
ON public.event_rsvps FOR UPDATE
USING (
  EXISTS (
    SELECT 1
    FROM public.profiles
    WHERE profiles.id = event_rsvps.user_id
      AND profiles.id = auth.uid()
  )
);

CREATE POLICY "Users can delete own RSVP"
ON public.event_rsvps FOR DELETE
USING (
  EXISTS (
    SELECT 1
    FROM public.profiles
    WHERE profiles.id = event_rsvps.user_id
      AND profiles.id = auth.uid()
  )
);

-- Keep the auth trigger compatible with the live profiles schema
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO public.profiles (id, username, display_name, role)
  VALUES (
    NEW.id,
    COALESCE(NEW.raw_user_meta_data->>'username', 'user_' || substr(NEW.id::text, 1, 8)),
    COALESCE(NEW.raw_user_meta_data->>'display_name', NEW.raw_user_meta_data->>'username', 'New User'),
    CASE
      WHEN NEW.raw_user_meta_data->>'role' = 'artist' THEN 'artist'::public.user_role
      ELSE 'collector'::public.user_role
    END
  )
  ON CONFLICT (id) DO NOTHING;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;
