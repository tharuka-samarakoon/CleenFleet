-- Keep existing reports, feedback, users and route history when upgrading.
-- A missed collection belongs to the stop at filing time, even if the resident moves.
alter table public.complaints add column pickup_stop_id uuid references public.route_stops(id) on delete set null;

update public.complaints c set pickup_stop_id = r.stop_id
from public.residents r where c.resident_id = r.id and c.type = 'missed'
  and c.route_id = r.route_id and c.address = r.address and c.pickup_stop_id is null;

create index complaints_pickup_day on public.complaints (resident_id, pickup_date, pickup_stop_id)
  where type = 'missed' and status = 'resolved';

create or replace function private.new_complaint() returns trigger language plpgsql security definer set search_path = '' as $$
declare me public.residents;
begin
  select * into me from public.residents where id = auth.uid();
  if me.route_id is null then raise exception 'Set your home first.'; end if;
  if exists (select 1 from unnest(array_append(new.more_photos, new.photo_path)) p where split_part(p, '/', 1) <> auth.uid()::text) then raise exception 'That photo is not yours.'; end if;
  new.resident_id := auth.uid();
  new.route_id := me.route_id;
  if new.type = 'missed' then new.pickup_stop_id := me.stop_id; end if;
  new.council_id := private.route_council(me.route_id);
  new.code := 'RPT-' || to_char(private.today(), 'YYYY') || '-' || lpad(nextval('private.complaint_no')::text, 3, '0');
  new.address := coalesce(nullif(trim(new.address), ''), me.address);
  new.lat := coalesce(new.lat, me.lat); new.lng := coalesce(new.lng, me.lng);
  new.due_at := now() + make_interval(hours => (select sla_hours from public.councils where id = new.council_id));
  perform private.notify(private.admins(new.council_id), 'complaint', jsonb_build_object('code', new.code, 'type', new.type, 'complaint_id', new.id));
  return new;
end $$;

create or replace function public.resident_home() returns jsonb language plpgsql stable security definer set search_path = 'public', 'extensions' as $$
declare me public.residents; st public.route_stops; ro public.routes; tr public.trips; lo public.truck_locations; sc public.schedules;
        lg public.pickup_logs; before int; metres float8; co public.councils; dr public.profiles; tk public.trucks; sg public.sightings; seen timestamptz; recovered_at timestamptz; stale boolean; state text; eta timestamptz; d date := private.today();
begin
  select * into me from residents where id = auth.uid();
  if me.id is null then raise exception 'Not a resident.'; end if;
  if me.stop_id is null then return jsonb_build_object('needs_home', true); end if;
  select * into st from route_stops where id = me.stop_id;
  select * into ro from routes where id = me.route_id;
  select * into co from councils where id = ro.council_id;
  select * into sc from schedules where route_id = ro.id and dow = extract(dow from d);
  select * into tr from trips where route_id = ro.id and trip_date = d order by started_at desc limit 1;
  if tr.id is not null then
    select * into lg from pickup_logs where trip_id = tr.id and stop_id = st.id;
    select * into lo from truck_locations where trip_id = tr.id;
    select greatest(tr.started_at, lo.recorded_at, max(logged_at)) into seen from pickup_logs where trip_id = tr.id;
    select count(*) into before from route_stops s where s.route_id = ro.id and s.seq < st.seq and not exists (select 1 from pickup_logs p where p.trip_id = tr.id and p.stop_id = s.id);
    select * into dr from profiles where id = tr.driver_id;
    select * into tk from trucks where id = tr.truck_id;
    select * into sg from sightings where route_id = ro.id and created_at > now() - interval '30 minutes' order by created_at desc limit 1;
    if lo.trip_id is not null then metres := st_distance(lo.geog, me.geog); end if;
  end if;
  stale := tr.status = 'active' and seen < now() - make_interval(mins => co.stale_min);
  -- Do not change the street's pickup log or anyone else's status.
  select max(c.resolved_at) into recovered_at from public.complaints c
  where c.resident_id = me.id and c.route_id = ro.id and c.pickup_stop_id = st.id
    and c.type = 'missed' and c.pickup_date = d and c.status = 'resolved'
    and (c.waste is null or coalesce(tr.waste, sc.waste) is null or c.waste = coalesce(tr.waste, sc.waste));
  state := case
    when recovered_at is not null then 'collected'
    when lg.id is not null then lg.status::text
    when tr.status = 'active' then case when metres <= co.near_m or before = 0 then 'near' else 'onway' end
    when tr.status = 'completed' then 'missed'
    when sc.id is null then 'none'
    when (now() at time zone 'Asia/Colombo')::time > sc.end_time then 'missed'
    else 'scheduled' end;
  -- About 4 minutes a stop, or 15 km/h when GPS says it is further than that.
  if state in ('onway', 'near') and not stale then
    eta := greatest(now(), coalesce(tr.delay_until, now())) + greatest((before + 1) * interval '4 minutes', coalesce(metres, 0) / 250 * interval '1 minute');
  end if;
  return jsonb_build_object('needs_home', false, 'state', state, 'eta', eta, 'stale', coalesce(stale, false), 'seen_at', seen, 'stops_before', before, 'metres', round(metres),
    'delay', case when tr.status = 'active' and tr.delay_until > now() then jsonb_build_object('until', tr.delay_until, 'reason', tr.delay_reason) end,
    'today', case when sc.id is not null then jsonb_build_object('waste', sc.waste, 'start_time', sc.start_time, 'end_time', sc.end_time) end,
    'trip_id', case when tr.status = 'active' then tr.id end,
    'truck', case when tr.status = 'active' then jsonb_build_object('lat', lo.lat, 'lng', lo.lng, 'code', tk.code, 'plate', tk.plate, 'model', tk.model, 'driver', dr.full_name, 'photo', dr.avatar_path, 'waste', coalesce(tr.waste, sc.waste)) end,
    'started_at', tr.started_at, 'collected_at', coalesce(recovered_at, case when lg.status = 'collected' then lg.logged_at end),
    'sighting', case when sg.id is not null then jsonb_build_object('at', sg.created_at, 'street', (select name from route_stops where id = sg.stop_id)) end,
    'member_no', me.member_no, 'near_m', co.near_m,
    'council', jsonb_build_object('name', co.name, 'district', co.district, 'phone', co.phone, 'email', co.email, 'hours', co.hours, 'sla_hours', co.sla_hours),
    'route', jsonb_build_object('id', ro.id, 'code', ro.code, 'area', ro.area, 'ward', ro.ward, 'zone', ro.zone), 'stop', jsonb_build_object('id', st.id, 'name', st.name, 'seq', st.seq),
    'home', jsonb_build_object('address', me.address, 'lat', me.lat, 'lng', me.lng));
end $$;

create or replace function public.check_in(p_method text, p_photo text default null) returns void language plpgsql security definer set search_path = '' as $$
declare d public.drivers;
begin
  select * into d from public.drivers where id = auth.uid();
  if d.id is null then raise exception 'Not a driver.'; end if;
  if p_photo is not null and split_part(p_photo, '/', 1) <> auth.uid()::text then raise exception 'That photo is not yours.'; end if;
  insert into public.driver_checks (driver_id, council_id, method, photo_path) values (d.id, d.council_id, p_method, p_photo)
  on conflict (driver_id, day) do update set method = excluded.method,
    photo_path = excluded.photo_path, decided_by = null, status = 'waiting', created_at = now()
    where public.driver_checks.status = 'failed';
  if not found then raise exception 'Your check-in has already been submitted today.'; end if;
end $$;

-- Rejecting a check requires a fresh check-in. A stale review must not replace a decision.
create or replace function public.decide_check(p_id uuid, p_ok boolean) returns void language plpgsql security definer set search_path = '' as $$
begin
  update public.driver_checks set status = case when p_ok then 'passed' else 'failed' end,
    decided_by = (select full_name from public.profiles where id = auth.uid())
    where id = p_id and day = private.today() and status = 'waiting' and private.is_editor(council_id);
  if not found then raise exception 'No pending check-in available for review. Refresh the list.'; end if;
end $$;

create or replace function public.start_trip(p_waste public.waste_type default null, p_crew text[] default '{}', p_checks jsonb default '{}', p_photo text default null) returns uuid language plpgsql security definer set search_path = '' as $$
declare r public.routes; t uuid;
begin
  if not exists (select 1 from public.drivers where id = auth.uid() and active) then raise exception 'This driver account is not active.'; end if;
  select * into r from public.routes where driver_id = auth.uid();
  if r.id is null then raise exception 'No route is assigned to you.'; end if;
  if r.truck_id is null then raise exception 'No truck is assigned to you.'; end if;
  if exists (select 1 from public.trucks where id = r.truck_id and status = 'repair') then raise exception 'Your truck is in repair. Call the council.'; end if;
  select id into t from public.trips where route_id = r.id and status = 'active';
  if t is not null then return t; end if;
  -- Starting or resuming duty requires today's decision, including extra shifts.
  perform 1 from public.driver_checks
    where driver_id = auth.uid() and council_id = r.council_id and day = private.today()
      and status = 'passed' for share;
  if not found then raise exception 'Wait for supervisor approval before starting your shift.'; end if;
  -- Ended by mistake? Carry on with today's trip while stops are still waiting.
  select x.id into t from public.trips x where x.route_id = r.id and x.driver_id = auth.uid() and x.trip_date = private.today()
    and x.dropoff_status = 'none'
    and exists (select 1 from public.route_stops s where s.route_id = r.id and not exists (select 1 from public.pickup_logs p where p.trip_id = x.id and p.stop_id = s.id))
    order by x.started_at desc limit 1;
  if t is not null then
    update public.trips set status = 'active', ended_at = null, waste = coalesce(waste, p_waste)
      where id = t and coalesce(waste, p_waste) is not null;
    if not found then raise exception 'Choose a waste type before starting your shift.'; end if;
    return t;
  end if;
  if p_waste is null then
    select waste into p_waste from public.schedules where route_id = r.id and dow = extract(dow from private.today());
  end if;
  if p_waste is null then raise exception 'Choose a waste type before starting your shift.'; end if;
  insert into public.trips (route_id, driver_id, truck_id, waste, crew, checks, truck_photo) values (r.id, auth.uid(), r.truck_id, p_waste, coalesce(p_crew, '{}'), coalesce(p_checks, '{}'), p_photo) returning id into t;
  perform private.notify(private.route_residents(r.id), 'started', jsonb_build_object('route', r.code));
  return t;
end $$;

create or replace function public.handle_complaint(p_id uuid, p_action text, p_route uuid default null, p_reply text default null, p_note text default null, p_start timestamptz default null, p_end timestamptz default null, p_proof boolean default true, p_photo text default null, p_tell boolean default true) returns void language plpgsql security definer set search_path = '' as $$
declare c public.complaints; boss boolean; answer text := nullif(left(trim(p_reply), 300), ''); who text := (select full_name from public.profiles where id = auth.uid());
begin
  select * into c from public.complaints where id = p_id for update;
  boss := private.is_editor(c.council_id);
  if c.id is null or not (boss or (p_action = 'resolve' and c.status = 'assigned' and c.assigned_route = (select id from public.routes where driver_id = auth.uid()))) then raise exception 'You cannot change this report.'; end if;
  if c.status in ('resolved', 'closed') then raise exception 'This report is already closed.'; end if;
  if p_action = 'resolve' and c.slot_start > now() then
    raise exception 'The scheduled pickup has not started yet.';
  end if;
  if p_action = 'resolve' and not boss and c.need_proof and p_photo is null then raise exception 'Add a photo first.'; end if;
  if p_action = 'assign' then
    if private.route_council(p_route) is distinct from c.council_id then raise exception 'Choose a crew.'; end if;
    -- A dispatch without a later slot is explicitly for immediate pickup.
    if p_start is null and p_end is null then
      p_start := now(); p_end := now() + interval '1 hour';
    elsif p_start is null or p_end is null or p_end <= p_start then
      raise exception 'Choose a valid time slot.';
    end if;
    update public.complaints set status = 'assigned', assigned_route = p_route, assigned_at = now(), reply = answer, handled_by = who, crew_note = nullif(left(trim(p_note), 300), ''), slot_start = p_start, slot_end = p_end, need_proof = coalesce(p_proof, true),
      crew_truck = (select t.code from public.trucks t join public.routes r on r.truck_id = t.id where r.id = p_route), crew_driver = (select p.full_name from public.profiles p join public.routes r on r.driver_id = p.id where r.id = p_route) where id = p_id;
    perform private.notify(array(select driver_id from public.routes where id = p_route), 'assigned', jsonb_build_object('code', c.code, 'address', c.address));
  elsif p_action = 'resolve' then update public.complaints set status = 'resolved', resolved_at = now(), confirmed = null, reply = coalesce(answer, reply), proof_path = coalesce(p_photo, proof_path), resolved_by = who where id = p_id;
  elsif p_action = 'close' then
    if answer is null then raise exception 'Tell the resident why.'; end if;
    update public.complaints set status = 'closed', resolved_at = now(), reply = answer, resolved_by = who where id = p_id;
  else raise exception 'Choose what to do.'; end if;
  if p_tell then perform private.notify(array[c.resident_id], case p_action when 'assign' then 'assigned' when 'resolve' then 'resolved' else 'closed' end, jsonb_build_object('code', c.code, 'complaint_id', c.id)); end if;
end $$;
