begin;
create table if not exists public.site_settings (
  id bigint primary key check (id = 1),
  business_name text,
  tagline text,
  logo text,
  phone text,
  email text,
  address text,
  hours text,
  facebook text,
  instagram text,
  tiktok text,
  youtube text,
  whatsapp text,
  updated_at timestamptz default now()
);
alter table public.site_settings enable row level security;
revoke all on public.site_settings from anon, authenticated;
grant select, insert, update on public.site_settings to service_role;
alter table public.inquiries add column if not exists status text not null default 'new'
  check (status in ('new', 'confirmed', 'completed', 'cancelled'));
commit;
