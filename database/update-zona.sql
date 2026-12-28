begin;
create table if not exists public.td_update_zones(
 zone text primary key check(zone in ('main','piko')),
 automatic boolean not null default true,
 mode text not null default 'silent' check(mode in ('silent','optional','force')),
 sent_mode text check(sent_mode in ('silent','optional','force')),
 sent_at timestamptz,
 notice uuid
);
alter table public.td_update_zones enable row level security;
revoke all on public.td_update_zones from public,anon,authenticated;
grant select,update on public.td_update_zones to service_role;
drop policy if exists td_zones_service on public.td_update_zones;
create policy td_zones_service on public.td_update_zones for all to service_role using(true) with check(true);
do $$
declare initial text:='silent';
begin
 if to_regclass('public.td_site_update') is not null then
 select mode into initial from public.td_site_update where id=1;
 end if;
 insert into public.td_update_zones(zone,mode) values('main',coalesce(initial,'silent')),('piko',coalesce(initial,'silent')) on conflict do nothing;
end $$;
create or replace function public.td_update_read() returns jsonb language sql stable security definer set search_path=pg_catalog as $$
 select jsonb_build_object('now',now(),'zones',jsonb_object_agg(zone,jsonb_build_object('automatic',automatic,'mode',mode,'notice',notice,'sent_at',sent_at,'sent_mode',sent_mode))) from public.td_update_zones
$$;
create or replace function public.td_update_write(p_zone text,p_auto boolean,p_mode text,p_send boolean) returns jsonb language plpgsql security definer set search_path=pg_catalog as $$
declare result jsonb;
begin
 if p_send and p_auto then raise exception 'Pilih Manual untuk mengirim';end if;
 update public.td_update_zones z set automatic=p_auto,mode=p_mode,
 sent_mode=case when p_send then p_mode else sent_mode end,
 sent_at=case when p_send then clock_timestamp() else sent_at end,
 notice=case when p_send then gen_random_uuid() else notice end
 where zone=p_zone returning to_jsonb(z) into result;
 if not found then raise exception 'Area tidak valid';end if;
 return result;
end $$;
revoke all on function public.td_update_read(),public.td_update_write(text,boolean,text,boolean) from public,anon,authenticated;
grant execute on function public.td_update_read() to anon,authenticated,service_role;
grant execute on function public.td_update_write(text,boolean,text,boolean) to service_role;
notify pgrst,'reload schema';
commit;
