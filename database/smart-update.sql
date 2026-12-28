begin;
create table if not exists public.td_site_update (
 id integer primary key check(id=1),
 mode text not null check(mode in ('silent','optional','force'))
);
alter table public.td_site_update enable row level security;
revoke all on public.td_site_update from public,anon,authenticated;
drop policy if exists td_site_update_service on public.td_site_update;
create policy td_site_update_service on public.td_site_update for all to service_role using (true) with check (true);
grant select,update on public.td_site_update to service_role;
insert into public.td_site_update values (1,'silent') on conflict do nothing;
notify pgrst,'reload schema';
commit;
