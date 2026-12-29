-- The rules of the service live here, so all three apps behave the same way.
create function private.today() returns date language sql stable set search_path = '' as $$ select (now() at time zone 'Asia/Colombo')::date $$;

create function private.notify(users uuid[], what text, info jsonb default '{}') returns void language sql security definer set search_path = '' as
$$ insert into public.notifications (user_id, kind, data) select distinct u, what, info from unnest(users) u where u is not null $$;
create function private.route_residents(route uuid) returns uuid[] language sql stable security definer set search_path = '' as
$$ select coalesce(array_agg(id), '{}') from public.residents where route_id = route $$;
create function private.admins(council uuid) returns uuid[] language sql stable security definer set search_path = '' as
$$ select coalesce(array_agg(id), '{}') from public.profiles where role = 'admin' and council_id = council $$;

-- New accounts are always residents unless the server created them with a role in app_metadata,
-- which people cannot set for themselves.
create function private.new_user() returns trigger language plpgsql security definer set search_path = '' as $$
declare r public.app_role := coalesce(new.raw_app_meta_data ->> 'role', 'resident')::public.app_role;
        c uuid := (new.raw_app_meta_data ->> 'council_id')::uuid; m jsonb := coalesce(new.raw_user_meta_data, '{}'); s public.route_stops;
begin
  insert into public.profiles (id, role, full_name, phone, council_id, title, email)
  values (new.id, r, left(coalesce(m ->> 'full_name', ''), 80), left(m ->> 'phone', 20), c, case when r = 'admin' then coalesce(new.raw_app_meta_data ->> 'title', 'admin') end, case when r = 'admin' then new.email end);
  if r = 'resident' then
    -- The street chosen while signing up.
    select * into s from public.route_stops where id::text = m ->> 'stop';
    insert into public.residents (id, stop_id, route_id, address, lat, lng)
    values (new.id, s.id, s.route_id, left(coalesce(trim(m ->> 'address'), ''), 120), coalesce(nullif(m ->> 'lat', '')::float8, s.lat), coalesce(nullif(m ->> 'lng', '')::float8, s.lng));
    if s.id is not null then update public.profiles set council_id = (select council_id from public.routes where id = s.route_id) where id = new.id; end if;
  end if;
  if r = 'driver' then insert into public.drivers (id, council_id, code) values (new.id, c, new.raw_app_meta_data ->> 'code'); end if;
  return new;
end $$;
create trigger on_new_user after insert on auth.users for each row execute function private.new_user();

-- Resident ------------------------------------------------------------------
create function public.set_home(p_stop uuid, p_address text, p_lat float8 default null, p_lng float8 default null) returns void language plpgsql security definer set search_path = '' as $$
declare s public.route_stops;
begin
  select * into s from public.route_stops where id = p_stop;
  if s.id is null or private.my_role() is distinct from 'resident' then raise exception 'Choose your street.' using errcode = 'P0001'; end if;
  update public.residents set stop_id = s.id, route_id = s.route_id, address = left(trim(p_address), 120), lat = coalesce(p_lat, s.lat), lng = coalesce(p_lng, s.lng) where id = auth.uid();
  update public.profiles set council_id = private.route_council(s.route_id) where id = auth.uid();
end $$;

-- One answer for the home screen. The arrival time is left out when the truck has been silent for 5 minutes.
create function public.resident_home() returns jsonb language plpgsql stable security definer set search_path = 'public', 'extensions' as $$
declare me public.residents; st public.route_stops; ro public.routes; tr public.trips; lo public.truck_locations; sc public.schedules;
        lg public.pickup_logs; before int; metres float8; co public.councils; dr public.profiles; tk public.trucks; sg public.sightings; seen timestamptz; stale boolean; state text; eta timestamptz; d date := private.today();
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
  state := case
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
    'started_at', tr.started_at, 'collected_at', case when lg.status = 'collected' then lg.logged_at end,
    'sighting', case when sg.id is not null then jsonb_build_object('at', sg.created_at, 'street', (select name from route_stops where id = sg.stop_id)) end,
    'member_no', me.member_no, 'near_m', co.near_m,
    'council', jsonb_build_object('name', co.name, 'district', co.district, 'phone', co.phone, 'email', co.email, 'hours', co.hours, 'sla_hours', co.sla_hours),
    'route', jsonb_build_object('id', ro.id, 'code', ro.code, 'area', ro.area, 'ward', ro.ward, 'zone', ro.zone), 'stop', jsonb_build_object('id', st.id, 'name', st.name, 'seq', st.seq),
    'home', jsonb_build_object('address', me.address, 'lat', me.lat, 'lng', me.lng));
end $$;

create function private.new_complaint() returns trigger language plpgsql security definer set search_path = '' as $$
declare me public.residents;
begin
  select * into me from public.residents where id = auth.uid();
  if me.route_id is null then raise exception 'Set your home first.'; end if;
  if exists (select 1 from unnest(array_append(new.more_photos, new.photo_path)) p where split_part(p, '/', 1) <> auth.uid()::text) then raise exception 'That photo is not yours.'; end if;
  new.resident_id := auth.uid();
  new.route_id := me.route_id;
  new.council_id := private.route_council(me.route_id);
  new.code := 'RPT-' || to_char(private.today(), 'YYYY') || '-' || lpad(nextval('private.complaint_no')::text, 3, '0');
  new.address := coalesce(nullif(trim(new.address), ''), me.address);
  new.lat := coalesce(new.lat, me.lat); new.lng := coalesce(new.lng, me.lng);
  new.due_at := now() + make_interval(hours => (select sla_hours from public.councils where id = new.council_id));
  perform private.notify(private.admins(new.council_id), 'complaint', jsonb_build_object('code', new.code, 'type', new.type, 'complaint_id', new.id));
  return new;
end $$;
create trigger before_complaint before insert on public.complaints for each row when (auth.uid() is not null) execute function private.new_complaint();

-- Feedback on a resolved report. Not fixed sends it back to the council.
create function public.confirm_complaint(p_id uuid, p_fixed boolean, p_stars int default null, p_tags text[] default '{}') returns void language plpgsql security definer set search_path = '' as $$
declare c public.complaints;
begin
  select * into c from public.complaints where id = p_id and resident_id = auth.uid() for update;
  if c.id is null or c.status <> 'resolved' then raise exception 'This report is still open.'; end if;
  if p_fixed then update public.complaints set confirmed = true, stars = p_stars, tags = coalesce(p_tags, '{}') where id = p_id;
  else
    update public.complaints set confirmed = false, status = 'open', resolved_at = null, resolved_by = null, assigned_route = null, assigned_at = null, proof_path = null, slot_start = null, slot_end = null, crew_truck = null, crew_driver = null, due_at = now() + interval '24 hours' where id = p_id;
    perform private.notify(private.admins(c.council_id), 'complaint', jsonb_build_object('code', c.code, 'type', c.type, 'complaint_id', c.id, 'again', true));
  end if;
end $$;

-- Driver --------------------------------------------------------------------
create function private.my_trip() returns public.trips language plpgsql stable security definer set search_path = '' as $$
declare t public.trips;
begin
  select * into t from public.trips where driver_id = auth.uid() and status = 'active' order by started_at desc limit 1;
  if t.id is null then raise exception 'Start the route first.' using errcode = 'P0002'; end if;
  return t;
end $$;

create function public.start_trip(p_waste public.waste_type default null, p_crew text[] default '{}', p_checks jsonb default '{}', p_photo text default null) returns uuid language plpgsql security definer set search_path = '' as $$
declare r public.routes; t uuid;
begin
  if not exists (select 1 from public.drivers where id = auth.uid() and active) then raise exception 'This driver account is not active.'; end if;
  select * into r from public.routes where driver_id = auth.uid();
  if r.id is null then raise exception 'No route is assigned to you.'; end if;
  if r.truck_id is null then raise exception 'No truck is assigned to you.'; end if;
  if exists (select 1 from public.trucks where id = r.truck_id and status = 'repair') then raise exception 'Your truck is in repair. Call the council.'; end if;
  select id into t from public.trips where route_id = r.id and status = 'active';
  if t is not null then return t; end if;
  -- Ended by mistake? Carry on with today's trip while stops are still waiting.
  select x.id into t from public.trips x where x.route_id = r.id and x.driver_id = auth.uid() and x.trip_date = private.today()
    and exists (select 1 from public.route_stops s where s.route_id = r.id and not exists (select 1 from public.pickup_logs p where p.trip_id = x.id and p.stop_id = s.id))
    order by x.started_at desc limit 1;
  if t is not null then update public.trips set status = 'active', ended_at = null where id = t; return t; end if;
  insert into public.trips (route_id, driver_id, truck_id, waste, crew, checks, truck_photo) values (r.id, auth.uid(), r.truck_id, coalesce(p_waste, (select waste from public.schedules where route_id = r.id and dow = extract(dow from private.today()))), coalesce(p_crew, '{}'), coalesce(p_checks, '{}'), p_photo) returning id into t;
  perform private.notify(private.route_residents(r.id), 'started', jsonb_build_object('route', r.code));
  return t;
end $$;

create function public.end_trip() returns void language plpgsql security definer set search_path = '' as $$
declare t public.trips := private.my_trip();
begin
  update public.trips set status = 'completed', ended_at = now(), delay_until = null where id = t.id;
  delete from public.truck_locations where trip_id = t.id; -- Tracking stops with the route.
end $$;

-- After the shift: the load weighed at the transfer station.
create function public.save_dropoff(p_trip uuid, p_weight numeric, p_ticket text, p_photo text default null) returns void language plpgsql security definer set search_path = '' as $$
begin
  update public.trips set weight_t = p_weight, ticket = left(trim(p_ticket), 30), receipt_path = p_photo, dropped_at = now(), dropoff_status = 'waiting'
  where id = p_trip and driver_id = auth.uid() and status = 'completed' and dropoff_status in ('none', 'waiting');
  if not found then raise exception 'End the shift first.'; end if;
end $$;
create function public.check_dropoff(p_trip uuid, p_ok boolean) returns void language plpgsql security definer set search_path = '' as $$
begin
  update public.trips set dropoff_status = case when p_ok then 'checked' else 'mismatch' end where id = p_trip and dropoff_status <> 'none' and private.is_editor(private.route_council(route_id));
  if not found then raise exception 'You cannot change this drop-off.'; end if;
end $$;

create function public.push_location(p_lat float8, p_lng float8, p_accuracy real default null, p_battery int default null) returns void language plpgsql security definer set search_path = '' as $$
declare t public.trips := private.my_trip();
begin
  insert into public.truck_locations (trip_id, route_id, lat, lng, accuracy, battery) values (t.id, t.route_id, p_lat, p_lng, p_accuracy, p_battery)
  on conflict (trip_id) do update set lat = excluded.lat, lng = excluded.lng, accuracy = excluded.accuracy, battery = excluded.battery, recorded_at = now();
end $$;

-- Tell each home once per trip when the truck is close, and once when it is about 15 minutes away.
create function private.truck_near() returns trigger language plpgsql security definer set search_path = 'public', 'extensions' as $$
declare near int := (select c.near_m from councils c join routes r on r.council_id = c.id where r.id = new.route_id);
begin
  perform private.notify(array(
    select r.id from residents r where r.route_id = new.route_id and st_dwithin(r.geog, new.geog, near)
      and not exists (select 1 from pickup_logs p where p.trip_id = new.trip_id and p.stop_id = r.stop_id)
      and not exists (select 1 from notifications n where n.user_id = r.id and n.kind = 'near' and n.data ->> 'trip_id' = new.trip_id::text)
  ), 'near', jsonb_build_object('trip_id', new.trip_id, 'metres', near));
  perform private.notify(array(
    select r.id from residents r join route_stops st on st.id = r.stop_id where r.route_id = new.route_id and not st_dwithin(r.geog, new.geog, near)
      and greatest((1 + (select count(*) from route_stops s where s.route_id = st.route_id and s.seq < st.seq and not exists (select 1 from pickup_logs p where p.trip_id = new.trip_id and p.stop_id = s.id))) * 4, st_distance(r.geog, new.geog) / 250) <= 15
      and not exists (select 1 from pickup_logs p where p.trip_id = new.trip_id and p.stop_id = r.stop_id)
      and not exists (select 1 from notifications n where n.user_id = r.id and n.kind in ('near', 'soon') and n.data ->> 'trip_id' = new.trip_id::text)
  ), 'soon', jsonb_build_object('trip_id', new.trip_id));
  return null;
end $$;
create trigger after_position after insert or update on public.truck_locations for each row execute function private.truck_near();

-- p_at keeps the real time of a stop that was saved without signal. A null status undoes a stop.
create function public.log_pickup(p_trip uuid, p_stop uuid, p_status public.pickup_status, p_at timestamptz default now(), p_note text default null) returns void language plpgsql security definer set search_path = '' as $$
declare t public.trips;
begin
  select * into t from public.trips where id = p_trip and driver_id = auth.uid();
  if t.id is null then raise exception 'That trip is not yours.'; end if;
  if t.status = 'completed' and t.ended_at < now() - interval '12 hours' then raise exception 'That trip has closed.'; end if;
  if not exists (select 1 from public.route_stops where id = p_stop and route_id = t.route_id) then raise exception 'That stop is not on your route.'; end if;
  if p_status is null then delete from public.pickup_logs where trip_id = t.id and stop_id = p_stop; return; end if;
  insert into public.pickup_logs (trip_id, stop_id, route_id, status, note, logged_at) values (t.id, p_stop, t.route_id, p_status, left(p_note, 200), least(greatest(p_at, t.started_at), now()))
  on conflict (trip_id, stop_id) do update set status = excluded.status, note = coalesce(excluded.note, public.pickup_logs.note), logged_at = excluded.logged_at;
end $$;

create function public.note_pickup(p_trip uuid, p_stop uuid, p_note text default null, p_photo text default null) returns void language plpgsql security definer set search_path = '' as $$
begin
  update public.pickup_logs l set note = coalesce(nullif(left(trim(p_note), 200), ''), l.note), photo_path = coalesce(p_photo, l.photo_path)
  from public.trips t where t.id = l.trip_id and t.driver_id = auth.uid() and l.trip_id = p_trip and l.stop_id = p_stop;
  if not found then raise exception 'Mark the stop first.'; end if;
end $$;

-- Answers how many homes were told.
create function public.report_incident(p_kind text, p_minutes int default 0) returns int language plpgsql security definer set search_path = '' as $$
declare t public.trips := private.my_trip(); r public.routes; told int := 0;
begin
  if p_kind not in ('traffic', 'roadblock', 'breakdown', 'weather', 'emergency', 'other') then raise exception 'Choose what happened.'; end if;
  if p_minutes not between 0 and 240 then raise exception 'Choose how long.'; end if;
  select * into r from public.routes where id = t.route_id;
  update public.trips set incidents = incidents + 1 where id = t.id;
  if p_minutes > 0 then
    update public.trips set delay_until = now() + make_interval(mins => p_minutes), delay_reason = p_kind where id = t.id;
    if p_kind <> 'emergency' then perform private.notify(private.route_residents(t.route_id), 'delay', jsonb_build_object('minutes', p_minutes, 'reason', p_kind)); told := cardinality(private.route_residents(t.route_id)); end if;
  end if;
  perform private.notify(private.admins(r.council_id), 'incident', jsonb_build_object('route', r.code, 'reason', p_kind, 'minutes', p_minutes));
  return told;
end $$;

create function public.clear_delay() returns void language plpgsql security definer set search_path = '' as $$
declare t public.trips := private.my_trip(); begin update public.trips set delay_until = null, delay_reason = null where id = t.id; end $$;

-- Council and crew ----------------------------------------------------------
create function public.handle_complaint(p_id uuid, p_action text, p_route uuid default null, p_reply text default null, p_note text default null, p_start timestamptz default null, p_end timestamptz default null, p_proof boolean default true, p_photo text default null, p_tell boolean default true) returns void language plpgsql security definer set search_path = '' as $$
declare c public.complaints; boss boolean; answer text := nullif(left(trim(p_reply), 300), ''); who text := (select full_name from public.profiles where id = auth.uid());
begin
  select * into c from public.complaints where id = p_id for update;
  boss := private.is_editor(c.council_id);
  if c.id is null or not (boss or (p_action = 'resolve' and c.status = 'assigned' and c.assigned_route = (select id from public.routes where driver_id = auth.uid()))) then raise exception 'You cannot change this report.'; end if;
  if c.status in ('resolved', 'closed') then raise exception 'This report is already closed.'; end if;
  if p_action = 'resolve' and not boss and c.need_proof and p_photo is null then raise exception 'Add a photo first.'; end if;
  if p_action = 'assign' then
    if private.route_council(p_route) is distinct from c.council_id then raise exception 'Choose a crew.'; end if;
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

-- Someone else finishes the route. The driver asks, or the council starts it; the council chooses the driver.
create function public.ask_handover(p_reason text, p_route uuid default null) returns uuid language plpgsql security definer set search_path = '' as $$
declare r public.routes; h uuid;
begin
  if p_route is null then select * into r from public.routes where driver_id = auth.uid(); else select * into r from public.routes where id = p_route and driver_id is not null and private.is_editor(council_id); end if;
  if r.id is null then raise exception '%', case when p_route is null then 'No route is assigned to you.' else 'This route has no driver to replace.' end; end if;
  select id into h from public.handovers where route_id = r.id and status = 'waiting';
  if h is not null then return h; end if;
  insert into public.handovers (council_id, route_id, trip_id, from_driver, reason) values (r.council_id, r.id, (select id from public.trips where route_id = r.id and status = 'active'), r.driver_id, left(coalesce(p_reason, ''), 200)) returning id into h;
  if p_route is null then perform private.notify(private.admins(r.council_id), 'handover', jsonb_build_object('route', r.code, 'handover_id', h)); end if;
  return h;
end $$;
create function public.decide_handover(p_id uuid, p_driver uuid, p_ok boolean) returns void language plpgsql security definer set search_path = '' as $$
declare h public.handovers; r public.routes;
begin
  select * into h from public.handovers where id = p_id for update;
  if h.id is null or not private.is_editor(h.council_id) then raise exception 'You cannot change this handover.'; end if;
  if h.status <> 'waiting' then raise exception 'This handover is already decided.'; end if;
  select * into r from public.routes where id = h.route_id;
  if p_ok then
    if not exists (select 1 from public.drivers where id = p_driver and council_id = h.council_id and active and not on_leave) then raise exception 'Choose an available driver.'; end if;
    if exists (select 1 from public.routes where driver_id = p_driver) then raise exception 'That driver already has a route.'; end if;
    perform set_config('cf.handover', '1', true);
    update public.routes set driver_id = p_driver where id = h.route_id;
    update public.trips set driver_id = p_driver where route_id = h.route_id and status = 'active';
    perform set_config('cf.handover', '', true);
  end if;
  update public.handovers set status = case when p_ok then 'approved' else 'rejected' end, to_driver = case when p_ok then p_driver end, decided_by = (select full_name from public.profiles where id = auth.uid()), decided_at = now() where id = p_id;
  perform private.notify(array[h.from_driver, case when p_ok then p_driver end], case when p_ok then 'handover_ok' else 'handover_no' end, jsonb_build_object('route', r.code, 'handover_id', p_id));
end $$;

create function public.check_in(p_method text, p_photo text default null) returns void language plpgsql security definer set search_path = '' as $$
declare d public.drivers;
begin
  select * into d from public.drivers where id = auth.uid();
  if d.id is null then raise exception 'Not a driver.'; end if;
  if p_photo is not null and split_part(p_photo, '/', 1) <> auth.uid()::text then raise exception 'That photo is not yours.'; end if;
  insert into public.driver_checks (driver_id, council_id, method, photo_path) values (d.id, d.council_id, p_method, p_photo)
  on conflict (driver_id, day) do update set photo_path = coalesce(excluded.photo_path, public.driver_checks.photo_path), status = 'waiting', created_at = now();
end $$;
create function public.decide_check(p_id uuid, p_ok boolean) returns void language plpgsql security definer set search_path = '' as $$
begin
  update public.driver_checks set status = case when p_ok then 'passed' else 'failed' end, decided_by = (select full_name from public.profiles where id = auth.uid()) where id = p_id and private.is_editor(council_id);
  if not found then raise exception 'You cannot change this check.'; end if;
end $$;
-- Drivers have no mailbox, so a lost password goes to the council. Says nothing about whether the ID exists.
create function public.ask_password(p_code text) returns void language plpgsql security definer set search_path = '' as $$
declare d public.drivers;
begin
  select * into d from public.drivers where code = upper(trim(p_code));
  if d.id is null or exists (select 1 from public.notifications where kind = 'password' and data ->> 'driver' = d.code and created_at > now() - interval '1 hour') then return; end if;
  perform private.notify(private.admins(d.council_id), 'password', jsonb_build_object('driver', d.code, 'driver_id', d.id));
end $$;

create function public.saw_truck(p_stop uuid default null) returns void language plpgsql security definer set search_path = '' as $$
declare me public.residents;
begin
  select * into me from public.residents where id = auth.uid();
  if me.route_id is null then raise exception 'Set your home first.'; end if;
  if exists (select 1 from public.sightings where user_id = me.id and created_at > now() - interval '5 minutes') then return; end if;
  insert into public.sightings (user_id, route_id, stop_id) values (me.id, me.route_id, coalesce((select id from public.route_stops where id = p_stop and route_id = me.route_id), me.stop_id));
  perform private.notify(private.admins(private.route_council(me.route_id)), 'sighting', jsonb_build_object('route', (select code from public.routes where id = me.route_id)));
end $$;

-- Publishes the weekly timetable in one go. p_slots: [{route_id, dow, waste, start_time, end_time}], waste null removes the day.
create function public.publish_slots(p_slots jsonb, p_tell boolean default true) returns void language plpgsql security definer set search_path = '' as $$
declare x jsonb;
begin
  if not p_tell then perform set_config('cf.quiet', '1', true); end if;
  for x in select * from jsonb_array_elements(p_slots) loop
    if not private.is_editor(private.route_council((x ->> 'route_id')::uuid)) then raise exception 'You cannot change this timetable.'; end if;
    if x ->> 'waste' is null then delete from public.schedules where route_id = (x ->> 'route_id')::uuid and dow = (x ->> 'dow')::int;
    else insert into public.schedules (route_id, dow, waste, start_time, end_time) values ((x ->> 'route_id')::uuid, (x ->> 'dow')::int, (x ->> 'waste')::public.waste_type, (x ->> 'start_time')::time, (x ->> 'end_time')::time)
      on conflict (route_id, dow) do update set waste = excluded.waste, start_time = excluded.start_time, end_time = excluded.end_time; end if;
  end loop;
end $$;
create function public.set_staff(p_user uuid, p_title text) returns void language plpgsql security definer set search_path = '' as $$
begin
  if p_title not in ('admin', 'supervisor', 'dispatcher', 'viewer') then raise exception 'Choose a role.'; end if;
  if p_user = auth.uid() then raise exception 'You cannot change your own role.'; end if;
  update public.profiles set title = p_title where id = p_user and role = 'admin' and private.is_boss(council_id);
  if not found then raise exception 'Only a council admin can change roles.'; end if;
end $$;
-- The three numbers on the driver profile.
create function public.driver_stats() returns jsonb language sql stable security definer set search_path = 'public' as $$
  select jsonb_build_object('shifts', (select count(*) from trips where driver_id = auth.uid() and status = 'completed'),
    'on_time', (select round(100.0 * count(*) filter (where (t.started_at at time zone 'Asia/Colombo')::time <= s.start_time + interval '30 minutes') / nullif(count(*), 0)) from trips t join schedules s on s.route_id = t.route_id and s.dow = extract(dow from t.trip_date) where t.driver_id = auth.uid()),
    'rating', (select round(avg(stars), 1) from complaints where crew_driver = (select full_name from profiles where id = auth.uid()) and stars is not null))
$$;

create function private.schedule_changed() returns trigger language plpgsql security definer set search_path = '' as $$
declare r uuid;
begin
  if auth.uid() is null or current_setting('cf.quiet', true) = '1' then return null; end if;
  for r in select distinct route_id from changed loop perform private.notify(private.route_residents(r), 'schedule'); end loop;
  return null;
end $$;
create trigger schedule_added after insert on public.schedules referencing new table as changed for each statement execute function private.schedule_changed();
create trigger schedule_edited after update on public.schedules referencing new table as changed for each statement execute function private.schedule_changed();
create trigger schedule_removed after delete on public.schedules referencing old table as changed for each statement execute function private.schedule_changed();

create function private.announced() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  perform private.notify(array(select re.id from public.residents re join public.routes r on r.id = re.route_id where r.council_id = new.council_id and (new.route_id is null or r.id = new.route_id)), 'announcement', jsonb_build_object('title', new.title, 'body', new.body));
  return null;
end $$;
create trigger after_announcement after insert on public.announcements for each row execute function private.announced();

-- Do not swap the crew under a running trip.
create function private.route_locked() returns trigger language plpgsql set search_path = '' as $$
begin
  if current_setting('cf.handover', true) = '1' then return new; end if;
  if (new.driver_id, new.truck_id) is distinct from (old.driver_id, old.truck_id) and exists (select 1 from public.trips where route_id = old.id and status = 'active') then raise exception 'Wait until this route ends.'; end if;
  if (select council_id from public.drivers where id = new.driver_id) <> new.council_id or (select council_id from public.trucks where id = new.truck_id) <> new.council_id then raise exception 'Choose a driver and truck from this council.'; end if;
  return new;
end $$;
create trigger before_route_update before update on public.routes for each row execute function private.route_locked();

-- Puts a truck and driver on a route. The checks are in route_locked().
create function public.assign_route(p_route uuid, p_truck uuid, p_driver uuid, p_tell boolean default true) returns void language plpgsql security definer set search_path = '' as $$
declare r public.routes;
begin
  select * into r from public.routes where id = p_route for update;
  if r.id is null or not private.is_editor(r.council_id) then raise exception 'You cannot change this route.'; end if;
  if exists (select 1 from public.drivers where id = p_driver and (on_leave or not active)) then raise exception 'Choose an available driver.'; end if;
  if p_truck is distinct from r.truck_id and exists (select 1 from public.trucks where id = p_truck and status = 'repair') then raise exception 'That truck is in repair.'; end if;
  update public.routes set truck_id = p_truck, driver_id = p_driver where id = p_route;
  if p_tell then perform private.notify(array[p_driver], 'route', jsonb_build_object('route', r.code, 'area', r.area)); end if;
end $$;

revoke execute on all functions in schema public from public, anon;
revoke execute on all functions in schema private from public;
grant execute on function public.set_home, public.resident_home, public.confirm_complaint, public.start_trip, public.end_trip, public.push_location, public.log_pickup, public.report_incident, public.clear_delay, public.handle_complaint,
  public.save_dropoff, public.check_dropoff, public.note_pickup, public.ask_handover, public.decide_handover, public.check_in, public.decide_check, public.saw_truck, public.publish_slots, public.set_staff, public.assign_route, public.driver_stats to authenticated;
grant execute on function public.ask_password to anon, authenticated;
grant execute on function private.my_role, private.my_council, private.is_admin, private.is_editor, private.is_boss, private.my_route, private.route_council, private.today, private.point to authenticated;
grant execute on all functions in schema private to service_role;
