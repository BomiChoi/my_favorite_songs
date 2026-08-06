-- 1. Normalizes albums.distributor into the same agencies table used for
-- albums.agency_id, so distributors are picked from the same registered
-- company list instead of free text.
insert into agencies (name)
select distinct trim(distributor)
from albums
where distributor is not null and trim(distributor) <> ''
on conflict (name) do nothing;

alter table albums add column distributor_id uuid references agencies (id) on delete set null;

update albums set distributor_id = agencies.id
  from agencies where trim(albums.distributor) = agencies.name;

alter table albums drop column distributor;

create index albums_distributor_id_idx on albums (distributor_id);

-- 2. Arrangers (편곡자), mirrors lyricists / composers exactly.
create table arrangers (
  id uuid primary key default gen_random_uuid(),
  song_id uuid not null references songs (id) on delete cascade,
  artist_id uuid not null references artists (id) on delete cascade,
  credit_order integer not null default 1,
  unique (song_id, artist_id)
);

create index arrangers_song_id_idx on arrangers (song_id);
create index arrangers_artist_id_idx on arrangers (artist_id);

alter table arrangers enable row level security;

create policy arrangers_select on arrangers for select using (true);
create policy arrangers_write on arrangers for insert with check (is_admin());
create policy arrangers_modify on arrangers for update using (is_admin());
create policy arrangers_delete on arrangers for delete using (is_admin());
