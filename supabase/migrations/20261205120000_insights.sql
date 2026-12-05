-- Pattern insights: "Mira noticed…" on the caregiver's Home.
--
-- taker_insights(taker) looks at one of your own people's past check-ins and
-- returns the single most useful thing to say about them, plus the numbers
-- behind it and the last 14 days for a small chart. It only uses WHEN check-ins
-- happened (already shown in History), never message contents (privacy promise).
--
-- The insight, most important first:
--   'missed'   they missed at least one check-in in the last 7 days
--   'later'    lately they check in 30+ minutes later than usual
--   'earlier'  lately they check in 30+ minutes earlier than usual
--   'streak'   N days in a row checked in (3 or more)
--   'on_time'  on time X of the last Y days (at least 7 days counted)
--   null       nothing worth saying yet (new, or not joined)
--
-- "Usual" is the median check-in time 8-35 days ago; "lately" is the median of
-- the last 7 days (today included once they've answered). The median is the
-- middle value, so one odd day doesn't move it. A drift is only claimed with
-- at least 4 recent and 7 earlier answered days. Times are minutes after
-- midnight in the person's OWN time zone (540 = 9:00 AM), like everywhere else.
-- Only scheduled check-ins count (not "Check in now"). Paused (skipped) days
-- don't count and don't break a streak.

create function public.taker_insights(p_taker_id uuid)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_taker public.takers%rowtype;
  v_today date;
  r record;
  v_shift int;
  v_kind text;
begin
  select * into v_taker
  from public.takers
  where id = p_taker_id and caregiver_id = auth.uid();
  if not found then raise exception 'not_found'; end if;

  v_today := (now() at time zone v_taker.time_zone)::date;

  with days as (
    -- The days that count: past days, plus today once they've answered
    select c.local_date,
           c.status::text as status,
           case when c.responded_at is not null then
             (extract(hour from c.responded_at at time zone v_taker.time_zone) * 60
              + extract(minute from c.responded_at at time zone v_taker.time_zone))::int
           end as minute
    from public.check_ins c
    where c.taker_id = p_taker_id
      and c.kind = 'scheduled'
      and c.local_date > v_today - 366
      and (c.local_date < v_today or c.status in ('on_time', 'late'))
  ),
  last_missed as (
    select max(local_date) as day from days where status = 'missed'
  )
  select
    -- usual (8-35 days ago) vs lately (last 7 days), answered days only
    (select percentile_cont(0.5) within group (order by minute) from days
      where minute is not null and local_date between v_today - 35 and v_today - 8) as usual,
    (select count(*) from days
      where minute is not null and local_date between v_today - 35 and v_today - 8) as usual_n,
    (select percentile_cont(0.5) within group (order by minute) from days
      where minute is not null and local_date > v_today - 8) as recent,
    (select count(*) from days
      where minute is not null and local_date > v_today - 8) as recent_n,
    (select count(*) from days
      where status = 'missed' and local_date > v_today - 8) as missed,
    -- answered days since the last missed one
    (select count(*) from days, last_missed
      where status in ('on_time', 'late')
        and (last_missed.day is null or local_date > last_missed.day)) as streak,
    (select count(*) from days
      where status = 'on_time' and local_date > v_today - 29) as on_time,
    (select count(*) from days
      where status in ('on_time', 'late', 'missed') and local_date > v_today - 29) as counted,
    -- the last 14 days, oldest first, for the chart. status is null on days
    -- that aren't one of their days (or before they joined).
    (select jsonb_agg(
              jsonb_build_object('date', g.day::date, 'status', d.status, 'minute', d.minute)
              order by g.day)
      from generate_series(v_today - 13, v_today, interval '1 day') as g (day)
      left join days d on d.local_date = g.day::date) as chart
  into r;

  if r.usual_n >= 7 and r.recent_n >= 4 then
    v_shift := round(r.recent - r.usual)::int;
  end if;

  v_kind := case
    when v_taker.status <> 'active' then null
    when r.missed > 0 then 'missed'
    when v_shift >= 30 then 'later'
    when v_shift <= -30 then 'earlier'
    when r.streak >= 3 then 'streak'
    when r.counted >= 7 then 'on_time'
  end;

  return jsonb_build_object(
    'kind', v_kind,
    'usual_minute', round(r.usual)::int,
    'recent_minute', round(r.recent)::int,
    'shift_minutes', v_shift,
    'missed_this_week', r.missed,
    'streak', r.streak,
    'on_time_days', r.on_time,
    'counted_days', r.counted,
    'days', coalesce(r.chart, '[]'::jsonb)
  );
end;
$$;

revoke execute on function public.taker_insights(uuid) from public, anon;
grant execute on function public.taker_insights(uuid) to authenticated;
