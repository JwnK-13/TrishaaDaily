begin;
create table if not exists public.piko_ultra_feed(
 id bigint primary key,viewer uuid not null references public.td_viewers(id) on delete cascade,
 member text not null,rank smallint not null check(rank=9),custom jsonb,created_at timestamptz not null);
create table if not exists public.piko_gallery_pin(
 slot int primary key check(slot=1),viewer uuid references public.td_viewers(id) on delete cascade);
alter table public.piko_ultra_feed enable row level security;
alter table public.piko_gallery_pin enable row level security;
revoke all on public.piko_ultra_feed,public.piko_gallery_pin from public,anon,authenticated;
grant select on public.piko_ultra_feed to service_role;
grant select,insert,update,delete on public.piko_gallery_pin to service_role;
create or replace function public.piko_store_ultra() returns trigger language plpgsql security definer set search_path='' as $$
begin
 perform pg_advisory_xact_lock(8589433);
 insert into public.piko_ultra_feed values(new.id,new.viewer,new.member,new.rank,new.custom,new.created_at) on conflict do nothing;
 delete from public.piko_ultra_feed where id < (select id from public.piko_ultra_feed order by id desc offset 24 limit 1);
 return new;
end $$;
revoke all on function public.piko_store_ultra() from public,anon,authenticated;
create or replace trigger piko_record_ultra after insert on public.piko_card_news for each row when(new.rank=9) execute function public.piko_store_ultra();
insert into public.piko_ultra_feed select id,viewer,member,rank,custom,created_at from public.piko_card_news where rank=9 order by id desc limit 25 on conflict do nothing;
create or replace function public.piko_gallery_page(p_start integer)
returns table(viewer uuid,selected_title text,featured_cards jsonb,pinned boolean)
language sql stable security invoker set search_path='' as $$
 select m.viewer,m.selected_title::text,m.featured_cards,(g.viewer is not null)
 from public.piko_profile_meta m join public.piko_players p on p.v::text=m.viewer::text
 left join public.piko_gallery_pin g on g.viewer=m.viewer
 where m.featured_cards <> '[]'::jsonb and exists (
 select 1 from jsonb_array_elements(coalesce(p.games#>'{studio,state,owned}','[]'::jsonb)) c where m.featured_cards @> jsonb_build_array(c->'id'))
 order by (g.viewer is not null) desc,m.updated_at desc,m.viewer limit 11 offset greatest(0,p_start)
$$;
revoke all on function public.piko_gallery_page(integer) from public,anon,authenticated;
grant execute on function public.piko_gallery_page(integer) to service_role;
notify pgrst,'reload schema';
commit;

