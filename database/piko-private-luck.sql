begin;
create table if not exists public.piko_private_luck (
 viewer uuid primary key references public.td_viewers(id) on delete cascade,
 luck integer not null check(luck between 2 and 10000),
 startms bigint not null,
 endms bigint not null check(endms>startms and endms-startms<=604800000)
);
alter table public.piko_private_luck enable row level security;
revoke all on public.piko_private_luck from public, anon, authenticated;
grant select,insert,update,delete on public.piko_private_luck to service_role;
notify pgrst, 'reload schema';
commit;
