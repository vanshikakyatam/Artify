create unique index if not exists idx_event_artists_event_artist_unique
on public.event_artists(event_id, artist_id);

create or replace function public.sync_event_artist_from_invitation()
returns trigger as $$
begin
  if new.status = 'accepted' and old.status is distinct from new.status then
    insert into public.event_artists (event_id, artist_id)
    values (new.event_id, new.invited_artist_id)
    on conflict (event_id, artist_id) do nothing;
  end if;

  return new;
end;
$$ language plpgsql security definer set search_path = public;

drop trigger if exists sync_event_artist_from_invitation on public.event_invitations;

create trigger sync_event_artist_from_invitation
after update of status on public.event_invitations
for each row
execute function public.sync_event_artist_from_invitation();
