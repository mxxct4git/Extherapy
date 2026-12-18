-- 已有数据库升级。先备份 public.activities 并部署新版前端，再整段执行。
-- 请确认要展示的日期和时间已写入日程说明。脚本不会根据旧字段猜测或改写文案。
-- 本脚本可重复执行。若检查失败，请按提示补齐记录后重新执行。

begin;
set local lock_timeout = '5s';

-- Prevent edits between validation and the schema change, including unpublished rows.
lock table public.activities in access exclusive mode;

do $$
declare
  incomplete text;
begin
  select string_agg(
    format('%s (%s) — %s', title_zh, id, concat_ws('、',
      case when coalesce(schedule_text_zh, '') !~ '[^[:space:]]' then '缺少中文日程' end,
      case when schedule_type <> 'recurring' and end_date is null then '缺少结束日期' end
    )), E'\n' order by title_zh, id
  )
  into incomplete
  from public.activities
  where coalesce(schedule_text_zh, '') !~ '[^[:space:]]'
     or (schedule_type <> 'recurring' and end_date is null);

  if incomplete is not null then
    raise exception E'以下活动需要补充信息，未删除任何字段。\n%', incomplete
      using hint = '请在后台补齐日程和结束日期。多个场次请填写最后一场的日期。';
  end if;
end;
$$;

drop index if exists public.activities_public_listing_idx;

alter table public.activities
  drop constraint if exists activities_date_order,
  drop constraint if exists activities_time_order,
  drop column if exists start_date,
  drop column if exists start_time,
  drop column if exists end_time;

create index if not exists activities_public_updated_at_idx
  on public.activities (is_published, updated_at desc);

notify pgrst, 'reload schema';
commit;
