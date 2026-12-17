create extension if not exists pgcrypto;

create table if not exists public.activities (
  id uuid primary key default gen_random_uuid(),
  title_zh text not null,
  title_en text,
  eyebrow_zh text,
  eyebrow_en text,
  description_zh text,
  description_en text,
  category text not null default 'event'
    check (category in ('event', 'course', 'workshop', 'reading', 'community')),
  tags text[] not null default '{}',
  tags_en text[] not null default '{}',
  format text not null default 'offline'
    check (format in ('online', 'offline', 'hybrid')),
  schedule_type text not null default 'single'
    check (schedule_type in ('single', 'multiple', 'recurring')),
  start_date date,
  end_date date,
  start_time time,
  end_time time,
  timezone text not null default 'Australia/Melbourne',
  schedule_text_zh text,
  schedule_text_en text,
  location_name_zh text,
  location_name_en text,
  address_zh text,
  address_en text,
  online_url text,
  registration_url text,
  poster_path text,
  poster_path_en text,
  use_same_poster boolean not null default true,
  is_published boolean not null default false,
  published_at timestamptz,
  created_by uuid references auth.users(id) on delete set null default auth.uid(),
  updated_by uuid references auth.users(id) on delete set null default auth.uid(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint activities_title_zh_length check (char_length(title_zh) between 1 and 200),
  constraint activities_title_en_length check (char_length(coalesce(title_en, '')) <= 200),
  constraint activities_description_zh_length check (char_length(coalesce(description_zh, '')) <= 4000),
  constraint activities_description_en_length check (char_length(coalesce(description_en, '')) <= 4000),
  constraint activities_date_order check (end_date is null or start_date is null or end_date >= start_date),
  constraint activities_time_order check (end_time is null or start_time is null or end_time > start_time)
);

alter table public.activities
  add column if not exists tags_en text[] not null default '{}';

alter table public.activities
  add column if not exists poster_path_en text,
  add column if not exists use_same_poster boolean not null default true;

-- Remove fields retired from the activity workflow. Poster alternative text
-- now falls back to the localized title; activity phase is derived from time.
alter table public.activities
  drop column if exists poster_alt_zh,
  drop column if exists poster_alt_en,
  drop column if exists is_featured,
  drop column if exists sort_order;

drop index if exists public.activities_public_listing_idx;
create index activities_public_listing_idx
  on public.activities (is_published, start_date desc);
create index if not exists activities_created_at_idx
  on public.activities (created_at desc);

create or replace function public.set_activity_audit_fields()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
begin
  new.updated_at = now();
  new.updated_by = auth.uid();
  if new.is_published and new.published_at is null then
    new.published_at = now();
  end if;
  return new;
end;
$$;

drop trigger if exists set_activity_audit_fields on public.activities;
create trigger set_activity_audit_fields
before insert or update on public.activities
for each row execute function public.set_activity_audit_fields();

alter table public.activities enable row level security;

revoke all on table public.activities from anon, authenticated;
grant select on table public.activities to anon, authenticated;
grant insert, update on table public.activities to authenticated;

drop policy if exists "Published activities are public" on public.activities;
create policy "Published activities are public"
on public.activities
for select
to anon, authenticated
using (is_published = true);

drop policy if exists "Site admins can read all activities" on public.activities;
create policy "Site admins can read all activities"
on public.activities
for select
to authenticated
using ((select auth.jwt() -> 'app_metadata' ->> 'role') = 'site_admin');

drop policy if exists "Site admins can create activities" on public.activities;
create policy "Site admins can create activities"
on public.activities
for insert
to authenticated
with check ((select auth.jwt() -> 'app_metadata' ->> 'role') = 'site_admin');

drop policy if exists "Site admins can update activities" on public.activities;
create policy "Site admins can update activities"
on public.activities
for update
to authenticated
using ((select auth.jwt() -> 'app_metadata' ->> 'role') = 'site_admin')
with check ((select auth.jwt() -> 'app_metadata' ->> 'role') = 'site_admin');

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'activity-posters',
  'activity-posters',
  true,
  8388608,
  array['image/webp', 'image/png', 'image/jpeg']
)
on conflict (id) do update set
  public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "Site admins can upload activity posters" on storage.objects;
create policy "Site admins can upload activity posters"
on storage.objects
for insert
to authenticated
with check (
  bucket_id = 'activity-posters'
  and (select auth.jwt() -> 'app_metadata' ->> 'role') = 'site_admin'
);

drop policy if exists "Site admins can update activity posters" on storage.objects;
create policy "Site admins can update activity posters"
on storage.objects
for update
to authenticated
using (
  bucket_id = 'activity-posters'
  and (select auth.jwt() -> 'app_metadata' ->> 'role') = 'site_admin'
)
with check (
  bucket_id = 'activity-posters'
  and (select auth.jwt() -> 'app_metadata' ->> 'role') = 'site_admin'
);

drop policy if exists "Site admins can remove replaced activity posters" on storage.objects;
create policy "Site admins can remove replaced activity posters"
on storage.objects
for delete
to authenticated
using (
  bucket_id = 'activity-posters'
  and (select auth.jwt() -> 'app_metadata' ->> 'role') = 'site_admin'
);

comment on table public.activities is
  'CMETA events and courses. Records are unpublished instead of physically deleted.';

-- Initial website activities. IDs are generated by the table default and
-- poster_path intentionally remains null until a poster is uploaded in admin.

insert into public.activities (
  title_zh, title_en, eyebrow_zh, eyebrow_en, description_zh, description_en,
  category, tags, tags_en, format, schedule_type, start_time, end_time,
  schedule_text_zh, schedule_text_en, location_name_zh, location_name_en,
  is_published
)
select
  '跟吴医生读《饮食滋味》',
  'Reading The Flavours of Food with Dr Wu',
  '共读 · 茶点 · 健康交流',
  'Reading · Tea · Health conversations',
  '以《饮食滋味》为线索，共读中医饮食智慧，在轻松的茶点交流中讨论健康问题，并提供健康咨询与义诊。',
  'A relaxed weekly reading circle exploring Chinese dietary wisdom, with tea, conversation, health consultation and community care.',
  'reading', array['共读', '健康交流', '每周活动'], array['Reading', 'Health conversations', 'Weekly event'], 'hybrid', 'recurring',
  '18:30', '19:30', '每周六 18:30–19:30', 'Every Saturday, 6:30–7:30 pm',
  '线上 Zoom / 线下听雨静心小院', 'Online via Zoom / in person at Ting Yu Studio',
  true
where not exists (
  select 1 from public.activities where title_zh = '跟吴医生读《饮食滋味》'
);

insert into public.activities (
  title_zh, title_en, eyebrow_zh, eyebrow_en, description_zh, description_en,
  category, tags, tags_en, format, schedule_type, start_date, end_date, schedule_text_zh, schedule_text_en,
  location_name_zh, location_name_en, is_published
)
select
  '中医大健康公益活动',
  'Chinese Medicine Health Workshop',
  '公益系列课程',
  'Free community series',
  '围绕睡眠、健康管理、饮食养生与个人疗愈，通过四场主题课程分享实用的中医健康知识。可选择参加一场或多场。',
  'Four practical sessions exploring sleep, health management, food therapy and personal wellness. Join one session or follow the whole series.',
  'community', array['公益', '中医健康', '系列课程'], array['Community', 'Chinese medicine', 'Course series'], 'offline', 'multiple',
  '2026-08-30', '2026-11-29',
  '8月30日、9月27日、10月18日、11月29日', '30 Aug, 27 Sep, 18 Oct & 29 Nov',
  'Point Cook Community Learning Centre', 'Point Cook Community Learning Centre',
  true
where not exists (
  select 1 from public.activities where title_zh = '中医大健康公益活动'
);

insert into public.activities (
  title_zh, title_en, description_zh, description_en, category, tags, tags_en, format,
  schedule_type, start_date, end_date, schedule_text_zh, schedule_text_en, location_name_zh,
  location_name_en, is_published
)
select
  seed.title_zh, seed.title_en, seed.description_zh, seed.description_en,
  'event', array['养生'], array['Wellness'], 'offline', 'single', seed.activity_date, seed.activity_date,
  seed.schedule_zh, seed.schedule_en, seed.location_name, seed.location_name,
  true
from (values
  (
    '秋季养生讲座与交流会',
    'Autumn Wellness Talk & Gathering',
    '静坐与八段锦、秋季养生讲座，以及中医义诊和现场交流。',
    'Meditation, Baduanjin, seasonal wellbeing insights and a community Chinese medicine consultation.',
    date '2026-03-22', '3月22日', '22 March', 'Balwyn'
  ),
  (
    '五月养生 · 草木有方',
    'May Wellness · Herbal Wisdom',
    '认识草木真味，体验刮痧理气，并以药茶调和身心。',
    'Discover traditional herbs, experience gua sha and explore balancing herbal teas.',
    date '2026-05-24', '5月24日', '24 May', 'Balwyn'
  ),
  (
    '六月养生 · 艾暖身心',
    'June Wellness · The Warmth of Moxa',
    '从辨识艾草到基础穴位与居家艾灸，感受传统艾灸养生。',
    'An introduction to moxa, foundational acupoints and practical moxibustion at home.',
    date '2026-06-28', '6月28日', '28 June', 'Mount Waverley'
  ),
  (
    '合香疗愈与定制中药香囊',
    'Healing Incense & Herbal Sachets',
    '认识草本香气，亲手制作合香手串与个人定制中药香囊。',
    'Explore botanical aromas and handcraft a personal incense bracelet and herbal sachet.',
    date '2026-07-26', '7月26日', '26 July', 'Oakleigh South'
  )
) as seed(
  title_zh, title_en, description_zh, description_en,
  activity_date, schedule_zh, schedule_en, location_name
)
where not exists (
  select 1 from public.activities existing where existing.title_zh = seed.title_zh
);

-- Normalize existing rows if this SQL is rerun after an earlier version.
update public.activities
set tags = array_remove(tags, '往期活动')
where '往期活动' = any(tags);

update public.activities
set tags_en = case title_zh
  when '跟吴医生读《饮食滋味》' then array['Reading', 'Health conversations', 'Weekly event']
  when '中医大健康公益活动' then array['Community', 'Chinese medicine', 'Course series']
  else array['Wellness']
end
where title_zh in (
  '跟吴医生读《饮食滋味》',
  '中医大健康公益活动',
  '秋季养生讲座与交流会',
  '五月养生 · 草木有方',
  '六月养生 · 艾暖身心',
  '合香疗愈与定制中药香囊'
)
  and cardinality(tags_en) = 0;

update public.activities
set start_date = '2026-08-30', end_date = '2026-11-29'
where title_zh = '中医大健康公益活动'
  and (start_date is null or end_date is null);

update public.activities activity
set start_date = seed.activity_date, end_date = seed.activity_date
from (values
  ('秋季养生讲座与交流会', date '2026-03-22'),
  ('五月养生 · 草木有方', date '2026-05-24'),
  ('六月养生 · 艾暖身心', date '2026-06-28'),
  ('合香疗愈与定制中药香囊', date '2026-07-26')
) as seed(title_zh, activity_date)
where activity.title_zh = seed.title_zh
  and activity.start_date is null;
