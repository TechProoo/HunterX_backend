create table if not exists public.waitlist (
  id          bigint generated always as identity primary key,
  role        text not null check (role in ('renter', 'agent')),
  name        text not null,
  -- Digits only with the country code, so one person cannot join twice by typing the number differently.
  whatsapp    text not null unique,
  area        text,
  created_at  timestamptz not null default now()
);

-- Supabase exposes the public schema through its own web API. With row level security on
-- and no policies, that API can read nothing. Only this backend, as the table owner, can.
alter table public.waitlist enable row level security;
