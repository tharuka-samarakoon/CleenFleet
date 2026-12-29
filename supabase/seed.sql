-- Demo data only: the people, trucks, routes and stop positions are examples, not council records.
-- The local server inserts a generated password. Do not run this on a live project.
do $$
declare cmc uuid := '10000000-0000-4000-8000-000000000001';
        r4 uuid := '20000000-0000-4000-8000-000000000004'; r6 uuid := '20000000-0000-4000-8000-000000000006'; r9 uuid := '20000000-0000-4000-8000-000000000009';
        t4 uuid := '30000000-0000-4000-8000-000000000104'; t6 uuid := '30000000-0000-4000-8000-000000000106'; t9 uuid := '30000000-0000-4000-8000-000000000109';
        p record; s record; d date := (now() at time zone 'Asia/Colombo')::date; tr uuid; n int;
begin
  insert into public.councils (id, name, kind, phone, email, address, hours, depot, station) values
    (cmc, 'Colombo Municipal Council', 'municipal', '011 000 0034', 'ward34@demo.lk', 'Town Hall, Colombo 07', 'Mon–Sat • 8 AM–5 PM', 'Colombo North Depot', 'Colombo North Transfer Station'),
    ('10000000-0000-4000-8000-000000000002', 'Seethawakapura Urban Council', 'urban', null, null, null, null, null, null);

  for p in select * from (values
    ('40000000-0000-4000-8000-000000000001'::uuid, 'admin@demo.lk', 'Nadeesha Perera', jsonb_build_object('role', 'admin', 'council_id', cmc)),
    ('40000000-0000-4000-8000-000000000002'::uuid, 'dispatch@demo.lk', 'S. Jayasinghe', jsonb_build_object('role', 'admin', 'council_id', cmc, 'title', 'dispatcher')),
    ('40000000-0000-4000-8000-000000000219'::uuid, 'dr-219@drivers.cleenfleet.lk', 'Nimal Silva', jsonb_build_object('role', 'driver', 'council_id', cmc, 'code', 'DR-219')),
    ('40000000-0000-4000-8000-000000000204'::uuid, 'dr-204@drivers.cleenfleet.lk', 'Kasun Perera', jsonb_build_object('role', 'driver', 'council_id', cmc, 'code', 'DR-204')),
    ('40000000-0000-4000-8000-000000000211'::uuid, 'dr-211@drivers.cleenfleet.lk', 'Ruwan Silva', jsonb_build_object('role', 'driver', 'council_id', cmc, 'code', 'DR-211')),
    ('40000000-0000-4000-8000-000000000901'::uuid, 'resident@demo.lk', 'Tharuka Samarakoon', '{}'::jsonb),
    ('40000000-0000-4000-8000-000000000902'::uuid, 'resident2@demo.lk', 'Dilini Jayasuriya', '{}'::jsonb),
    ('40000000-0000-4000-8000-000000000903'::uuid, 'resident3@demo.lk', 'Suresh Kumar', '{}'::jsonb)
  ) v (id, email, full_name, meta) loop
    insert into auth.users (instance_id, id, aud, role, email, encrypted_password, email_confirmed_at, raw_app_meta_data, raw_user_meta_data, created_at, updated_at, confirmation_token, recovery_token, email_change, email_change_token_new)
    values ('00000000-0000-0000-0000-000000000000', p.id, 'authenticated', 'authenticated', p.email, extensions.crypt('__LOCAL_PASSWORD__', extensions.gen_salt('bf')), now(),
      p.meta || '{"provider":"email","providers":["email"]}', jsonb_build_object('full_name', p.full_name), now(), now(), '', '', '', '');
    insert into auth.identities (id, user_id, provider_id, provider, identity_data, last_sign_in_at, created_at, updated_at)
    values (gen_random_uuid(), p.id, p.id::text, 'email', jsonb_build_object('sub', p.id, 'email', p.email), now(), now(), now());
  end loop;

  update public.profiles set avatar_path = 'demo:tharuka', phone = '077 000 0901' where id = '40000000-0000-4000-8000-000000000901';
  update public.profiles set avatar_path = 'demo:kasun', phone = '077 000 0204' where id = '40000000-0000-4000-8000-000000000204';
  update public.drivers set since = date '2021-03-01', licence_until = current_date + 700 where code = 'DR-204';
  insert into public.trucks (id, council_id, code, plate, model, last_service, next_service, status) values (t4, cmc, 'GT-104', 'WP LG-4821', 'Tata Compactor', current_date - 21, current_date + 40, 'ready'), (t6, cmc, 'GT-106', 'WP LH-2210', 'Isuzu Compactor', current_date - 60, current_date + 5, 'ready'),
    (t9, cmc, 'GT-109', 'WP LG-5177', 'Tata Compactor', current_date - 12, current_date + 70, 'ready'), ('30000000-0000-4000-8000-000000000112', cmc, 'GT-112', 'WP LH-3034', 'Tipper', current_date - 95, current_date - 2, 'repair');
  insert into public.routes (id, council_id, code, area, ward, zone, driver_id, truck_id) values
    (r4, cmc, 'C-04', 'Colombo 07', 'Ward 34', 'Cinnamon Gardens', '40000000-0000-4000-8000-000000000204', t4), (r6, cmc, 'C-06', 'Colombo 07', 'Ward 35', 'Kurunduwatta', '40000000-0000-4000-8000-000000000211', t6),
    (r9, cmc, 'C-09', 'Colombo 03', 'Ward 37', 'Kollupitiya', null, null);
  insert into public.crew (council_id, route_id, code, full_name) values (cmc, r4, 'CR-118', 'S. Fernando'), (cmc, r4, 'CR-131', 'M. Perera'), (cmc, r6, 'CR-122', 'A. Bandara'), (cmc, r6, 'CR-140', 'K. Rajan');

  insert into public.route_stops (route_id, seq, name, lat, lng) values
    (r4, 1, 'Ward Place', 6.91760, 79.86560), (r4, 2, 'Ward Place West', 6.91690, 79.86330), (r4, 3, 'Horton Place', 6.91180, 79.86930), (r4, 4, 'Horton Place West', 6.91140, 79.86560),
    (r4, 5, 'Horton Place End', 6.91110, 79.86280), (r4, 6, 'Flower Road', 6.90830, 79.86080), (r4, 7, 'Flower Road South', 6.90560, 79.86010), (r4, 8, 'Alfred House Gardens', 6.90250, 79.85530),
    (r6, 1, 'Kynsey Road', 6.91850, 79.87010), (r6, 2, 'Kynsey Road South', 6.91520, 79.87060), (r6, 3, 'Rosmead Place', 6.91420, 79.86990), (r6, 4, 'Rosmead Place West', 6.91360, 79.86620),
    (r6, 5, 'Barnes Place', 6.91290, 79.86990), (r6, 6, 'Gregory''s Road', 6.91020, 79.87150),
    (r9, 1, 'Galle Road', 6.90450, 79.85270), (r9, 2, 'Alfred Place', 6.90310, 79.85460), (r9, 3, 'Queen''s Road', 6.90060, 79.85560);

  insert into public.schedules (route_id, dow, waste) values
    (r4, 1, 'wet'), (r4, 2, 'recycle'), (r4, 3, 'wet'), (r4, 4, 'general'), (r4, 5, 'wet'), (r4, 6, 'recycle'),
    (r6, 1, 'recycle'), (r6, 2, 'wet'), (r6, 3, 'general'), (r6, 4, 'wet'), (r6, 5, 'recycle'), (r6, 6, 'wet'), (r9, 1, 'wet'), (r9, 3, 'recycle'), (r9, 5, 'wet');

  -- Two weeks of finished routes, so the calendar, history and charts have something to show.
  for s in select r.id route, r.driver_id driver, r.truck_id truck, d - g as day, sc.waste from public.routes r cross join generate_series(1, 14) g join public.schedules sc on sc.route_id = r.id and sc.dow = extract(dow from d - g) where r.driver_id is not null order by g desc loop
    n := extract(day from s.day)::int;
    insert into public.trips (route_id, driver_id, truck_id, trip_date, status, started_at, ended_at, waste, weight_t, ticket, dropped_at, dropoff_status)
    values (s.route, s.driver, s.truck, s.day, 'completed', (s.day + time '07:02' + n * interval '1 minute') at time zone 'Asia/Colombo', (s.day + time '09:20' + n * interval '1 minute') at time zone 'Asia/Colombo', s.waste,
      round((3.1 + (n * 7 % 13) / 5.0 + case s.waste when 'wet' then 1.6 when 'recycle' then -1.2 else 0 end)::numeric, 1), 'WB-' || to_char(s.day, 'MMDD') || case when s.route = r4 then '-04' else '-06' end, (s.day + time '10:05') at time zone 'Asia/Colombo', case when s.day = d - 1 and s.route = r6 then 'waiting' else 'checked' end) returning id into tr;
    insert into public.pickup_logs (trip_id, stop_id, route_id, status, logged_at)
    select tr, st.id, s.route, case when (n * 5 + st.seq * 3) % 17 = 0 then 'skipped' when (n * 3 + st.seq * 7) % 23 = 0 then 'blocked' else 'collected' end::public.pickup_status, (s.day + time '07:10' + (n + st.seq * 14) * interval '1 minute') at time zone 'Asia/Colombo' from public.route_stops st where st.route_id = s.route;
  end loop;
  insert into public.driver_checks (driver_id, council_id, day, method, status, decided_by, created_at) values
    ('40000000-0000-4000-8000-000000000211', cmc, d - 1, 'fingerprint', 'passed', 'S. Jayasinghe', now() - interval '26 hours'), ('40000000-0000-4000-8000-000000000219', cmc, d, 'password', 'waiting', null, now() - interval '2 hours');

  for s in select st.id stop, st.route_id, st.lat, st.lng, v.uid, v.address from (values
    ('40000000-0000-4000-8000-000000000901'::uuid, r4, 6, '42 Flower Road'), ('40000000-0000-4000-8000-000000000902'::uuid, r4, 1, '18 Ward Place'), ('40000000-0000-4000-8000-000000000903'::uuid, r6, 3, '7 Rosmead Place')
  ) v (uid, route, seq, address) join public.route_stops st on st.route_id = v.route and st.seq = v.seq loop
    update public.residents set stop_id = s.stop, route_id = s.route_id, address = s.address, lat = s.lat + 0.0003, lng = s.lng + 0.0002 where id = s.uid;
    update public.profiles set council_id = cmc where id = s.uid;
  end loop;

  insert into public.complaints (code, resident_id, council_id, route_id, type, other, waste, note, address, lat, lng, status, assigned_route, confirmed, created_at, due_at, assigned_at, resolved_at) values
    ('RPT-2026-068', '40000000-0000-4000-8000-000000000901', cmc, r4, 'overflow', null, 'wet', 'Bin at the corner is full.', '42 Flower Road', 6.90860, 79.86100, 'resolved', r4, true, now() - interval '74 hours', now() - interval '50 hours', now() - interval '72 hours', now() - interval '66 hours'),
    ('RPT-2026-079', '40000000-0000-4000-8000-000000000902', cmc, r4, 'missed', null, 'wet', 'Truck did not turn into our lane.', '18 Ward Place', 6.91790, 79.86580, 'open', null, null, now() - interval '26 hours', now() - interval '2 hours', null, null),
    ('RPT-2026-084', '40000000-0000-4000-8000-000000000903', cmc, r6, 'missed', null, 'recycle', 'Bags were out by 6.30.', '7 Rosmead Place', 6.91450, 79.87010, 'assigned', r6, null, now() - interval '9 hours', now() + interval '15 hours', now() - interval '7 hours', null),
    ('RPT-2026-088', '40000000-0000-4000-8000-000000000902', cmc, r4, 'other', 'Broken public bin', null, 'The lid has come off.', '18 Ward Place', 6.91790, 79.86580, 'open', null, null, now() - interval '3 hours', now() + interval '21 hours', null, null);
  update public.complaints set pickup_date = (created_at at time zone 'Asia/Colombo')::date, handled_by = case when status <> 'open' then 'Nadeesha Perera' end, resolved_by = case when status = 'resolved' then 'Kasun Perera' end,
    crew_truck = case assigned_route when r4 then 'GT-104' when r6 then 'GT-106' end, crew_driver = case assigned_route when r4 then 'Kasun Perera' when r6 then 'Ruwan Silva' end, stars = case when confirmed then 4 end, tags = case when confirmed then '{clean,polite}'::text[] else '{}' end;
  insert into public.notifications (user_id, kind, data, read_at, created_at) values
    ('40000000-0000-4000-8000-000000000901', 'resolved', '{"code": "RPT-2026-068"}', null, now() - interval '66 hours'),
    ('40000000-0000-4000-8000-000000000901', 'announcement', '{"title": "Service Notice", "body": "Collections in Colombo 07 may be delayed on Saturday due to road works."}', now(), now() - interval '30 hours');
end $$;
