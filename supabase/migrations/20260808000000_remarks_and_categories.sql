-- 1. 비고 (remarks) columns on artists / albums / songs
alter table artists add column remarks text;
alter table albums add column remarks text;
alter table songs add column remarks text;

-- 2. categories table (replaces songs.season)
create table categories (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  classification text not null,
  created_at timestamptz not null default now(),
  unique (classification, name)
);

alter table categories enable row level security;

create policy categories_select on categories
  for select using (true);

create policy categories_write on categories
  for insert with check (is_admin());

create policy categories_modify on categories
  for update using (is_admin());

create policy categories_delete on categories
  for delete using (is_admin());

-- seed the existing season values as a "계절" classification
insert into categories (name, classification) values
  ('봄', '계절'),
  ('여름', '계절'),
  ('가을', '계절'),
  ('겨울', '계절');

alter table songs add column category_id uuid references categories (id) on delete set null;

update songs set category_id = categories.id
from categories
where categories.classification = '계절'
  and categories.name = case songs.season
    when 'spring' then '봄'
    when 'summer' then '여름'
    when 'fall' then '가을'
    when 'winter' then '겨울'
  end
  and songs.season is not null;

create index songs_category_id_idx on songs (category_id);

alter table songs drop column season;
drop type song_season;
