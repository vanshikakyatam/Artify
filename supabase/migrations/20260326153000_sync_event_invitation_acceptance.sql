create unique index if not exists idx_event_artists_event_artist_unique
on public.event_artists(event_id, artist_id);

create or replace function public.handle_accepted_event_invitation()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if new.status = 'accepted' and coalesce(old.status, '') <> 'accepted' then
    insert into public.event_artists (event_id, artist_id)
    values (new.event_id, new.invited_artist_id)
    on conflict (event_id, artist_id) do nothing;
  end if;

  return new;
end;
$$;

drop trigger if exists sync_accepted_event_invitation on public.event_invitations;

create trigger sync_accepted_event_invitation
after update on public.event_invitations
for each row
execute function public.handle_accepted_event_invitation();
