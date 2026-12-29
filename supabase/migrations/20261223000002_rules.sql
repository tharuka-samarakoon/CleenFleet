-- Who can see and change what.
create function private.my_role() returns public.app_role language sql stable security definer set search_path = '' as
$$ select role from public.profiles where id = auth.uid() $$;
create function private.my_council() returns uuid language sql stable security definer set search_path = '' as
$$ select council_id from public.profiles where id = auth.uid() $$;
create function private.is_admin(council uuid) returns boolean language sql stable security definer set search_path = '' as
$$ select exists (select 1 from public.profiles where id = auth.uid() and role = 'admin' and council_id = council) $$;
-- Viewers may look but not change anything.
create function private.is_editor(council uuid) returns boolean language sql stable security definer set search_path = '' as
$$ select exists (select 1 from public.profiles where id = auth.uid() and role = 'admin' and council_id = council and coalesce(title, 'admin') <> 'viewer') $$;
create function private.is_boss(council uuid) returns boolean language sql stable security definer set search_path = '' as
$$ select exists (select 1 from public.profiles where id = auth.uid() and role = 'admin' and council_id = council and coalesce(title, 'admin') = 'admin') $$;
create function private.my_route() returns uuid language sql stable security definer set search_path = '' as
$$ select coalesce((select id from public.routes where driver_id = auth.uid()), (select route_id from public.residents where id = auth.uid())) $$;
create function private.route_council(route uuid) returns uuid language sql stable security definer set search_path = '' as
$$ select council_id from public.routes where id = route $$;
grant usage on schema private to authenticated;
revoke execute on all functions in schema private from public;
grant execute on all functions in schema private to authenticated, service_role;

alter table public.councils enable row level security;
alter table public.profiles enable row level security;
alter table public.residents enable row level security;
alter table public.drivers enable row level security;
alter table public.trucks enable row level security;
alter table public.routes enable row level security;
alter table public.crew enable row level security;
alter table public.handovers enable row level security;
alter table public.driver_checks enable row level security;
alter table public.sightings enable row level security;
alter table public.route_stops enable row level security;
alter table public.schedules enable row level security;
alter table public.trips enable row level security;
alter table public.truck_locations enable row level security;
alter table public.pickup_logs enable row level security;
alter table public.complaints enable row level security;
alter table public.announcements enable row level security;
alter table public.notifications enable row level security;

-- Column grants stop anyone from raising their own role or answering their own complaint.
revoke all on all tables in schema public from anon, authenticated;
grant select on all tables in schema public to authenticated;
grant update (full_name, phone, avatar_path, push_token, lang, alerts) on public.profiles to authenticated;
grant update (name, district, phone, email, address, hours, depot, station, near_m, stale_min, sla_hours, rules) on public.councils to authenticated;
-- The sign-up page needs streets before there is an account.
grant usage on schema public to anon;
grant select on public.councils, public.route_stops to anon;
grant select (id, council_id, code, area, ward, zone) on public.routes to anon;
grant update (read_at) on public.notifications to authenticated;
grant insert (type, other, waste, note, photo_path, more_photos, pickup_date, address, lat, lng) on public.complaints to authenticated;
grant insert, delete, update on public.trucks, public.routes, public.route_stops, public.schedules, public.announcements, public.crew to authenticated;
grant update (active, on_leave, licence, licence_until) on public.drivers to authenticated;
grant all on all tables in schema public to service_role;
grant usage on all sequences in schema private to service_role;

create policy "read councils" on public.councils for select to anon, authenticated using (true);
create policy "boss edits council" on public.councils for update to authenticated using (private.is_boss(id)) with check (private.is_boss(id));

create policy "read own profile" on public.profiles for select to authenticated using (id = auth.uid() or private.is_admin(council_id));
create policy "edit own profile" on public.profiles for update to authenticated using (id = auth.uid()) with check (id = auth.uid());
create policy "read own home" on public.residents for select to authenticated using (id = auth.uid() or private.is_admin(private.route_council(route_id)));

create policy "read driver" on public.drivers for select to authenticated using (id = auth.uid() or private.is_admin(council_id));
create policy "admin edits drivers" on public.drivers for update to authenticated using (private.is_editor(council_id)) with check (private.is_editor(council_id));
create policy "read truck" on public.trucks for select to authenticated using (private.is_admin(council_id) or id = (select truck_id from public.routes where driver_id = auth.uid()));
create policy "admin adds trucks" on public.trucks for insert to authenticated with check (private.is_editor(council_id));
create policy "admin edits trucks" on public.trucks for update to authenticated using (private.is_editor(council_id)) with check (private.is_editor(council_id));

-- Residents need every route, stop and timetable to choose their home stop.
create policy "read routes" on public.routes for select to anon, authenticated using (true);
create policy "admin routes" on public.routes for all to authenticated using (private.is_editor(council_id)) with check (private.is_editor(council_id));
create policy "read stops" on public.route_stops for select to anon, authenticated using (true);
create policy "admin stops" on public.route_stops for all to authenticated using (private.is_editor(private.route_council(route_id))) with check (private.is_editor(private.route_council(route_id)));
create policy "read schedules" on public.schedules for select to authenticated using (true);
create policy "admin schedules" on public.schedules for all to authenticated using (private.is_editor(private.route_council(route_id))) with check (private.is_editor(private.route_council(route_id)));

-- Trips and positions: only your own route, or your own council.
create policy "read trips" on public.trips for select to authenticated using (route_id = private.my_route() or private.is_admin(private.route_council(route_id)));
create policy "read position" on public.truck_locations for select to authenticated using (route_id = private.my_route() or private.is_admin(private.route_council(route_id)));
create policy "read pickups" on public.pickup_logs for select to authenticated using (route_id = private.my_route() or private.is_admin(private.route_council(route_id)));

create policy "read crew" on public.crew for select to authenticated using (private.is_admin(council_id) or route_id = (select id from public.routes where driver_id = auth.uid()));
create policy "admin crew" on public.crew for all to authenticated using (private.is_editor(council_id)) with check (private.is_editor(council_id));
create policy "read handovers" on public.handovers for select to authenticated using (auth.uid() in (from_driver, to_driver) or private.is_admin(council_id));
create policy "read driver checks" on public.driver_checks for select to authenticated using (driver_id = auth.uid() or private.is_admin(council_id));
create policy "read sightings" on public.sightings for select to authenticated using (route_id = private.my_route() or private.is_admin(private.route_council(route_id)));

create policy "read complaints" on public.complaints for select to authenticated using (
  resident_id = auth.uid() or private.is_admin(council_id)
  or (private.my_role() = 'driver' and status = 'assigned' and assigned_route = private.my_route()));
create policy "resident reports" on public.complaints for insert to authenticated with check (resident_id = auth.uid() and private.my_role() = 'resident');

create policy "read announcements" on public.announcements for select to authenticated using (private.is_admin(council_id) or route_id = private.my_route() or (route_id is null and council_id = private.route_council(private.my_route())));
create policy "admin announces" on public.announcements for insert to authenticated with check (private.is_editor(council_id) and (route_id is null or private.route_council(route_id) = council_id));

create policy "read my notifications" on public.notifications for select to authenticated using (user_id = auth.uid());
create policy "mark mine read" on public.notifications for update to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());

-- Report photos: private bucket, one folder per resident.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('report-photos', 'report-photos', false, 5242880, array['image/jpeg', 'image/png', 'image/webp']) on conflict (id) do nothing;
create policy "resident adds photo" on storage.objects for insert to authenticated with check (bucket_id = 'report-photos' and split_part(name, '/', 1) = auth.uid()::text);
-- Residents may see the photo of the driver on their own route.
create function private.is_my_driver_photo(name text) returns boolean language sql stable security definer set search_path = '' as
$$ select exists (select 1 from public.profiles p join public.routes r on r.driver_id = p.id where p.avatar_path = name and r.id = private.my_route()) $$;
grant execute on function private.is_my_driver_photo to authenticated;
create policy "read report photo" on storage.objects for select to authenticated using (bucket_id = 'report-photos' and (
  split_part(name, '/', 1) = auth.uid()::text
  or private.is_my_driver_photo(name)
  or exists (select 1 from public.complaints c where name in (c.photo_path, c.proof_path) or name = any(c.more_photos))
  or (private.my_role() = 'admin' and (exists (select 1 from public.pickup_logs l where l.photo_path = name) or exists (select 1 from public.trips t where name in (t.truck_photo, t.receipt_path))
    or exists (select 1 from public.driver_checks d where d.photo_path = name) or exists (select 1 from public.profiles p where p.avatar_path = name)))));
