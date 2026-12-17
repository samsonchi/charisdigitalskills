create extension if not exists pgcrypto;

create table if not exists public.tutor_applications (
  id uuid primary key default gen_random_uuid(),
  role text,
  full_name text not null,
  email text not null,
  phone text not null,
  city_location text,
  qualification text not null,
  experience text not null,
  teaching_experience text,
  skills text,
  certifications text,
  portfolio_url text,
  preferred_mode text,
  bio text not null,
  salary_expectation text,
  cv_name text,
  cv_type text,
  cv_size bigint,
  cv_path text,
  status text not null default 'new',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.tutor_applications enable row level security;

drop policy if exists "Allow public inserts" on public.tutor_applications;
create policy "Allow public inserts"
on public.tutor_applications
for insert
to anon, authenticated
with check (true);

insert into storage.buckets (id, name, public)
values ('tutor-cvs', 'tutor-cvs', false)
on conflict (id) do nothing;

drop policy if exists "Allow tutor cv uploads" on storage.objects;
create policy "Allow tutor cv uploads"
on storage.objects
for insert
to anon, authenticated
with check (bucket_id = 'tutor-cvs');
