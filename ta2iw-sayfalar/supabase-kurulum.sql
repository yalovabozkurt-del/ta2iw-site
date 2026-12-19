-- TA2IW üyelik tablosu — Supabase SQL Editor'de bir kez çalıştır.
create table if not exists public.uyelik (
  id          bigserial primary key,
  name        text        not null,
  callsign    text        not null,
  email       text,
  city        text,
  status      text        not null default 'pending' check (status in ('pending','approved')),
  created_at  timestamptz not null default now(),
  approved_at timestamptz
);

-- Aynı çağrı işareti iki kez kayıt olamaz (büyük harfe çevirerek kontrol)
create unique index if not exists uyelik_callsign_uniq on public.uyelik (upper(callsign));

alter table public.uyelik enable row level security;

-- Herkes kayıt açabilir (yalnızca 'pending' olarak)
create policy "kayit ekle" on public.uyelik
  for insert to anon with check (status = 'pending');

-- Herkes yalnızca ONAYLI üyeleri okuyabilir
create policy "onayli uyeleri oku" on public.uyelik
  for select to anon using (status = 'approved');

-- Onaylama: service_role anahtarıyla (panelden) yapılır, anon yapamaz
grant usage on schema public to anon;
grant select, insert on public.uyelik to anon;
grant usage, select on sequence public.uyelik_id_seq to anon;
