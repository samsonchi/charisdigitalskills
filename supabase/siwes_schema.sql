create extension if not exists pgcrypto;

create table if not exists public.siwes_applications (
  id uuid primary key default gen_random_uuid(),
  full_name text not null,
  email text not null,
  phone text not null,
  school_name text not null,
  department text not null,
  level text not null,
  matric_number text,
  program text not null,
  desired_course_area text not null,
  training_mode text not null,
  preferred_schedule text not null,
  payment_option text not null,
  payment_reference text,
  message text,
  receipt_name text,
  receipt_type text,
  receipt_size bigint,
  receipt_path text,
  status text not null default 'new',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.siwes_applications enable row level security;

drop policy if exists "Allow public inserts" on public.siwes_applications;
create policy "Allow public inserts"
on public.siwes_applications
for insert
to anon, authenticated
with check (true);

insert into storage.buckets (id, name, public)
values ('siwes-receipts', 'siwes-receipts', false)
on conflict (id) do nothing;

drop policy if exists "Allow siwes receipt uploads" on storage.objects;
create policy "Allow siwes receipt uploads"
on storage.objects
for insert
to anon, authenticated
with check (bucket_id = 'siwes-receipts');
