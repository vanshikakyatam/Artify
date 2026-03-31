create table if not exists public.event_invitations (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references public.events(id) on delete cascade,
  invited_artist_id uuid not null references public.profiles(id) on delete cascade,
  invited_by_artist_id uuid not null references public.profiles(id) on delete cascade,
  status text not null default 'pending' check (status in ('pending', 'accepted', 'declined')),
  created_at timestamptz not null default now(),
  responded_at timestamptz,
  unique (event_id, invited_artist_id)
);

alter table public.event_invitations enable row level security;

drop policy if exists "Artists can view related event invitations" on public.event_invitations;
create policy "Artists can view related event invitations"
on public.event_invitations for select
using (
  invited_artist_id = auth.uid()
  or invited_by_artist_id = auth.uid()
);

drop policy if exists "Artists can create event invitations" on public.event_invitations;
create policy "Artists can create event invitations"
on public.event_invitations for insert
with check (invited_by_artist_id = auth.uid());

drop policy if exists "Invited artists can respond to event invitations" on public.event_invitations;
create policy "Invited artists can respond to event invitations"
on public.event_invitations for update
using (invited_artist_id = auth.uid())
with check (invited_artist_id = auth.uid());

create index if not exists idx_event_invitations_invited_artist
on public.event_invitations(invited_artist_id, status);

create index if not exists idx_event_invitations_event
on public.event_invitations(event_id);
