-- Adds artist favorites (mirrors album_favorites / song_favorites) and a
-- public storage bucket for admin-uploaded album cover images.

-- ============================================================
-- artist_favorites
-- ============================================================
create table artist_favorites (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references profiles (id) on delete cascade,
  artist_id uuid not null references artists (id) on delete cascade,
  created_at timestamptz not null default now(),
  unique (user_id, artist_id)
);

create index artist_favorites_user_id_idx on artist_favorites (user_id);

alter table artist_favorites enable row level security;

create policy artist_favorites_select on artist_favorites for select using (auth.uid() = user_id);
create policy artist_favorites_insert on artist_favorites for insert with check (auth.uid() = user_id);
create policy artist_favorites_delete on artist_favorites for delete using (auth.uid() = user_id);

-- ============================================================
-- album-covers storage bucket
-- ============================================================
insert into storage.buckets (id, name, public)
values ('album-covers', 'album-covers', true)
on conflict (id) do nothing;

create policy album_covers_public_read
  on storage.objects for select
  using (bucket_id = 'album-covers');

create policy album_covers_admin_insert
  on storage.objects for insert
  with check (bucket_id = 'album-covers' and public.is_admin());

create policy album_covers_admin_update
  on storage.objects for update
  using (bucket_id = 'album-covers' and public.is_admin());

create policy album_covers_admin_delete
  on storage.objects for delete
  using (bucket_id = 'album-covers' and public.is_admin());
