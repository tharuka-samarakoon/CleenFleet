-- Stand-ins for the parts of a Supabase project that already exist in the cloud.
create schema if not exists extensions; create schema auth; create schema storage;
create role anon; create role authenticated; create role service_role bypassrls;
create extension if not exists pgcrypto with schema extensions;
create publication supabase_realtime;
create table auth.users (instance_id uuid, id uuid primary key default gen_random_uuid(), aud text, role text, email text unique, encrypted_password text, email_confirmed_at timestamptz, raw_app_meta_data jsonb default '{}', raw_user_meta_data jsonb default '{}', created_at timestamptz default now(), updated_at timestamptz default now(), confirmation_token text, recovery_token text, email_change text, email_change_token_new text);
create table auth.identities (id uuid primary key, user_id uuid references auth.users (id) on delete cascade, provider_id text, provider text, identity_data jsonb, last_sign_in_at timestamptz, created_at timestamptz, updated_at timestamptz);
create table auth.refresh_tokens (token text primary key, user_id uuid references auth.users (id) on delete cascade);
create function auth.uid() returns uuid language sql stable as $$ select (nullif(current_setting('request.jwt.claims', true), '')::jsonb ->> 'sub')::uuid $$ ;
create table storage.buckets (id text primary key, name text, public boolean, file_size_limit bigint, allowed_mime_types text[]);
create table storage.objects (id uuid primary key default gen_random_uuid(), bucket_id text references storage.buckets (id), name text, owner uuid default auth.uid(), mime text, unique (bucket_id, name));
alter table storage.objects enable row level security;
grant usage on schema public, extensions, auth, storage to anon, authenticated, service_role;
grant execute on all functions in schema extensions, auth to anon, authenticated, service_role;
grant select, insert on storage.objects to authenticated; grant select on storage.buckets to authenticated;
grant all on all tables in schema storage, auth to service_role;
