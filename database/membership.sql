-- TrishaaDaily Membership
-- Jalankan sekali di Supabase > SQL Editor setelah tabel td_viewers tersedia.
create table if not exists public.td_memberships (
  viewer uuid primary key references public.td_viewers(id) on delete cascade,
  starts_at timestamptz not null,
  expires_at timestamptz not null,
  active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  updated_by uuid,
  constraint td_memberships_dates check (expires_at > starts_at)
);

create index if not exists td_memberships_active_expiry_idx
  on public.td_memberships (active, expires_at);

alter table public.td_memberships enable row level security;
-- Tidak ada policy untuk anon/authenticated: tabel hanya diakses API server
-- menggunakan SUPABASE_SERVICE_ROLE_KEY. Jangan menambahkan policy publik.
