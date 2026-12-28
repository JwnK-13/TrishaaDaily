begin;
create table if not exists public.td_visits_v1(
 ref uuid not null, started timestamptz not null, seen timestamptz not null,
 account text, label text not null, device text, primary key(ref,started));
create index if not exists td_visits_seen on public.td_visits_v1(seen);
alter table public.td_visits_v1 enable row level security;
revoke all on public.td_visits_v1 from public,anon,authenticated;
create or replace function public.td_visit_tick() returns trigger language plpgsql security definer set search_path=pg_catalog,public as $$
declare v public.td_visits_v1;
begin
 select * into v from public.td_visits_v1 where ref=new.ref order by started desc limit 1;
 if v.seen>new.seen then return new; end if;
 if v.seen>=new.seen-interval '45 seconds' and v.account is not distinct from new.account then
 update public.td_visits_v1 set seen=new.seen,label=new.label,device=new.device where ref=new.ref and started=v.started;
 else
 insert into public.td_visits_v1 values(new.ref,new.seen,new.seen,new.account,new.label,new.device) on conflict do nothing;
 end if;
 if random()<0.005 then delete from public.td_visits_v1 where seen<now()-interval '7 days';end if;
 return new;
end $$;
drop trigger if exists td_visit_tick on public.td_presence_v1;
create trigger td_visit_tick after insert or update of seen on public.td_presence_v1 for each row execute function public.td_visit_tick();
insert into public.td_visits_v1 select ref,seen,seen,account,label,device from public.td_presence_v1 p where seen>=now()-interval '45 seconds' and not exists(select 1 from public.td_visits_v1 v where v.ref=p.ref) on conflict do nothing;
create or replace function public.td_hours_v1(p_offset integer) returns jsonb language plpgsql security definer set search_path=pg_catalog,public as $$
declare lo timestamptz; hi timestamptz; people jsonb;
begin
 if p_offset is null or p_offset not between -2 and 167 then raise exception 'Jam tidak valid';end if;
 lo:=case when p_offset<0 then now()-interval '1 hour' else (date_trunc('hour',now() at time zone 'UTC') at time zone 'UTC') - make_interval(hours=>p_offset) end;
 hi:=lo+interval '1 hour';
 if p_offset<>-2 then
 select jsonb_agg(t order by t.last_seen desc) into people from (
 select (array_agg(label order by seen desc))[1] as name, account is not null as registered,
 count(*) as sessions,min(greatest(started,lo)) as first_seen,max(least(seen,hi)) as last_seen,
 string_agg(distinct device,', ') as devices
 from public.td_visits_v1 where started<hi and seen>=lo
 group by account,case when account is null then ref end) t;
 end if;
 return jsonb_build_object('at',now(),'lo',lo,'hi',least(hi,now()),'people',coalesce(people,'[]'::jsonb),
 'starts',(select jsonb_object_agg(ref,started) from (select distinct on (ref) ref,started from public.td_visits_v1 where seen>=now()-interval '45 seconds' order by ref,started desc) s));
end $$;
alter table public.piko_chat_messages add column if not exists pinned boolean not null default false;
create unique index if not exists piko_single_pin on public.piko_chat_messages(pinned) where pinned;
create or replace function public.td_pin_v1(p_id bigint,p_set boolean) returns boolean language plpgsql security definer set search_path=pg_catalog,public as $$
begin
 perform pg_advisory_xact_lock(28122026,41);
 if p_set then
 update public.piko_chat_messages set pinned=false where pinned;
 update public.piko_chat_messages set pinned=true where id=p_id and deleted is false;
 if not found then raise exception 'Pesan sudah tidak tersedia';end if;
 else
 update public.piko_chat_messages set pinned=false where pinned and id=p_id;
 end if;
 return true;
end $$;
create or replace function public.td_chat_page_v1() returns jsonb language sql stable security definer set search_path=pg_catalog,public as $$
 select jsonb_build_object('items',(select jsonb_agg(t order by id) from (select id,viewer,body,created_at,reply_to from public.piko_chat_messages where deleted is false order by id desc limit 80)t),
 'pin',(select jsonb_build_object('id',id,'body',body,'viewer',viewer) from public.piko_chat_messages where pinned and deleted is false))
$$;
revoke all on function public.td_visit_tick(),public.td_hours_v1(integer),public.td_pin_v1(bigint,boolean),public.td_chat_page_v1() from public,anon,authenticated;
grant execute on function public.td_hours_v1(integer),public.td_pin_v1(bigint,boolean),public.td_chat_page_v1() to service_role;
notify pgrst,'reload schema';
commit;
