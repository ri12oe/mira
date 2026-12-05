-- Pattern insights (taker_insights): spots a drift, a missed day and a streak,
-- doesn't claim a drift without enough days, uses the person's own time zone,
-- and only answers for your own people. Rolled back at the end.
-- Run: npx supabase db query --linked -f supabase/tests/insights-check.sql
-- Prints ALL CHECKS PASSED, or an error naming the failed check (N1-N8).
--
-- Every date is counted back from today, so this never goes stale.
--
-- People (account A unless noted):
--   Lin   Chicago, usually 9:10, lately 9:50          → 'later'
--   Eve   Chicago, usually 9:50, lately 9:10          → 'earlier'
--   Mo    Chicago, steady 8:10, one missed day 3 days ago → 'missed'
--   Pip   Chicago, only 3 days answered               → 'streak' (no drift claim)
--   Lee   Los Angeles, steady 9:10 LA time           → usual_minute 550
--   Kit   paused 2 days (skipped) between answered days → streak not broken
--   Zed   account B's person

begin;

-- Adds one past scheduled check-in. p_minute is the answer time (minutes after
-- midnight, the person's own time); null with 'missed' / 'skipped'.
create function pg_temp.add_day(p_taker uuid, p_tz text, p_days_ago int, p_status text, p_minute int)
returns void language plpgsql as $$
declare
  d date := (now() at time zone p_tz)::date - p_days_ago;
  s timestamptz := (d + interval '9 hours') at time zone p_tz;
  e timestamptz := (d + interval '11 hours') at time zone p_tz;
  answered timestamptz := case when p_minute is not null
    then (d + make_interval(mins => p_minute)) at time zone p_tz end;
begin
  insert into public.check_ins (taker_id, kind, local_date, window_starts_at, window_ends_at,
                                alert_at, status, responded_at, responded_via)
  values (p_taker, 'scheduled', d, s, e, e + interval '30 minutes',
          p_status::public.check_in_status, answered,
          case when answered is not null then 'text'::public.check_in_method end);
end;
$$;

do $$
declare
  a uuid := gen_random_uuid(); b uuid := gen_random_uuid();
  lin uuid := gen_random_uuid(); eve uuid := gen_random_uuid(); mo uuid := gen_random_uuid();
  pip uuid := gen_random_uuid(); lee uuid := gen_random_uuid(); kit uuid := gen_random_uuid();
  zed uuid := gen_random_uuid();
  chi text := 'America/Chicago'; la text := 'America/Los_Angeles';
  i int; r jsonb; msg text;
begin
  insert into auth.users (id, phone, aud, role) values
    (a, '13175550801', 'authenticated', 'authenticated'),
    (b, '13175550802', 'authenticated', 'authenticated');
  -- paused so the real scheduler never makes a check-in for them today
  insert into public.takers (id, caregiver_id, first_name, phone, time_zone, status, joined_at, paused) values
    (lin, a, 'Lin', '+13175550811', chi, 'active', now() - interval '60 days', true),
    (eve, a, 'Eve', '+13175550812', chi, 'active', now() - interval '60 days', true),
    (mo,  a, 'Mo',  '+13175550813', chi, 'active', now() - interval '60 days', true),
    (pip, a, 'Pip', '+13175550814', chi, 'active', now() - interval '60 days', true),
    (lee, a, 'Lee', '+13175550815', la,  'active', now() - interval '60 days', true),
    (kit, a, 'Kit', '+13175550816', chi, 'active', now() - interval '60 days', true),
    (zed, b, 'Zed', '+13175550817', chi, 'active', now() - interval '60 days', true);

  for i in 1..30 loop
    perform pg_temp.add_day(lin, chi, i, 'on_time', case when i <= 7 then 590 else 550 end);
    perform pg_temp.add_day(eve, chi, i, 'on_time', case when i <= 7 then 550 else 590 end);
    perform pg_temp.add_day(lee, la, i, 'on_time', 550);
    if i = 3 then
      perform pg_temp.add_day(mo, chi, i, 'missed', null);
    else
      perform pg_temp.add_day(mo, chi, i, 'on_time', 490);
    end if;
  end loop;
  for i in 1..3 loop
    perform pg_temp.add_day(pip, chi, i, 'on_time', 560);
  end loop;
  -- Kit: missed 6 days ago, answered 5 and 4, paused 3 and 2, answered 1
  perform pg_temp.add_day(kit, chi, 6, 'missed', null);
  perform pg_temp.add_day(kit, chi, 5, 'on_time', 560);
  perform pg_temp.add_day(kit, chi, 4, 'late', 670);
  perform pg_temp.add_day(kit, chi, 3, 'skipped', null);
  perform pg_temp.add_day(kit, chi, 2, 'skipped', null);
  perform pg_temp.add_day(kit, chi, 1, 'on_time', 560);

  perform set_config('request.jwt.claims', json_build_object('sub', a, 'role', 'authenticated')::text, true);
  set local role authenticated;

  -- N1 later: usually 9:10, lately 9:50
  r := public.taker_insights(lin);
  assert r ->> 'kind' = 'later', format('N1 expected later, got %s', r);
  assert (r ->> 'usual_minute')::int = 550 and (r ->> 'recent_minute')::int = 590
     and (r ->> 'shift_minutes')::int = 40, format('N1 wrong times: %s', r);

  -- N2 earlier
  r := public.taker_insights(eve);
  assert r ->> 'kind' = 'earlier' and (r ->> 'shift_minutes')::int = -40, format('N2 expected earlier -40, got %s', r);

  -- N3 a missed day this week comes first
  r := public.taker_insights(mo);
  assert r ->> 'kind' = 'missed' and (r ->> 'missed_this_week')::int = 1, format('N3 expected missed, got %s', r);
  assert (r ->> 'streak')::int = 2, format('N3 streak should restart after the missed day, got %s', r);

  -- N4 too few days: no drift claimed, falls back to the streak
  r := public.taker_insights(pip);
  assert r ->> 'kind' = 'streak' and r -> 'shift_minutes' = 'null'::jsonb, format('N4 expected streak with no shift, got %s', r);

  -- N5 the person's own time zone: 9:10 in Los Angeles is 550, not Chicago's 670
  r := public.taker_insights(lee);
  assert (r ->> 'usual_minute')::int = 550, format('N5 expected 550 (LA time), got %s', r);
  assert r ->> 'kind' = 'streak' and (r ->> 'streak')::int = 30, format('N5 expected a 30-day streak, got %s', r);

  -- N6 paused days don't break a streak (5, 4 and 1 days ago = 3);
  --    and the missed day 6 days ago still counts as this week
  r := public.taker_insights(kit);
  assert (r ->> 'streak')::int = 3, format('N6 expected streak 3 across paused days, got %s', r);
  assert r ->> 'kind' = 'missed', format('N6 missed 6 days ago is this week, got %s', r);

  -- N7 the chart: 14 days, oldest first, today last
  r := public.taker_insights(lin);
  assert jsonb_array_length(r -> 'days') = 14, format('N7 expected 14 days, got %s', jsonb_array_length(r -> 'days'));
  assert (r -> 'days' -> 13 ->> 'date')::date = (now() at time zone chi)::date, 'N7 last day must be today';
  assert (r -> 'days' -> 12 ->> 'minute')::int = 590, format('N7 yesterday should be 590, got %s', r -> 'days' -> 12);

  -- N8 someone else's person: refused
  begin
    perform public.taker_insights(zed);
    msg := 'no error';
  exception when others then
    msg := sqlerrm;
  end;
  assert msg = 'not_found', format('N8 A must not read B''s person, got %s', msg);

  reset role;
end;
$$;

select 'ALL CHECKS PASSED' as result;

rollback;
