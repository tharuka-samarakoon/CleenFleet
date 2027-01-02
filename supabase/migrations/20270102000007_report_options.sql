-- Both the form and the insert trigger use this list. Prefer actual runs
-- over the weekly plan. A skipped stop can be reported during a live run.
create or replace function public.report_options() returns jsonb
language sql stable security definer set search_path = '' as $$
  with candidates as (
    select r.id, r.route_id, r.stop_id, d.day, coalesce(t.waste,s.waste) as waste
    from public.residents r
    cross join generate_series(0,13) as n(i)
    cross join lateral (select private.today() - n.i as day) d
    left join public.schedules s on s.route_id=r.route_id and s.dow=extract(dow from d.day)
    left join lateral (
      select * from public.trips
      where route_id=r.route_id and trip_date=d.day order by started_at desc limit 1
    ) t on true
    left join public.pickup_logs l on l.trip_id=t.id and l.stop_id=r.stop_id
    where r.id=auth.uid() and r.stop_id is not null
      and l.status is distinct from 'collected'
      and (t.status='completed' or l.status in ('blocked','skipped')
        or (t.id is null and s.id is not null and
          (d.day < private.today() or (now() at time zone 'Asia/Colombo')::time > s.end_time)))
  )
  select coalesce(jsonb_agg(jsonb_build_object('day',p.day,'waste',p.waste) order by p.day desc),'[]'::jsonb)
  from candidates p where p.waste is not null and not exists (
    select 1 from public.complaints c where c.resident_id=p.id
      and c.route_id=p.route_id and c.pickup_stop_id=p.stop_id
      and c.type='missed' and c.pickup_date=p.day and (c.waste is null or c.waste=p.waste)
  )
$$;
revoke all on function public.report_options() from public;
grant execute on function public.report_options() to authenticated;

create or replace function private.validate_report() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if new.type='missed' then
    perform 1 from public.residents where id=auth.uid() for update;
    if new.pickup_date is null or new.waste is null or not (
      public.report_options() @> jsonb_build_array(jsonb_build_object('day',new.pickup_date,'waste',new.waste))
    ) then
      raise exception 'Pickup unavailable or already reported. Check My Reports or choose another pickup.';
    end if;
  else
    new.pickup_date := null;
    new.pickup_stop_id := null;
    if new.type='other' then new.waste := null; end if;
  end if;
  if new.type <> 'other' then new.other := null; end if;
  return new;
end $$;
create trigger validate_report before insert on public.complaints
for each row when (auth.uid() is not null) execute function private.validate_report();
