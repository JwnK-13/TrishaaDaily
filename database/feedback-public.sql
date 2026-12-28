begin;
alter table public.td_stream_feedback
 add column if not exists fb_area text not null default 'streaming' check (fb_area in ('streaming','piko')),
 add column if not exists fb_public boolean not null default false,
 add column if not exists fb_topic text;
create index if not exists td_fb_area_recent on public.td_stream_feedback(fb_area,created_at desc,id desc);
create index if not exists td_fb_public_recent on public.td_stream_feedback(fb_area,created_at desc,id desc) where fb_public;
notify pgrst,'reload schema';
commit;
