create table if not exists public.messages (
  id uuid primary key default gen_random_uuid(),
  sender_id uuid not null references public.profiles(id) on delete cascade,
  receiver_id uuid not null references public.profiles(id) on delete cascade,
  artwork_id uuid not null references public.artworks(id) on delete cascade,
  message text not null,
  created_at timestamptz not null default now()
);

create index if not exists idx_messages_artwork_created_at
on public.messages (artwork_id, created_at);

alter table public.messages enable row level security;

drop policy if exists "Users can send messages" on public.messages;
create policy "Users can send messages"
on public.messages for insert
to authenticated
with check (
  sender_id = auth.uid()
  and public.is_profile_active(sender_id)
  and sender_id <> receiver_id
);

drop policy if exists "Users can read own messages" on public.messages;
create policy "Users can read own messages"
on public.messages for select
to authenticated
using (
  (sender_id = auth.uid() or receiver_id = auth.uid())
  and public.is_profile_active(auth.uid())
);
