begin;
create table if not exists public.td_presence_v1 (
 sid text primary key, ref uuid not null unique default gen_random_uuid(),
 actor text not null, account text, label text not null, device text, address text,
 page text, caption text, seen timestamptz not null default now(), watched timestamptz,
 show_id text, unique(actor,sid)
);
create index if not exists td_presence_seen on public.td_presence_v1(seen);
create table if not exists public.td_suspensions_v1(
 actor text primary key, ref uuid not null unique default gen_random_uuid(), label text not null, until_at timestamptz not null
);
create table if not exists public.td_incidents_v1(
 at_time timestamptz default now(), label text, activity text, device text
);
create index if not exists td_incidents_time on public.td_incidents_v1(at_time);
alter table public.td_presence_v1 enable row level security;
alter table public.td_suspensions_v1 enable row level security;
alter table public.td_incidents_v1 enable row level security;
revoke all on public.td_presence_v1,public.td_suspensions_v1,public.td_incidents_v1 from public,anon,authenticated;
grant all on public.td_presence_v1,public.td_suspensions_v1,public.td_incidents_v1 to service_role;

create or replace function public.td_monitor_v1(p jsonb) returns jsonb
language plpgsql security invoker set search_path=public,pg_temp as $$
declare
 op text:=p->>'op'; who text:=p->>'actor'; fingerprint text:=p->>'sid';
 item public.td_presence_v1%rowtype;
 cutoff timestamptz:=now()-interval '45 seconds';
 action_label text;
begin
 if op='list' or random()<0.01 then
  delete from td_presence_v1 where seen < now()-interval '5 minutes';
  delete from td_suspensions_v1 where until_at<=now();
  delete from td_incidents_v1 where at_time<now()-interval '7 days';
 end if;
 if op='list' then
  return jsonb_build_object('online',coalesce((select jsonb_agg(jsonb_build_object(
   'ref',t.ref,'name',t.label,'account',t.account is not null,'email',to_jsonb(v)->>'email',
   'device',t.device,'ip',t.address,'page',t.page,'title',t.caption,
   'age',greatest(0,extract(epoch from now()-t.seen)::int),'watching',coalesce(t.watched>cutoff,false),
   'blocked',b.until_at>now()) order by t.seen desc)
   from td_presence_v1 t left join td_viewers v on t.account=v.id::text
   left join td_suspensions_v1 b on b.actor=t.actor where t.seen>cutoff),'[]'::jsonb),
   'blocks',coalesce((select jsonb_agg(jsonb_build_object('ref',ref,'name',label,'until',until_at) order by until_at desc) from td_suspensions_v1 where until_at>now()),'[]'::jsonb),
   'history',coalesce((select jsonb_agg(h order by h.at_time desc) from (select * from td_incidents_v1 order by at_time desc limit 100) h),'[]'::jsonb));
 end if;
 if op='unblock' then
  delete from td_suspensions_v1 where ref=(p->>'ref')::uuid returning label into action_label;
  if found then insert into td_incidents_v1(label,activity) values(action_label,'Blokir dibuka');end if;
  return '{}'::jsonb;
 end if;
 if op in ('block','kick') then
  select * into item from td_presence_v1 where ref=(p->>'ref')::uuid and seen>cutoff;
  if not found then return '{"error":"offline"}';end if;
  who:=item.actor;
 end if;
 if who is null then raise exception 'actor missing';end if;
 perform pg_advisory_xact_lock(hashtextextended(who,0));
 if op='kick' then
  if item.account is null then return '{"error":"offline"}';end if;
  delete from td_sessions where digest=item.sid and viewer::text=item.account;
  delete from td_presence_v1 where sid=item.sid;
  insert into td_incidents_v1(label,activity,device) values(item.label,'Sesi diputus admin',item.device);
  return '{}'::jsonb;
 elsif op='block' then
  insert into td_suspensions_v1(actor,label,until_at) values(who,item.label,now()+make_interval(mins=>(p->>'minutes')::int))
   on conflict(actor) do update set until_at=excluded.until_at;
  update td_presence_v1 set watched=null where actor=who;
  insert into td_incidents_v1(label,activity,device) values(item.label,'Blokir '||(p->>'minutes')||' menit',item.device);
  return '{}'::jsonb;
 elsif op='leave' then
  delete from td_presence_v1 where sid=fingerprint and actor=who;return '{}'::jsonb;
 end if;
 if exists(select 1 from td_suspensions_v1 where actor=who and until_at>now()) then return '{"error":"blocked"}';end if;
 if op='check' then return '{}'::jsonb;end if;
 if op not in ('visit','watch') then raise exception 'invalid op';end if;
 if p->>'account' is not null and not exists(select 1 from td_sessions where digest=fingerprint and viewer::text=(p->>'account') and expires>now()) then return '{"error":"expired"}';end if;
 insert into td_presence_v1(sid,actor,account,label,device,address,page,caption)
 values(fingerprint,who,p->>'account',p->>'name',p->>'device',p->>'ip',p->>'page',p->>'title')
 on conflict(sid) do update set seen=now(),address=excluded.address,device=excluded.device,page=excluded.page,caption=excluded.caption;
 if op='watch' then
  if exists(select 1 from td_presence_v1 where actor=who and sid<>fingerprint and watched>cutoff) then
   if not exists(select 1 from td_incidents_v1 where label=p->>'name' and activity='Sesi ganda ditolak' and at_time>now()-interval '1 minute') then
    insert into td_incidents_v1(label,activity,device) values(p->>'name','Sesi ganda ditolak',p->>'device');
   end if;
   return '{"error":"duplicate"}';
  end if;
  update td_presence_v1 set watched=now(),show_id=p->>'event' where sid=fingerprint;
 end if;
 return '{}'::jsonb;
end $$;
revoke all on function public.td_monitor_v1(jsonb) from public,anon,authenticated;
grant execute on function public.td_monitor_v1(jsonb) to service_role;
notify pgrst,'reload schema';
commit;
