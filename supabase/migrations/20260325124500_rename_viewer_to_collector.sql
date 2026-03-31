ALTER TYPE public.user_role RENAME VALUE 'viewer' TO 'collector';

ALTER TABLE public.profiles
ALTER COLUMN role SET DEFAULT 'collector'::public.user_role;

CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
BEGIN
  INSERT INTO public.profiles (user_id, username, display_name, role)
  VALUES (
    NEW.id,
    COALESCE(NEW.raw_user_meta_data->>'username', 'user_' || substr(NEW.id::text, 1, 8)),
    COALESCE(NEW.raw_user_meta_data->>'display_name', NEW.raw_user_meta_data->>'username', 'New User'),
    COALESCE((NEW.raw_user_meta_data->>'role')::user_role, 'collector'::user_role)
  );
  RETURN NEW;
END;
$function$;
