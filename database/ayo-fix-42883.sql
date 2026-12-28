begin;
create or replace function public.piko_ayo_claim(p_viewer uuid,p_cards text[]) returns jsonb
language plpgsql security definer set search_path = public,pg_temp as $$
declare st jsonb;
begin
 select games->'studio'->'state' into st from public.piko_players where v::text=p_viewer::text for update;
 if st is null or coalesce(cardinality(p_cards),0)<>55 or exists(
   select from unnest(p_cards) as a(id) where greatest(
   coalesce((st#>>array['indexes','roll',a.id])::numeric,0),
   coalesce((st#>>array['indexes','tear',a.id])::numeric,0),
   case when st->'indexes' is null then coalesce((st#>>array['index',a.id])::numeric,0) else 0 end)<=0
 ) then return jsonb_build_object('error','Koleksi belum lengkap.'); end if;
 insert into public.piko_ayo_rewards(viewer) values(p_viewer) on conflict do nothing;
 if not found then return jsonb_build_object('already',true); end if;
 insert into public.piko_achievements(viewer,achievement_id) values(p_viewer,'ayo-collector') on conflict do nothing;
 return jsonb_build_object('claimed',true);
end $$;


revoke all on function public.piko_ayo_claim(uuid,text[]) from public,anon,authenticated;
grant execute on function public.piko_ayo_claim(uuid,text[]) to service_role;

-- Requires piko-festival.sql. Preserve all tickets including redeemed ones.
alter table public.piko_feed_tick add column if not exists ayo_revision bigint not null default 0;
create or replace function public.td_ayo_notify_v2() returns trigger
language plpgsql security definer set search_path=pg_catalog,public as $$
begin
 update public.piko_feed_tick set revision=revision+1,ayo_revision=ayo_revision+1 where singleton;
 return new;
end $$;
revoke all on function public.td_ayo_notify_v2() from public,anon,authenticated;
drop trigger if exists piko_notify_ayo on public.piko_ayo_rewards;
create trigger piko_notify_ayo after insert on public.piko_ayo_rewards for each row execute function public.td_ayo_notify_v2();

insert into public.piko_achievements(viewer,achievement_id)
select viewer,'ayo-collector' from public.piko_ayo_rewards on conflict do nothing;

create or replace function public.td_ayo_claim_v2(p_viewer uuid,p_cards text[]) returns jsonb
language plpgsql security definer set search_path=pg_catalog,public as $$
declare result jsonb; reward jsonb;
begin
 result:=public.piko_ayo_claim(p_viewer,p_cards);
 if result ? 'error' then return result; end if;
 select to_jsonb(r)-'viewer' into strict reward from public.piko_ayo_rewards r where viewer=p_viewer;
 insert into public.piko_achievements(viewer,achievement_id) values(p_viewer,'ayo-collector') on conflict do nothing;
 return result || jsonb_build_object('reward',reward);
end $$;
create or replace function public.td_ayo_recent_v2() returns jsonb
language sql stable security definer set search_path=pg_catalog,public as $$
 select coalesce(jsonb_agg(jsonb_build_object('at',x.claimed_at,'name',x.username,'age',extract(epoch from now()-x.claimed_at)) order by x.claimed_at),'[]'::jsonb)
 from (select r.claimed_at,v.username from public.piko_ayo_rewards r join public.td_viewers v on v.id=r.viewer where r.claimed_at>now()-interval '3 minutes' order by r.claimed_at desc limit 250) x
$$;
revoke all on function public.td_ayo_recent_v2(),public.td_ayo_claim_v2(uuid,text[]) from public,anon,authenticated;
grant execute on function public.td_ayo_recent_v2(),public.td_ayo_claim_v2(uuid,text[]) to service_role;
do $$ begin
 if exists(select from pg_publication where pubname='supabase_realtime' and not puballtables)
 and not exists(select from pg_publication_tables where pubname='supabase_realtime' and schemaname='public' and tablename='piko_feed_tick')
 then alter publication supabase_realtime add table public.piko_feed_tick; end if;
end $$;
notify pgrst,'reload schema';
commit;
