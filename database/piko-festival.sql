begin;
alter table public.td_viewers add column if not exists piko_hidden boolean not null default false;
alter table public.piko_chat_messages add column if not exists reply_to bigint references public.piko_chat_messages(id) on delete set null;
create index if not exists piko_reply_idx on public.piko_chat_messages(reply_to);
create table if not exists public.piko_ayo_rewards(
 viewer uuid primary key references public.td_viewers(id) on delete cascade,
 claimed_at timestamptz not null default now(), used_at timestamptz, show_id uuid, show_title text
);
create index if not exists piko_ayo_recent on public.piko_ayo_rewards(claimed_at desc);
alter table public.piko_ayo_rewards enable row level security;
revoke all on public.piko_ayo_rewards from public,anon,authenticated;
grant select on public.piko_ayo_rewards to service_role;

-- Only server-supplied official IDs can count. A single insert owns all three rewards.
create or replace function public.piko_ayo_claim(p_viewer uuid,p_cards text[]) returns jsonb
language plpgsql security definer set search_path = public,pg_temp as $$
declare st jsonb;
begin
 select games->'studio'->'state' into st from public.piko_players where v=p_viewer for update;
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

create or replace function public.piko_ayo_redeem(p_viewer uuid,p_event uuid,p_digest text) returns jsonb
language plpgsql security definer set search_path = public,pg_temp as $$
declare showname text;
begin
 perform 1 from public.piko_ayo_rewards where viewer=p_viewer and used_at is null for update;
 if not found then return jsonb_build_object('error','Tiket tidak tersedia atau sudah digunakan.'); end if;
 perform 1 from public.td_viewers where id=p_viewer and nullif(trim(td_email),'') is not null for update;
 if not found then return jsonb_build_object('error','Lengkapi email profil dahulu.'); end if;
 select title into showname from public.td_events where id=p_event and not free and state in ('scheduled','live') for update;
 if not found then return jsonb_build_object('error','Pilih show berbayar yang terjadwal atau live.'); end if;
 if exists(select from public.td_passes where viewer=p_viewer and event_id=p_event and not revoked) then
 return jsonb_build_object('error','Kamu sudah memiliki akses.'); end if;
 update public.piko_store set stock=stock-1 where event=p_event and active and stock>0;
 if not found then return jsonb_build_object('error','Stok tiket habis atau penjualan ditutup.'); end if;
 insert into public.td_passes(event_id,viewer,digest,hint) values(p_event,p_viewer,p_digest,right(p_digest,6));
 update public.piko_ayo_rewards set used_at=now(),show_id=p_event,show_title=showname where viewer=p_viewer;
 return jsonb_build_object('ok',true);
end $$;
revoke execute on function public.piko_ayo_claim(uuid,text[]),public.piko_ayo_redeem(uuid,uuid,text) from public,anon,authenticated;
grant execute on function public.piko_ayo_claim(uuid,text[]),public.piko_ayo_redeem(uuid,uuid,text) to service_role;

-- Broadcast only a revision number, never viewer IDs or chat text.
create table if not exists public.piko_feed_tick(singleton boolean primary key check(singleton), revision bigint not null default 0);
insert into public.piko_feed_tick(singleton) values(true) on conflict do nothing;
alter table public.piko_feed_tick enable row level security;
revoke all on public.piko_feed_tick from public,anon,authenticated;
grant select on public.piko_feed_tick to anon,authenticated,service_role;
drop policy if exists piko_tick_read on public.piko_feed_tick;
create policy piko_tick_read on public.piko_feed_tick for select using(true);
create or replace function public.piko_feed_notify() returns trigger language plpgsql security definer set search_path=public,pg_temp as $$
begin
 update public.piko_feed_tick set revision=revision+1 where singleton;
 if tg_table_name='piko_card_news' then
  delete from public.piko_card_news where id < (select id from public.piko_card_news order by id desc offset 24 limit 1);
 end if;
 return null;
end $$;
drop trigger if exists piko_notify_card on public.piko_card_news;
create trigger piko_notify_card after insert on public.piko_card_news for each statement execute function public.piko_feed_notify();
drop trigger if exists piko_notify_ayo on public.piko_ayo_rewards;
create trigger piko_notify_ayo after insert on public.piko_ayo_rewards for each row execute function public.piko_feed_notify();
do $$ begin
 if exists(select from pg_publication where pubname='supabase_realtime' and not puballtables)
 and not exists(select from pg_publication_tables where pubname='supabase_realtime' and schemaname='public' and tablename='piko_feed_tick')
 then alter publication supabase_realtime add table public.piko_feed_tick; end if;
end $$;
-- Trim the notification log only. Never modify ownership or the index.
delete from public.piko_card_news where id < (select id from public.piko_card_news order by id desc offset 24 limit 1);
notify pgrst,'reload schema';
commit;
