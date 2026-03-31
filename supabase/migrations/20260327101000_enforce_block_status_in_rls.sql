-- Prevent blocked users from mutating application data even if they still have a valid auth session.

CREATE OR REPLACE FUNCTION public.is_profile_active(profile_id UUID)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.profiles
    WHERE id = profile_id
      AND COALESCE(is_blocked, false) = false
  );
$$;

DROP POLICY IF EXISTS "Users can update own profile" ON public.profiles;
CREATE POLICY "Users can update own profile"
ON public.profiles FOR UPDATE
USING (auth.uid() = id AND public.is_profile_active(id))
WITH CHECK (auth.uid() = id AND public.is_profile_active(id));

DROP POLICY IF EXISTS "Artists can insert artworks" ON public.artworks;
CREATE POLICY "Artists can insert artworks"
ON public.artworks FOR INSERT
WITH CHECK (
  EXISTS (
    SELECT 1
    FROM public.profiles
    WHERE profiles.id = artworks.artist_id
      AND profiles.id = auth.uid()
      AND profiles.role = 'artist'
      AND COALESCE(profiles.is_blocked, false) = false
  )
);

DROP POLICY IF EXISTS "Artists can update own artworks" ON public.artworks;
CREATE POLICY "Artists can update own artworks"
ON public.artworks FOR UPDATE
USING (
  EXISTS (
    SELECT 1
    FROM public.profiles
    WHERE profiles.id = artworks.artist_id
      AND profiles.id = auth.uid()
      AND COALESCE(profiles.is_blocked, false) = false
  )
);

DROP POLICY IF EXISTS "Artists can delete own artworks" ON public.artworks;
CREATE POLICY "Artists can delete own artworks"
ON public.artworks FOR DELETE
USING (
  EXISTS (
    SELECT 1
    FROM public.profiles
    WHERE profiles.id = artworks.artist_id
      AND profiles.id = auth.uid()
      AND COALESCE(profiles.is_blocked, false) = false
  )
);

DROP POLICY IF EXISTS "Artists can create events" ON public.events;
CREATE POLICY "Artists can create events"
ON public.events FOR INSERT
WITH CHECK (
  EXISTS (
    SELECT 1
    FROM public.profiles
    WHERE profiles.id = events.artist_id
      AND profiles.id = auth.uid()
      AND profiles.role = 'artist'
      AND COALESCE(profiles.is_blocked, false) = false
  )
);

DROP POLICY IF EXISTS "Organizers can update own events" ON public.events;
CREATE POLICY "Organizers can update own events"
ON public.events FOR UPDATE
USING (
  EXISTS (
    SELECT 1
    FROM public.profiles
    WHERE profiles.id = events.artist_id
      AND profiles.id = auth.uid()
      AND COALESCE(profiles.is_blocked, false) = false
  )
);

DROP POLICY IF EXISTS "Organizers can delete own events" ON public.events;
CREATE POLICY "Organizers can delete own events"
ON public.events FOR DELETE
USING (
  EXISTS (
    SELECT 1
    FROM public.profiles
    WHERE profiles.id = events.artist_id
      AND profiles.id = auth.uid()
      AND COALESCE(profiles.is_blocked, false) = false
  )
);

DROP POLICY IF EXISTS "Users can follow others" ON public.follows;
CREATE POLICY "Users can follow others"
ON public.follows FOR INSERT
WITH CHECK (
  EXISTS (
    SELECT 1
    FROM public.profiles
    WHERE profiles.id = follows.follower_id
      AND profiles.id = auth.uid()
      AND COALESCE(profiles.is_blocked, false) = false
  )
);

DROP POLICY IF EXISTS "Users can unfollow" ON public.follows;
CREATE POLICY "Users can unfollow"
ON public.follows FOR DELETE
USING (
  EXISTS (
    SELECT 1
    FROM public.profiles
    WHERE profiles.id = follows.follower_id
      AND profiles.id = auth.uid()
      AND COALESCE(profiles.is_blocked, false) = false
  )
);

DROP POLICY IF EXISTS "Users can like artworks" ON public.likes;
CREATE POLICY "Users can like artworks"
ON public.likes FOR INSERT
WITH CHECK (
  EXISTS (
    SELECT 1
    FROM public.profiles
    WHERE profiles.id = likes.user_id
      AND profiles.id = auth.uid()
      AND COALESCE(profiles.is_blocked, false) = false
  )
);

DROP POLICY IF EXISTS "Users can unlike artworks" ON public.likes;
CREATE POLICY "Users can unlike artworks"
ON public.likes FOR DELETE
USING (
  EXISTS (
    SELECT 1
    FROM public.profiles
    WHERE profiles.id = likes.user_id
      AND profiles.id = auth.uid()
      AND COALESCE(profiles.is_blocked, false) = false
  )
);

DROP POLICY IF EXISTS "Users can create comments" ON public.comments;
CREATE POLICY "Users can create comments"
ON public.comments FOR INSERT
WITH CHECK (
  EXISTS (
    SELECT 1
    FROM public.profiles
    WHERE profiles.id = comments.user_id
      AND profiles.id = auth.uid()
      AND COALESCE(profiles.is_blocked, false) = false
  )
);

DROP POLICY IF EXISTS "Users can update own comments" ON public.comments;
CREATE POLICY "Users can update own comments"
ON public.comments FOR UPDATE
USING (
  EXISTS (
    SELECT 1
    FROM public.profiles
    WHERE profiles.id = comments.user_id
      AND profiles.id = auth.uid()
      AND COALESCE(profiles.is_blocked, false) = false
  )
);

DROP POLICY IF EXISTS "Users can delete own comments" ON public.comments;
CREATE POLICY "Users can delete own comments"
ON public.comments FOR DELETE
USING (
  EXISTS (
    SELECT 1
    FROM public.profiles
    WHERE profiles.id = comments.user_id
      AND profiles.id = auth.uid()
      AND COALESCE(profiles.is_blocked, false) = false
  )
);

DROP POLICY IF EXISTS "Users can RSVP to events" ON public.event_rsvps;
CREATE POLICY "Users can RSVP to events"
ON public.event_rsvps FOR INSERT
WITH CHECK (
  EXISTS (
    SELECT 1
    FROM public.profiles
    WHERE profiles.id = event_rsvps.user_id
      AND profiles.id = auth.uid()
      AND COALESCE(profiles.is_blocked, false) = false
  )
);

DROP POLICY IF EXISTS "Users can update own RSVP" ON public.event_rsvps;
CREATE POLICY "Users can update own RSVP"
ON public.event_rsvps FOR UPDATE
USING (
  EXISTS (
    SELECT 1
    FROM public.profiles
    WHERE profiles.id = event_rsvps.user_id
      AND profiles.id = auth.uid()
      AND COALESCE(profiles.is_blocked, false) = false
  )
);

DROP POLICY IF EXISTS "Users can delete own RSVP" ON public.event_rsvps;
CREATE POLICY "Users can delete own RSVP"
ON public.event_rsvps FOR DELETE
USING (
  EXISTS (
    SELECT 1
    FROM public.profiles
    WHERE profiles.id = event_rsvps.user_id
      AND profiles.id = auth.uid()
      AND COALESCE(profiles.is_blocked, false) = false
  )
);

DROP POLICY IF EXISTS "Artists can create event invitations" ON public.event_invitations;
CREATE POLICY "Artists can create event invitations"
ON public.event_invitations FOR INSERT
WITH CHECK (
  invited_by_artist_id = auth.uid()
  AND public.is_profile_active(invited_by_artist_id)
);

DROP POLICY IF EXISTS "Invited artists can respond to event invitations" ON public.event_invitations;
CREATE POLICY "Invited artists can respond to event invitations"
ON public.event_invitations FOR UPDATE
USING (
  invited_artist_id = auth.uid()
  AND public.is_profile_active(invited_artist_id)
)
WITH CHECK (
  invited_artist_id = auth.uid()
  AND public.is_profile_active(invited_artist_id)
);
