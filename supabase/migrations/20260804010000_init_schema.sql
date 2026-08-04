-- My Favorite Songs - initial schema
-- Tables, RLS policies for: profiles, artists, group members, albums, songs,
-- album tracks, lyricists/composers, and per-user favorites.

-- ============================================================
-- Extensions
-- ============================================================
create extension if not exists "pgcrypto"; -- gen_random_uuid()

-- ============================================================
-- Enums
-- ============================================================
create type artist_type as enum ('group', 'solo', 'other');
create type song_season as enum ('spring', 'summer', 'fall', 'winter');

-- ============================================================
-- profiles (1:1 with auth.users)
-- ============================================================
create table profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  name text not null default '',
  is_admin boolean not null default false,
  created_at timestamptz not null default now()
);

-- auto-create a profile row whenever a new auth user signs up
create function handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, name)
  values (new.id, coalesce(new.raw_user_meta_data ->> 'name', ''));
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function handle_new_user();

-- helper used by RLS policies to check admin status without recursive RLS
create function is_admin()
returns boolean
language sql
security definer
stable
set search_path = public
as $$
  select coalesce((select p.is_admin from public.profiles p where p.id = auth.uid()), false);
$$;

-- prevent non-admins from granting themselves admin rights
create function prevent_is_admin_self_escalation()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  -- auth.uid() is null when there is no PostgREST-authenticated caller
  -- (SQL editor, service role, migrations) - only guard the app-facing path.
  if new.is_admin is distinct from old.is_admin
     and auth.uid() is not null
     and not is_admin() then
    raise exception 'only admins can change is_admin';
  end if;
  return new;
end;
$$;

create trigger profiles_guard_is_admin
  before update on profiles
  for each row execute function prevent_is_admin_self_escalation();

-- ============================================================
-- artists
-- ============================================================
create table artists (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  debut_date date,
  agency text,
  type artist_type not null,
  created_at timestamptz not null default now()
);

-- group -> member links (both ends reference artists)
create table group_members (
  id uuid primary key default gen_random_uuid(),
  group_id uuid not null references artists (id) on delete cascade,
  member_id uuid not null references artists (id) on delete cascade,
  created_at timestamptz not null default now(),
  unique (group_id, member_id),
  check (group_id <> member_id)
);

create index group_members_group_id_idx on group_members (group_id);
create index group_members_member_id_idx on group_members (member_id);

-- ============================================================
-- albums
-- ============================================================
create table albums (
  id uuid primary key default gen_random_uuid(),
  artist_id uuid not null references artists (id) on delete cascade,
  title text not null,
  album_type text not null, -- 정규/리패키지/미니/싱글/OST 등 (자유 입력)
  album_number integer, -- 1집, 2집, ... (싱글/OST 등은 null 가능)
  release_date date,
  cover_image_url text,
  agency text,
  distributor text,
  country text,
  created_at timestamptz not null default now()
);

create index albums_artist_id_idx on albums (artist_id);

-- ============================================================
-- songs
-- ============================================================
create table songs (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  lyrics text,
  song_key text, -- 조성 (예: C Major, A Minor)
  bpm smallint,
  genre text, -- 댄스, R&B/Soul, 발라드, 랩/힙합, 일렉트로니카, J-POP 등 (자유 입력)
  season song_season,
  -- 노래 분류표 좌표: 대칭 척도, 양수/음수로 각 축의 양 극단을 표현
  refreshing_dark_score smallint check (refreshing_dark_score between -50 and 50), -- 청량(+) ~ 다크(-)
  exciting_wistful_score smallint check (exciting_wistful_score between -50 and 50), -- 신남(+) ~ 아련(-)
  created_at timestamptz not null default now()
);

-- ============================================================
-- album_tracks (album <-> song, with track order and title flag)
-- ============================================================
create table album_tracks (
  id uuid primary key default gen_random_uuid(),
  album_id uuid not null references albums (id) on delete cascade,
  song_id uuid not null references songs (id) on delete cascade,
  track_number integer not null,
  is_title boolean not null default false,
  unique (album_id, track_number),
  unique (album_id, song_id)
);

create index album_tracks_album_id_idx on album_tracks (album_id);
create index album_tracks_song_id_idx on album_tracks (song_id);

-- ============================================================
-- lyricists / composers (song <-> artist, with credit order)
-- ============================================================
create table lyricists (
  id uuid primary key default gen_random_uuid(),
  song_id uuid not null references songs (id) on delete cascade,
  artist_id uuid not null references artists (id) on delete cascade,
  credit_order integer not null default 1,
  unique (song_id, artist_id)
);

create index lyricists_song_id_idx on lyricists (song_id);
create index lyricists_artist_id_idx on lyricists (artist_id);

create table composers (
  id uuid primary key default gen_random_uuid(),
  song_id uuid not null references songs (id) on delete cascade,
  artist_id uuid not null references artists (id) on delete cascade,
  credit_order integer not null default 1,
  unique (song_id, artist_id)
);

create index composers_song_id_idx on composers (song_id);
create index composers_artist_id_idx on composers (artist_id);

-- ============================================================
-- favorites (per user)
-- ============================================================
create table album_favorites (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references profiles (id) on delete cascade,
  album_id uuid not null references albums (id) on delete cascade,
  created_at timestamptz not null default now(),
  unique (user_id, album_id)
);

create index album_favorites_user_id_idx on album_favorites (user_id);

create table song_favorites (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references profiles (id) on delete cascade,
  song_id uuid not null references songs (id) on delete cascade,
  created_at timestamptz not null default now(),
  unique (user_id, song_id)
);

create index song_favorites_user_id_idx on song_favorites (user_id);

-- ============================================================
-- Row Level Security
-- ============================================================
alter table profiles enable row level security;
alter table artists enable row level security;
alter table group_members enable row level security;
alter table albums enable row level security;
alter table songs enable row level security;
alter table album_tracks enable row level security;
alter table lyricists enable row level security;
alter table composers enable row level security;
alter table album_favorites enable row level security;
alter table song_favorites enable row level security;

-- profiles: users manage their own row; admins can see/manage all
create policy profiles_select on profiles
  for select using (auth.uid() = id or is_admin());

create policy profiles_update on profiles
  for update using (auth.uid() = id or is_admin());

-- content tables: public read, admin-only write
create policy artists_select on artists for select using (true);
create policy artists_write on artists for insert with check (is_admin());
create policy artists_modify on artists for update using (is_admin());
create policy artists_delete on artists for delete using (is_admin());

create policy group_members_select on group_members for select using (true);
create policy group_members_write on group_members for insert with check (is_admin());
create policy group_members_modify on group_members for update using (is_admin());
create policy group_members_delete on group_members for delete using (is_admin());

create policy albums_select on albums for select using (true);
create policy albums_write on albums for insert with check (is_admin());
create policy albums_modify on albums for update using (is_admin());
create policy albums_delete on albums for delete using (is_admin());

create policy songs_select on songs for select using (true);
create policy songs_write on songs for insert with check (is_admin());
create policy songs_modify on songs for update using (is_admin());
create policy songs_delete on songs for delete using (is_admin());

create policy album_tracks_select on album_tracks for select using (true);
create policy album_tracks_write on album_tracks for insert with check (is_admin());
create policy album_tracks_modify on album_tracks for update using (is_admin());
create policy album_tracks_delete on album_tracks for delete using (is_admin());

create policy lyricists_select on lyricists for select using (true);
create policy lyricists_write on lyricists for insert with check (is_admin());
create policy lyricists_modify on lyricists for update using (is_admin());
create policy lyricists_delete on lyricists for delete using (is_admin());

create policy composers_select on composers for select using (true);
create policy composers_write on composers for insert with check (is_admin());
create policy composers_modify on composers for update using (is_admin());
create policy composers_delete on composers for delete using (is_admin());

-- favorites: users manage only their own rows
create policy album_favorites_select on album_favorites for select using (auth.uid() = user_id);
create policy album_favorites_insert on album_favorites for insert with check (auth.uid() = user_id);
create policy album_favorites_delete on album_favorites for delete using (auth.uid() = user_id);

create policy song_favorites_select on song_favorites for select using (auth.uid() = user_id);
create policy song_favorites_insert on song_favorites for insert with check (auth.uid() = user_id);
create policy song_favorites_delete on song_favorites for delete using (auth.uid() = user_id);
