-- Kullanıcı geri bildirimleriyle gelen özellikler için şema. Tekrar çalıştırmak güvenlidir.
-- Supabase > SQL Editor'de 01 ve 03'ten sonra çalıştırın.
-- Uygulama bu dosya çalıştırılmadan da açılır; yeni alanlar ve formlar dosya çalıştırılınca devreye girer.

-- 1) İlanlar: eklenme zamanı ("Yeni" etiketi, "en yeni" sıralaması) ve not ortalaması şartı
alter table public.firsatlar
  add column if not exists eklenme_tarihi timestamptz,
  add column if not exists min_gano numeric(3, 2);

-- Var olan ilanlar "yeni" görünmesin: eklenme zamanını son kontrol tarihinden 3 gün öncesine çek
update public.firsatlar
set eklenme_tarihi = coalesce(son_kontrol_tarihi::timestamptz, now()) - interval '3 days'
where eklenme_tarihi is null;
alter table public.firsatlar alter column eklenme_tarihi set default now();
alter table public.firsatlar alter column eklenme_tarihi set not null;
create index if not exists firsatlar_eklenme_tarihi on public.firsatlar (eklenme_tarihi desc);

alter table public.firsatlar drop constraint if exists firsatlar_min_gano_check;
alter table public.firsatlar add constraint firsatlar_min_gano_check check (min_gano is null or (min_gano > 0 and min_gano <= 4));

-- 2) Profil: bölüm adı (serbest metin) ve not ortalaması
alter table public.profiller
  add column if not exists bolum_adi text,
  add column if not exists gano numeric(3, 2);

alter table public.profiller drop constraint if exists profiller_gano_check;
alter table public.profiller add constraint profiller_gano_check check (gano is null or (gano >= 0 and gano <= 4));

-- 3) İlgi alanlarına "kadro" ve "yukseklisans" türleri
--    ilgi_alanlari bir enum dizisiyse enum'a değer eklenir; CHECK kısıtıyla korunuyorsa kısıt yenilenir.
do $$
declare
  eleman_tipi oid;
  k record;
begin
  select t.typelem into eleman_tipi
  from pg_attribute a join pg_type t on t.oid = a.atttypid
  where a.attrelid = 'public.profiller'::regclass and a.attname = 'ilgi_alanlari';

  if eleman_tipi is not null and (select typtype from pg_type where oid = eleman_tipi) = 'e' then
    execute format('alter type %s add value if not exists %L', eleman_tipi::regtype, 'kadro');
    execute format('alter type %s add value if not exists %L', eleman_tipi::regtype, 'yukseklisans');
  else
    for k in
      select conname from pg_constraint
      where conrelid = 'public.profiller'::regclass and contype = 'c'
        and pg_get_constraintdef(oid) ~ '\milgi_alanlari\M'
    loop
      execute format('alter table public.profiller drop constraint %I', k.conname);
    end loop;
    alter table public.profiller add constraint profiller_ilgi_alanlari_check check (
      ilgi_alanlari <@ array['erasmus','staj','hackathon','burs','yarisma','etkinlik','sinav','duyuru','kadro','yukseklisans']::text[]
    );
  end if;
end $$;

-- 4) Kayıtlar: öğrencinin kendi notu
alter table public.kaydedilenler add column if not exists notum text;

-- 5) İlan bildirimleri ("Bu ilan hatalı / süresi geçmiş")
create table if not exists public.ilan_bildirimleri (
  id uuid primary key default gen_random_uuid(),
  firsat_id uuid not null references public.firsatlar (id) on delete cascade,
  ogrenci_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  neden text not null check (neden in ('suresi_gecmis', 'yanlis_bilgi', 'link_calismiyor', 'uygunsuz', 'diger')),
  aciklama text check (char_length(aciklama) <= 1000),
  olusturma timestamptz not null default now(),
  durum text not null default 'yeni' check (durum in ('yeni', 'incelendi', 'duzeltildi'))
);
alter table public.ilan_bildirimleri enable row level security;
drop policy if exists "kendi bildirimini ekler" on public.ilan_bildirimleri;
create policy "kendi bildirimini ekler" on public.ilan_bildirimleri
  for insert to authenticated with check (ogrenci_id = auth.uid());
drop policy if exists "kendi bildirimini görür" on public.ilan_bildirimleri;
create policy "kendi bildirimini görür" on public.ilan_bildirimleri
  for select to authenticated using (ogrenci_id = auth.uid());

-- 6) Etkinlik/ilan önerileri (kulüpler ve öğrenciler). Onaylanınca firsatlar tablosuna elle aktarılır.
create table if not exists public.ilan_onerileri (
  id uuid primary key default gen_random_uuid(),
  ogrenci_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  baslik text not null check (char_length(baslik) between 5 and 140),
  tur text not null check (tur in ('erasmus','staj','hackathon','burs','yarisma','etkinlik','sinav','duyuru','kadro','yukseklisans')),
  kurum text check (char_length(kurum) <= 140),
  universite text,
  link text not null check (link ~ '^https?://'),
  son_basvuru_tarihi date,
  etkinlik_tarihi date,
  yer text check (char_length(yer) <= 140),
  aciklama text check (char_length(aciklama) <= 1000),
  iletisim text check (char_length(iletisim) <= 140),
  olusturma timestamptz not null default now(),
  durum text not null default 'bekliyor' check (durum in ('bekliyor', 'onaylandi', 'reddedildi'))
);
alter table public.ilan_onerileri enable row level security;
drop policy if exists "kendi önerisini ekler" on public.ilan_onerileri;
create policy "kendi önerisini ekler" on public.ilan_onerileri
  for insert to authenticated with check (ogrenci_id = auth.uid());
drop policy if exists "kendi önerisini görür" on public.ilan_onerileri;
create policy "kendi önerisini görür" on public.ilan_onerileri
  for select to authenticated using (ogrenci_id = auth.uid());

-- 7) E-posta hatırlatma betiği (scripts/hatirlat) için gönderim kaydı
alter table public.kaydedilenler
  add column if not exists eposta_7g_gonderildi boolean not null default false,
  add column if not exists eposta_1g_gonderildi boolean not null default false;

-- 8) Veri düzeltmeleri (incelemede görülen çelişkiler). Elle düzeltilen satır toplayıcı tarafından ezilmesin diye otomatik = false.
update public.firsatlar
set etkinlik_tarihi = '2026-12-25', yer = 'CoZone Ankara', sehir = 'Ankara', online = false, otomatik = false
where baslik = 'Tech&Dev Talks Ankara 2026' and etkinlik_tarihi is null;

-- Erasmus Mundus ortak yüksek lisans programları: lisans diploması gerekir (son sınıflar başvurabilir)
update public.firsatlar
set seviyeler = array['lisans', 'mezun', 'yukseklisans', 'doktora']
where baslik ilike 'Erasmus Mundus%' and coalesce(array_length(seviyeler, 1), 0) = 0;
