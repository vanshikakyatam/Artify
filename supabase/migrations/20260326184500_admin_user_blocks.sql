-- Add admin-friendly profile fields for user management
ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS email TEXT,
  ADD COLUMN IF NOT EXISTS is_blocked BOOLEAN NOT NULL DEFAULT false;

-- Backfill profile emails from auth.users where possible
UPDATE public.profiles p
SET email = u.email
FROM auth.users u
WHERE p.id = u.id
  AND p.email IS NULL;

-- Keep sensitive fields immutable for regular users, but allow the admin email to toggle blocks
CREATE OR REPLACE FUNCTION public.protect_profile_sensitive_fields()
RETURNS TRIGGER AS $$
BEGIN
  NEW.role := OLD.role;
  NEW.is_verified := OLD.is_verified;
  NEW.email := OLD.email;

  IF auth.email() <> 'artify.admin@gmail.com' THEN
    NEW.is_blocked := OLD.is_blocked;
  END IF;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

DROP POLICY IF EXISTS "Admin can update profiles" ON public.profiles;

CREATE POLICY "Admin can update profiles"
ON public.profiles
FOR UPDATE
TO authenticated
USING (auth.email() = 'artify.admin@gmail.com')
WITH CHECK (auth.email() = 'artify.admin@gmail.com');

-- Ensure new signups store the email directly in profiles
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO public.profiles (id, username, display_name, role, email)
  VALUES (
    NEW.id,
    COALESCE(NEW.raw_user_meta_data->>'username', 'user_' || substr(NEW.id::text, 1, 8)),
    COALESCE(NEW.raw_user_meta_data->>'display_name', NEW.raw_user_meta_data->>'username', 'New User'),
    CASE
      WHEN NEW.raw_user_meta_data->>'role' = 'artist' THEN 'artist'::public.user_role
      ELSE 'collector'::public.user_role
    END,
    NEW.email
  )
  ON CONFLICT (id) DO NOTHING;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;
