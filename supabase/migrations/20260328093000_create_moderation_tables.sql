CREATE TABLE IF NOT EXISTS public.moderation_banned_words (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  word TEXT NOT NULL UNIQUE,
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.moderation_audit_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  entity_type TEXT NOT NULL,
  entity_id UUID,
  moderation_target TEXT NOT NULL,
  status TEXT NOT NULL CHECK (status IN ('approved', 'rejected', 'error')),
  reason TEXT,
  details JSONB,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.moderation_banned_words ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.moderation_audit_logs ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Moderation banned words are viewable by everyone" ON public.moderation_banned_words;
CREATE POLICY "Moderation banned words are viewable by everyone"
ON public.moderation_banned_words
FOR SELECT
USING (is_active = true);

DROP POLICY IF EXISTS "Admins can manage moderation banned words" ON public.moderation_banned_words;
CREATE POLICY "Admins can manage moderation banned words"
ON public.moderation_banned_words
FOR ALL
USING (auth.email() = 'artify.admin@gmail.com')
WITH CHECK (auth.email() = 'artify.admin@gmail.com');

DROP POLICY IF EXISTS "Users can insert own moderation logs" ON public.moderation_audit_logs;
CREATE POLICY "Users can insert own moderation logs"
ON public.moderation_audit_logs
FOR INSERT
WITH CHECK (
  user_id IS NULL
  OR user_id = auth.uid()
);

DROP POLICY IF EXISTS "Admins can view moderation logs" ON public.moderation_audit_logs;
CREATE POLICY "Admins can view moderation logs"
ON public.moderation_audit_logs
FOR SELECT
USING (
  auth.email() = 'artify.admin@gmail.com'
  OR user_id = auth.uid()
);

DROP TRIGGER IF EXISTS update_moderation_banned_words_updated_at ON public.moderation_banned_words;
CREATE TRIGGER update_moderation_banned_words_updated_at
BEFORE UPDATE ON public.moderation_banned_words
FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

INSERT INTO public.moderation_banned_words (word)
VALUES
  ('abuse'),
  ('bastard'),
  ('bitch'),
  ('damn'),
  ('fuck'),
  ('nude'),
  ('nudes'),
  ('porn'),
  ('sex'),
  ('shit'),
  ('slut'),
  ('vulgar')
ON CONFLICT (word) DO NOTHING;
