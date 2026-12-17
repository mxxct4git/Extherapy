create index if not exists activities_public_updated_at_idx
  on public.activities (is_published, updated_at desc);
