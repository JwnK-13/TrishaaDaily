-- Jalankan di Supabase > SQL Editor (sekali saja)
create table photos(id bigint generated always as identity primary key, url text not null, path text, caption text, featured boolean default false, created_at timestamptz default now());
create table tweets(id text primary key, text text, url text, likes int, reposts int, replies int, created_at timestamptz, updated_at timestamptz default now());
create table live_status(id int primary key, is_live boolean default false, url text, title text, updated_at timestamptz default now());
create table replays(id bigint generated always as identity primary key, title text not null, date_text text, platform text default 'IDN', url text not null, note text, created_at timestamptz default now());
insert into live_status(id) values (1);
alter table photos enable row level security; alter table tweets enable row level security; alter table live_status enable row level security; alter table replays enable row level security;
-- semua orang boleh BACA; hanya admin (login) yang boleh TULIS. Bot memakai service key (melewati RLS).
create policy r_photos on photos for select using (true); create policy w_photos on photos for all to authenticated using (true) with check (true);
create policy r_tweets on tweets for select using (true);
create policy r_live on live_status for select using (true);
create policy r_replays on replays for select using (true); create policy w_replays on replays for all to authenticated using (true) with check (true);
-- bucket foto publik
insert into storage.buckets(id,name,public) values ('photos','photos',true);
create policy p_read on storage.objects for select using (bucket_id='photos');
create policy p_write on storage.objects for all to authenticated using (bucket_id='photos') with check (bucket_id='photos');
