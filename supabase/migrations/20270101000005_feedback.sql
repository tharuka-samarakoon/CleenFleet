-- Remember who handled a pickup, even if route assignments or names later change.
alter table public.complaints add column crew_driver_id uuid references public.drivers(id) on delete set null;
create index complaints_driver_rating on public.complaints (crew_driver_id) where confirmed and stars is not null;

-- Only link older records where the council and name identify a single driver.
with known as (
  select p.council_id, p.full_name, (array_agg(d.id))[1] as driver_id
  from public.drivers d join public.profiles p on p.id = d.id
  group by p.council_id, p.full_name having count(*) = 1
)
update public.complaints c set crew_driver_id = k.driver_id
from known k where c.council_id = k.council_id and c.crew_driver = k.full_name;

create function private.track_complaint_driver() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if new.assigned_route is null then
    new.crew_driver_id := null;
  elsif new.status = 'resolved' and private.my_role() = 'driver' then
    -- A replacement driver may be the one completing this visit.
    new.crew_driver_id := auth.uid();
    new.crew_driver := (select full_name from public.profiles where id = auth.uid());
  elsif tg_op = 'INSERT' or new.status = 'assigned' then
    new.crew_driver_id := (select driver_id from public.routes where id = new.assigned_route);
  end if;
  return new;
end $$;
create trigger complaint_driver before insert or update of assigned_route, status on public.complaints
for each row execute function private.track_complaint_driver();

create or replace function public.confirm_complaint(p_id uuid, p_fixed boolean, p_stars int default null, p_tags text[] default '{}') returns void language plpgsql security definer set search_path = '' as $$
declare c public.complaints;
begin
  select * into c from public.complaints where id = p_id and resident_id = auth.uid() for update;
  if c.id is null or c.status <> 'resolved' then raise exception 'This report is still open.'; end if;
  if c.confirmed is true then raise exception 'Feedback already submitted.'; end if;
  if p_fixed is null or (p_fixed and (p_stars is null or p_stars not between 1 and 5)) then
    raise exception 'Choose a rating from 1 to 5.';
  end if;
  if p_fixed then update public.complaints set confirmed = true, stars = p_stars, tags = coalesce(p_tags, '{}') where id = p_id;
  else
    update public.complaints set confirmed = false, stars = null, tags = '{}', status = 'open', resolved_at = null, resolved_by = null, assigned_route = null, assigned_at = null, proof_path = null, slot_start = null, slot_end = null, crew_truck = null, crew_driver = null, due_at = now() + interval '24 hours' where id = p_id;
    perform private.notify(private.admins(c.council_id), 'complaint', jsonb_build_object('code', c.code, 'type', c.type, 'complaint_id', c.id, 'again', true));
  end if;
end $$;

create or replace function public.driver_stats() returns jsonb language sql stable security definer set search_path = 'public' as $$
  select jsonb_build_object('shifts', (select count(*) from trips where driver_id = auth.uid() and status = 'completed'),
    'on_time', (select round(100.0 * count(*) filter (where (t.started_at at time zone 'Asia/Colombo')::time <= s.start_time + interval '30 minutes') / nullif(count(*), 0)) from trips t join schedules s on s.route_id = t.route_id and s.dow = extract(dow from t.trip_date) where t.driver_id = auth.uid()),
    'rating', (select round(avg(stars), 1) from complaints where crew_driver_id = auth.uid() and confirmed and stars is not null),
    'rating_count', (select count(stars) from complaints where crew_driver_id = auth.uid() and confirmed))

$$;
