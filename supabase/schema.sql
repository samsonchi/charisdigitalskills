create extension if not exists pgcrypto;

create table if not exists public.enrollment_submissions (
  id uuid primary key default gen_random_uuid(),
  full_name text not null,
  email text not null,
  phone text not null,
  whatsapp text,
  dob date,
  gender text,
  address text,
  course text not null,
  mode text not null,
  session text,
  referral text,
  message text,
  payment_plan text,
  receipt_name text,
  receipt_type text,
  receipt_size bigint,
  receipt_path text,
  receipt_url text,
  status text not null default 'new',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.enrollment_submissions enable row level security;

drop policy if exists "Allow public inserts" on public.enrollment_submissions;
create policy "Allow public inserts"
on public.enrollment_submissions
for insert
to anon, authenticated
with check (true);

insert into storage.buckets (id, name, public)
values ('enrollment-receipts', 'enrollment-receipts', true)
on conflict (id) do nothing;

drop policy if exists "Allow public receipt uploads" on storage.objects;
create policy "Allow public receipt uploads"
on storage.objects
for insert
to anon, authenticated
with check (bucket_id = 'enrollment-receipts');