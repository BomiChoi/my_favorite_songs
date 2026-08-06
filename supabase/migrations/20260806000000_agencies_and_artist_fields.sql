-- Adds artist demographic fields (gender, birth date, real name) and
-- normalizes "agency" into a proper agencies table, replacing the free-text
-- artists.agency / albums.agency columns with agency_id foreign keys.

-- ============================================================
-- artist_gender enum + new artist columns
-- ============================================================
create type artist_gender as enum ('male', 'female', 'other');

alter table artists
  add column gender artist_gender,
  add column birth_date date,
  add column real_name text;

-- ============================================================
-- agencies table
-- ============================================================
create table agencies (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  ceo text,
  founded_date date,
  created_at timestamptz not null default now()
);

alter table agencies enable row level security;

create policy agencies_select on agencies for select using (true);
create policy agencies_write on agencies for insert with check (is_admin());
create policy agencies_modify on agencies for update using (is_admin());
create policy agencies_delete on agencies for delete using (is_admin());

-- ============================================================
-- Backfill agencies from existing free-text values, then swap
-- artists.agency / albums.agency for agency_id foreign keys.
-- ============================================================
insert into agencies (name)
select distinct trim(agency) from artists where agency is not null and trim(agency) <> ''
union
select distinct trim(agency) from albums where agency is not null and trim(agency) <> ''
on conflict (name) do nothing;

alter table artists add column agency_id uuid references agencies (id) on delete set null;
alter table albums add column agency_id uuid references agencies (id) on delete set null;

update artists set agency_id = agencies.id
  from agencies where trim(artists.agency) = agencies.name;
update albums set agency_id = agencies.id
  from agencies where trim(albums.agency) = agencies.name;

alter table artists drop column agency;
alter table albums drop column agency;

create index artists_agency_id_idx on artists (agency_id);
create index albums_agency_id_idx on albums (agency_id);
