-- Collapse event RSVPs to two states: attending and not_attending.
-- Existing interested/not_going records are normalized to not_attending.

UPDATE public.event_rsvps
SET status = 'not_attending'
WHERE status IN ('interested', 'not_going');

ALTER TABLE public.event_rsvps
DROP CONSTRAINT IF EXISTS event_rsvps_status_check;

ALTER TABLE public.event_rsvps
ALTER COLUMN status SET DEFAULT 'attending';

ALTER TABLE public.event_rsvps
ADD CONSTRAINT event_rsvps_status_check
CHECK (status IN ('attending', 'not_attending'));

CREATE OR REPLACE VIEW public.event_attendance_stats AS
SELECT
  e.id AS event_id,
  COUNT(r.id)::INT FILTER (WHERE r.status = 'attending') AS attendees_count
FROM public.events e
LEFT JOIN public.event_rsvps r ON r.event_id = e.id
GROUP BY e.id;
