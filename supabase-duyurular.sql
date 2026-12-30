-- TA2IW duyurular tablosu — Supabase SQL Editor'de bir kez çalıştır.
-- Kaynaklar sayfasındaki "Duyurular" bölümü bu tablodan okunur;
-- yönetim panelinden (yonetim.html) duyuru eklenir, gizlenir, silinir.

create table if not exists public.duyurular (
  id          bigserial primary key,
  etiket      text        not null default 'Duyuru',
  baslik      text        not null,
  metin       text        not null,
  tarih_metni text        not null default 'Güncel',
  gizli       boolean     not null default false,
  created_at  timestamptz not null default now()
);

create index if not exists duyurular_created_idx on public.duyurular (created_at desc);

alter table public.duyurular enable row level security;

-- Herkes yalnızca GİZLİ OLMAYAN duyuruları okuyabilir
drop policy if exists "duyurulari oku" on public.duyurular;
create policy "duyurulari oku" on public.duyurular
  for select to anon using (gizli = false);

-- Ekleme / gizleme / silme: yönetim paneli (anon) yapar.
-- (Panel şifresi istemci tarafında; gerçek gizlilik gerekirse service_role kullan.)
drop policy if exists "duyuru ekle" on public.duyurular;
create policy "duyuru ekle" on public.duyurular
  for insert to anon with check (true);

drop policy if exists "duyuru guncelle" on public.duyurular;
create policy "duyuru guncelle" on public.duyurular
  for update to anon using (true) with check (true);

drop policy if exists "duyuru sil" on public.duyurular;
create policy "duyuru sil" on public.duyurular
  for delete to anon using (true);

grant usage on schema public to anon;
grant select, insert, update, delete on public.duyurular to anon;
grant usage, select on sequence public.duyurular_id_seq to anon;

-- İlk duyurular (tablo boşsa bir kez eklenir)
insert into public.duyurular (etiket, baslik, metin, tarih_metni)
select * from (values
  ('Röle', 'Röle bilgileri', 'Güncel röle frekansları ve ton bilgileri için <a href="roleler.html">Röleler &amp; DMR</a> sayfasına bakın. Frekanslar değişebilir.', 'Güncel'),
  ('Firmware', 'Firmware güncellemeleri', 'Cihazınıza güncelleme yapmadan önce üreticinin resmi duyurusunu ve sürüm notlarını okuyun.', 'Hatırlatma'),
  ('Etkinlik', 'Çevrim ve saha günleri', 'Yerel çevrim ve saha günü duyuruları burada yayınlanır.', 'Duyuru')
) as v(etiket, baslik, metin, tarih_metni)
where not exists (select 1 from public.duyurular);
