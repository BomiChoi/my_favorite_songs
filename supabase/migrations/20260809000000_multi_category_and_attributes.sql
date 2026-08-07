-- 1. songs <-> categories becomes many-to-many
create table song_categories (
  id uuid primary key default gen_random_uuid(),
  song_id uuid not null references songs (id) on delete cascade,
  category_id uuid not null references categories (id) on delete cascade,
  unique (song_id, category_id)
);

alter table song_categories enable row level security;

create policy song_categories_select on song_categories
  for select using (true);

create policy song_categories_write on song_categories
  for insert with check (is_admin());

create policy song_categories_modify on song_categories
  for update using (is_admin());

create policy song_categories_delete on song_categories
  for delete using (is_admin());

insert into song_categories (song_id, category_id)
select id, category_id from songs where category_id is not null;

alter table songs drop column category_id;

-- 2. attributes (generic score axes) replace refreshing_dark_score / exciting_wistful_score
create table attributes (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  created_at timestamptz not null default now()
);

alter table attributes enable row level security;

create policy attributes_select on attributes
  for select using (true);

create policy attributes_write on attributes
  for insert with check (is_admin());

create policy attributes_modify on attributes
  for update using (is_admin());

create policy attributes_delete on attributes
  for delete using (is_admin());

create table song_attributes (
  id uuid primary key default gen_random_uuid(),
  song_id uuid not null references songs (id) on delete cascade,
  attribute_id uuid not null references attributes (id) on delete cascade,
  score integer not null check (score >= -50 and score <= 50),
  unique (song_id, attribute_id)
);

alter table song_attributes enable row level security;

create policy song_attributes_select on song_attributes
  for select using (true);

create policy song_attributes_write on song_attributes
  for insert with check (is_admin());

create policy song_attributes_modify on song_attributes
  for update using (is_admin());

create policy song_attributes_delete on song_attributes
  for delete using (is_admin());

insert into attributes (name) values ('청량-다크 점수'), ('신남-아련 점수');

insert into song_attributes (song_id, attribute_id, score)
select id, (select id from attributes where name = '청량-다크 점수'), refreshing_dark_score
from songs where refreshing_dark_score is not null;

insert into song_attributes (song_id, attribute_id, score)
select id, (select id from attributes where name = '신남-아련 점수'), exciting_wistful_score
from songs where exciting_wistful_score is not null;

alter table songs drop column refreshing_dark_score;
alter table songs drop column exciting_wistful_score;
