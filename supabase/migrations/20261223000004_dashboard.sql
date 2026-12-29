-- Totals for the council website. These run as the person asking, so the row policies still apply.
create function public.fleet_today() returns jsonb language sql stable set search_path = 'public' as $$
  select coalesce(jsonb_agg(jsonb_build_object(
    'route_id', r.id, 'code', r.code, 'area', r.area, 'ward', r.ward, 'zone', r.zone, 'truck', tk.code, 'truck_id', tk.id, 'plate', tk.plate, 'model', tk.model, 'driver', p.full_name, 'driver_id', p.id, 'driver_code', dr.code, 'photo', p.avatar_path, 'phone', p.phone,
    'battery', tl.battery, 'accuracy', tl.accuracy, 'weight', t.weight_t, 'ended_at', t.ended_at, 'crew', t.crew, 'status', coalesce(t.status::text, 'none'), 'trip_id', t.id, 'started_at', t.started_at,
    'total', (select count(*) from route_stops s where s.route_id = r.id), 'collected', l.collected, 'missed', l.missed, 'lat', tl.lat, 'lng', tl.lng, 'seen_at', x.seen,
    'stale', coalesce(t.status = 'active' and x.seen < now() - make_interval(mins => co.stale_min), false),
    'delay_until', case when t.delay_until > now() then t.delay_until end, 'delay_reason', case when t.delay_until > now() then t.delay_reason end,
    'waste', coalesce(t.waste, sc.waste), 'start_time', sc.start_time, 'end_time', sc.end_time,
    'late_start', coalesce(t.id is null and (now() at time zone 'Asia/Colombo')::time > sc.start_time + interval '30 minutes', false)) order by r.code), '[]')
  from routes r join councils co on co.id = r.council_id left join drivers dr on dr.id = r.driver_id
  left join trucks tk on tk.id = r.truck_id left join profiles p on p.id = r.driver_id
  left join schedules sc on sc.route_id = r.id and sc.dow = extract(dow from private.today())
  left join lateral (select * from trips where route_id = r.id and (trip_date = private.today() or status = 'active') order by started_at desc limit 1) t on true
  left join truck_locations tl on tl.trip_id = t.id
  left join lateral (select count(*) filter (where status = 'collected') collected, count(*) filter (where status <> 'collected') missed, max(logged_at) last from pickup_logs where trip_id = t.id) l on true
  left join lateral (select greatest(t.started_at, tl.recorded_at, l.last) seen) x on true
  where private.is_admin(r.council_id)
$$;

create function public.council_stats(p_days int default 7, p_ward text default null) returns jsonb language sql stable set search_path = 'public' as $$
  with days as (select d::date d from generate_series(private.today() - (least(greatest(p_days, 1), 92) - 1), private.today(), interval '1 day') d),
  mine as (select id, code, area, ward, zone from routes where private.is_admin(council_id) and (p_ward is null or ward = p_ward)),
  runs as (select t.* from trips t join mine on mine.id = t.route_id where t.trip_date >= (select min(d) from days)),
  logs as (select x.trip_date d, l.route_id, l.status, x.driver_id, x.waste from pickup_logs l join runs x on x.id = l.trip_id),
  seen as (select c.*, (c.created_at at time zone 'Asia/Colombo')::date d from complaints c where private.is_admin(c.council_id) and (p_ward is null or c.route_id in (select id from mine))),
  reps as (select * from seen where d >= (select min(d) from days)), old as (select * from seen where d between (select min(d) from days) - p_days and (select min(d) from days) - 1),
  oldlogs as (select l.status from pickup_logs l join trips t on t.id = l.trip_id join mine on mine.id = t.route_id where t.trip_date between (select min(d) from days) - p_days and (select min(d) from days) - 1),
  spots as (select st.name street, max(r.ward) ward, avg(c.lat) lat, avg(c.lng) lng, count(*) n, count(*) filter (where c.status in ('open', 'assigned')) open from reps c join residents re on re.id = c.resident_id join route_stops st on st.id = re.stop_id join routes r on r.id = st.route_id group by st.name order by count(*) desc, st.name limit 6),
  before as (select (select count(*) from oldlogs where status = 'collected') collected, (select count(*) from oldlogs) visited, (select count(*) from old) reports, (select count(*) from old where type = 'missed') missed,
    (select count(*) from old where status = 'resolved') resolved, (select round((avg(extract(epoch from resolved_at - created_at)) / 3600)::numeric, 1) from old where status = 'resolved') hours)
  select jsonb_build_object(
    'days', (select jsonb_agg(jsonb_build_object('day', d, 'collected', (select count(*) from logs where logs.d = days.d and status = 'collected'), 'skipped', (select count(*) from logs where logs.d = days.d and status = 'skipped'),
      'blocked', (select count(*) from logs where logs.d = days.d and status = 'blocked'), 'reports', (select count(*) from reps where reps.d = days.d)) order by d) from days),
    'routes', (select coalesce(jsonb_agg(jsonb_build_object('id', id, 'code', code, 'area', area, 'ward', ward, 'zone', zone, 'trips', (select count(*) from runs where route_id = mine.id), 'collected', (select count(*) from logs where route_id = mine.id and status = 'collected'),
      'skipped', (select count(*) from logs where route_id = mine.id and status = 'skipped'), 'blocked', (select count(*) from logs where route_id = mine.id and status = 'blocked'),
      'missed_reports', (select count(*) from reps where route_id = mine.id and type = 'missed'), 'reports', (select count(*) from reps where route_id = mine.id)) order by code), '[]') from mine),
    'drivers', (select coalesce(jsonb_agg(jsonb_build_object('id', d.id, 'code', d.code, 'name', p.full_name, 'shifts', (select count(*) from runs where driver_id = d.id), 'collected', (select count(*) from logs where driver_id = d.id and status = 'collected'), 'stops', (select count(*) from logs where driver_id = d.id),
      'on_time', (select count(*) from runs x join schedules s on s.route_id = x.route_id and s.dow = extract(dow from x.trip_date) where x.driver_id = d.id and (x.started_at at time zone 'Asia/Colombo')::time <= s.start_time + interval '30 minutes'),
      'weight', (select coalesce(sum(weight_t), 0) from runs where driver_id = d.id)) order by d.code), '[]') from drivers d join profiles p on p.id = d.id where private.is_admin(d.council_id)),
    'waste', (select coalesce(jsonb_object_agg(waste, w), '{}') from (select waste, sum(weight_t) w from runs where waste is not null and weight_t is not null group by waste) x),
    'hotspots', (select coalesce(jsonb_agg(to_jsonb(spots)), '[]') from spots), 'before', (select to_jsonb(before) from before),
    'reports', (select count(*) from reps), 'resolved', (select count(*) from reps where status = 'resolved'),
    'on_time', (select count(*) from reps where status = 'resolved' and resolved_at <= due_at), 'overdue', (select count(*) from reps where status in ('open', 'assigned') and due_at < now()),
    'hours', (select round((avg(extract(epoch from resolved_at - created_at)) / 3600)::numeric, 1) from reps where status = 'resolved'))
$$;
revoke execute on function public.fleet_today, public.council_stats from public, anon;
grant execute on function public.fleet_today, public.council_stats to authenticated;

