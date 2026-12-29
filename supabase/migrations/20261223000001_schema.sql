-- CleenFleet schema. Every table is protected by row level security in the next migration.
create extension if not exists postgis with schema extensions;
create schema if not exists private;

create type public.app_role as enum ('resident', 'driver', 'admin');
create type public.waste_type as enum ('wet', 'recycle', 'general');
create type public.trip_status as enum ('active', 'completed');
create type public.pickup_status as enum ('collected', 'skipped', 'blocked');
create type public.complaint_type as enum ('missed', 'overflow', 'dumping', 'other');
create type public.complaint_status as enum ('open', 'assigned', 'resolved', 'closed');

create function private.point(lat float8, lng float8) returns geography language sql immutable
set search_path = public, extensions as $$ select st_setsrid(st_makepoint(lng, lat), 4326)::geography $$;

create table public.councils (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  kind text not null default 'municipal' check (kind in ('municipal', 'urban', 'pradeshiya')),
  district text not null default 'Colombo',
  phone text, email text, address text, hours text, depot text, station text,
  -- Alert rules, set on the council website.
  near_m int not null default 500 check (near_m between 100 and 2000),
  stale_min int not null default 5 check (stale_min between 2 and 60),
  sla_hours int not null default 24 check (sla_hours between 1 and 168),
  rules jsonb not null default '{}'
);
create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  role public.app_role not null default 'resident',
  full_name text not null default '',
  phone text,
  council_id uuid references public.councils (id),
  title text, -- council staff only: admin, supervisor, dispatcher or viewer
  email text, -- council staff only, for the staff list
  avatar_path text,
  push_token text,
  lang text not null default 'en' check (lang in ('en', 'si', 'ta')),
  alerts jsonb not null default '{}', -- which alerts this person turned off
  created_at timestamptz not null default now()
);
create table public.drivers (
  id uuid primary key references public.profiles (id) on delete cascade,
  council_id uuid not null references public.councils (id),
  code text not null unique,
  licence text not null default 'Heavy vehicle licence',
  licence_until date,
  since date not null default current_date,
  on_leave boolean not null default false,
  active boolean not null default true
);
create table public.trucks (
  id uuid primary key default gen_random_uuid(),
  council_id uuid not null references public.councils (id),
  code text not null unique,
  plate text not null,
  model text not null default '',
  gps_unit text,
  last_service date,
  next_service date,
  status text not null default 'ready' check (status in ('ready', 'repair'))
);
create table public.routes (
  id uuid primary key default gen_random_uuid(),
  council_id uuid not null references public.councils (id),
  code text not null unique,
  area text not null,
  ward text not null default '',
  zone text not null default '',
  driver_id uuid unique references public.drivers (id) on delete set null,
  truck_id uuid unique references public.trucks (id) on delete set null
);
create table public.route_stops (
  id uuid primary key default gen_random_uuid(),
  route_id uuid not null references public.routes (id) on delete cascade,
  seq int not null,
  name text not null,
  lat float8 not null check (lat between -90 and 90),
  lng float8 not null check (lng between -180 and 180),
  geog geography(point, 4326) generated always as (private.point(lat, lng)) stored,
  unique (route_id, seq) deferrable initially deferred
);
create table public.crew (
  id uuid primary key default gen_random_uuid(),
  council_id uuid not null references public.councils (id),
  route_id uuid references public.routes (id) on delete set null,
  code text not null unique,
  full_name text not null
);
create sequence private.member_no start 2049;
create table public.residents (
  id uuid primary key references public.profiles (id) on delete cascade,
  stop_id uuid references public.route_stops (id) on delete set null,
  route_id uuid references public.routes (id) on delete set null,
  member_no int not null default nextval('private.member_no'),
  address text not null default '',
  lat float8,
  lng float8,
  geog geography(point, 4326) generated always as (private.point(lat, lng)) stored
);
create table public.schedules (
  id uuid primary key default gen_random_uuid(),
  route_id uuid not null references public.routes (id) on delete cascade,
  dow int not null check (dow between 0 and 6), -- 0 is Sunday
  waste public.waste_type not null,
  start_time time not null default '07:00',
  end_time time not null default '10:00',
  unique (route_id, dow),
  check (end_time > start_time)
);
create table public.trips (
  id uuid primary key default gen_random_uuid(),
  route_id uuid not null references public.routes (id),
  driver_id uuid not null references public.drivers (id),
  truck_id uuid references public.trucks (id),
  trip_date date not null default (now() at time zone 'Asia/Colombo')::date,
  status public.trip_status not null default 'active',
  started_at timestamptz not null default now(),
  ended_at timestamptz,
  delay_until timestamptz,
  delay_reason text,
  incidents int not null default 0,
  waste public.waste_type,
  crew text[] not null default '{}',
  checks jsonb not null default '{}', -- the truck check before the shift
  truck_photo text,
  weight_t numeric(5,2) check (weight_t between 0 and 40),
  ticket text, receipt_path text, dropped_at timestamptz,
  dropoff_status text not null default 'none' check (dropoff_status in ('none', 'waiting', 'checked', 'mismatch'))
);
create unique index one_active_trip on public.trips (route_id) where status = 'active';
create index trips_by_day on public.trips (trip_date, route_id);

-- One row per trip: only the latest position is kept.
create table public.truck_locations (
  trip_id uuid primary key references public.trips (id) on delete cascade,
  route_id uuid not null references public.routes (id),
  lat float8 not null check (lat between -90 and 90),
  lng float8 not null check (lng between -180 and 180),
  geog geography(point, 4326) generated always as (private.point(lat, lng)) stored,
  accuracy real, battery int check (battery between 0 and 100),
  recorded_at timestamptz not null default now()
);
create table public.pickup_logs (
  id uuid primary key default gen_random_uuid(),
  trip_id uuid not null references public.trips (id) on delete cascade,
  stop_id uuid not null references public.route_stops (id) on delete cascade,
  route_id uuid not null references public.routes (id),
  status public.pickup_status not null,
  note text,
  photo_path text,
  logged_at timestamptz not null default now(),
  unique (trip_id, stop_id)
);
create sequence private.complaint_no start 101;
create table public.complaints (
  id uuid primary key default gen_random_uuid(),
  code text not null unique,
  resident_id uuid not null references public.profiles (id) on delete cascade,
  council_id uuid not null references public.councils (id),
  route_id uuid references public.routes (id) on delete set null,
  type public.complaint_type not null,
  other text check (char_length(other) <= 80),
  waste public.waste_type,
  note text check (char_length(note) <= 500),
  photo_path text,
  more_photos text[] not null default '{}' check (cardinality(more_photos) <= 2),
  pickup_date date,
  address text not null default '',
  lat float8,
  lng float8,
  status public.complaint_status not null default 'open',
  assigned_route uuid references public.routes (id) on delete set null,
  reply text check (char_length(reply) <= 300),
  -- Filled in by the council and the crew.
  handled_by text, resolved_by text, crew_truck text, crew_driver text, crew_note text check (char_length(crew_note) <= 300),
  slot_start timestamptz, slot_end timestamptz,
  need_proof boolean not null default true, proof_path text,
  -- Filled in by the resident afterwards.
  stars int check (stars between 1 and 5), tags text[] not null default '{}',
  confirmed boolean,
  created_at timestamptz not null default now(),
  due_at timestamptz not null default now() + interval '24 hours',
  assigned_at timestamptz,
  resolved_at timestamptz,
  check (type <> 'other' or coalesce(char_length(trim(other)), 0) > 0)
);
create index complaints_open on public.complaints (council_id, status, created_at desc);
-- A replacement driver takes over a running route after the council agrees.
create sequence private.handover_no start 219;
create table public.handovers (
  id uuid primary key default gen_random_uuid(),
  code text not null unique default 'HO-' || lpad(nextval('private.handover_no')::text, 4, '0'),
  council_id uuid not null references public.councils (id),
  route_id uuid not null references public.routes (id) on delete cascade,
  trip_id uuid references public.trips (id) on delete cascade,
  from_driver uuid not null references public.drivers (id),
  to_driver uuid references public.drivers (id),
  reason text not null default '',
  status text not null default 'waiting' check (status in ('waiting', 'approved', 'rejected')),
  decided_by text, decided_at timestamptz,
  created_at timestamptz not null default now()
);
create unique index one_open_handover on public.handovers (route_id) where status = 'waiting';
-- One photo check a day. A supervisor compares it with the driver's own photo.
create table public.driver_checks (
  id uuid primary key default gen_random_uuid(),
  driver_id uuid not null references public.drivers (id) on delete cascade,
  council_id uuid not null references public.councils (id),
  day date not null default (now() at time zone 'Asia/Colombo')::date,
  method text not null default 'password' check (method in ('password', 'fingerprint')),
  photo_path text,
  status text not null default 'waiting' check (status in ('waiting', 'passed', 'failed')),
  decided_by text, created_at timestamptz not null default now(),
  unique (driver_id, day)
);
-- Residents can say where they saw the truck when its own signal is lost.
create table public.sightings (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  route_id uuid not null references public.routes (id) on delete cascade,
  stop_id uuid references public.route_stops (id) on delete cascade,
  created_at timestamptz not null default now()
);
create table public.announcements (
  id uuid primary key default gen_random_uuid(),
  council_id uuid not null references public.councils (id),
  route_id uuid references public.routes (id) on delete cascade, -- empty means every route
  title text not null check (char_length(title) between 1 and 80),
  body text not null default '' check (char_length(body) <= 300),
  created_at timestamptz not null default now()
);
create table public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  kind text not null, -- started, near, delay, assigned, resolved, closed, schedule, announcement, incident, complaint
  data jsonb not null default '{}',
  read_at timestamptz,
  created_at timestamptz not null default now()
);
create index notifications_mine on public.notifications (user_id, created_at desc);

alter publication supabase_realtime add table public.trips, public.truck_locations, public.pickup_logs, public.complaints, public.notifications, public.handovers, public.driver_checks;
