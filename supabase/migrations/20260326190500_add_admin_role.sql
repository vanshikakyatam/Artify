-- Add a real admin role to the profiles enum
ALTER TYPE public.user_role ADD VALUE IF NOT EXISTS 'admin';

-- Promote the admin account to the new role
UPDATE public.profiles
SET role = 'admin'
WHERE email = 'artify.admin@gmail.com';

-- Preserve admin role on future signups if the same email is recreated
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO public.profiles (id, username, display_name, role, email)
  VALUES (
    NEW.id,
    COALESCE(NEW.raw_user_meta_data->>'username', 'user_' || substr(NEW.id::text, 1, 8)),
    COALESCE(NEW.raw_user_meta_data->>'display_name', NEW.raw_user_meta_data->>'username', 'New User'),
    CASE
      WHEN NEW.email = 'artify.admin@gmail.com' THEN 'admin'::public.user_role
      WHEN NEW.raw_user_meta_data->>'role' = 'artist' THEN 'artist'::public.user_role
      ELSE 'collector'::public.user_role
    END,
    NEW.email
  )
  ON CONFLICT (id) DO NOTHING;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;
