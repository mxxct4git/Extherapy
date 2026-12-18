create extension if not exists citext;

create table public.admin_profiles (
  user_id uuid primary key references auth.users(id) on delete cascade,
  username citext not null unique,
  display_name text not null,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.admin_profiles enable row level security;

revoke all on table public.admin_profiles from anon;
grant select on table public.admin_profiles to authenticated;

drop policy if exists "Admins can read their own profile" on public.admin_profiles;
create policy "Admins can read their own profile"
on public.admin_profiles
for select
to authenticated
using (
  user_id = (select auth.uid())
  and (select auth.jwt() -> 'app_metadata' ->> 'role') = 'site_admin'
);

-- Migrate existing membership policies to the single site_admin role.
drop policy if exists "Membership admins can read applications" on public.membership_applications;
drop policy if exists "Site admins can read applications" on public.membership_applications;
create policy "Site admins can read applications"
on public.membership_applications
for select
to authenticated
using ((select auth.jwt() -> 'app_metadata' ->> 'role') = 'site_admin');

drop policy if exists "Membership admins can update applications" on public.membership_applications;
drop policy if exists "Site admins can update applications" on public.membership_applications;
create policy "Site admins can update applications"
on public.membership_applications
for update
to authenticated
using ((select auth.jwt() -> 'app_metadata' ->> 'role') = 'site_admin')
with check ((select auth.jwt() -> 'app_metadata' ->> 'role') = 'site_admin');
