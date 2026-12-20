-- Fırsat Radarı: temel tablolar (firsatlar, profiller, kaydedilenler) ve erişim kuralları.
-- Boş bir Supabase projesinde, SQL Editor'de İLK olarak bu dosyayı çalıştırın; ardından 01 → 06'yı sırayla.
-- Tekrar çalıştırmak güvenlidir (if not exists / drop policy if exists).
-- Not: Uygulama anonim oturum kullanır. Supabase > Authentication > Sign In / Providers > "Allow anonymous sign-ins" açık olmalı.


-- 1) İlanlar
create table if not exists public.firsatlar (
  id                       uuid primary key default gen_random_uuid(),
  baslik                   text not null,
  tur                      text not null default 'duyuru'
                           check (tur in ('erasmus','staj','hackathon','burs','yarisma','etkinlik','sinav','duyuru')),
  kurum                    text,
  aciklama                 text,
  detay_linki              text not null,
  basvuru_linki            text,               -- yoksa arayüzde "Başvuru adresi: Belirsiz"
  son_basvuru_tarihi       date,
  basvuru_baslangic_tarihi date,
  etkinlik_tarihi          date,
  yer                      text,
  sehir                    text,
  online                   boolean,
  universite               text not null default 'tumu',  -- okul adı ya da herkes için 'tumu'
  uygun_bolumler           text[] not null default '{}',  -- boşsa bölüm şartı yok
  uygun_siniflar           integer[] not null default '{}',
  dil_sarti_dil            text,
  dil_sarti_seviye         text check (dil_sarti_seviye in ('A1','A2','B1','B2','C1','C2')),
  kaynak_id                text,               -- toplayıcı kaynağı (ör. 'banu', 'tubitak')
  son_kontrol_tarihi       timestamptz default now(),
  olusturma_tarihi         timestamptz not null default now()
);
create index if not exists firsatlar_son_basvuru on public.firsatlar (son_basvuru_tarihi);
create index if not exists firsatlar_tur on public.firsatlar (tur);

alter table public.firsatlar enable row level security;
drop policy if exists "herkes ilanları okur" on public.firsatlar;
create policy "herkes ilanları okur" on public.firsatlar for select to anon, authenticated using (true);
-- Ekleme/güncelleme: toplayıcı service_role anahtarıyla (RLS'i aşar), yöneticiler 05 dosyasındaki kurallarla.

-- 2) Öğrenci profili (id = Supabase oturum kullanıcısı, anonim de olabilir)
create table if not exists public.profiller (
  id                 uuid primary key default auth.uid() references auth.users (id) on delete cascade,
  ad                 text,
  universite         text,
  bolum              text,
  sinif              integer check (sinif between 0 and 7),
  sehir              text,
  ilgi_alanlari      text[] not null default '{}',
  dil                text,
  dil_seviyesi       text check (dil_seviyesi in ('A1','A2','B1','B2','C1','C2')),
  hatirlatma_tercihi text not null default 'tarayici' check (hatirlatma_tercihi in ('eposta','tarayici','kapali')),
  olusturma_tarihi   timestamptz not null default now()
);

alter table public.profiller enable row level security;
drop policy if exists "kendi profili" on public.profiller;
create policy "kendi profili" on public.profiller for all to authenticated
  using (id = auth.uid()) with check (id = auth.uid());

-- 3) Kaydedilen ilanlar ve başvuru durumu
create table if not exists public.kaydedilenler (
  ogrenci_id               uuid not null default auth.uid() references auth.users (id) on delete cascade,
  firsat_id                uuid not null references public.firsatlar (id) on delete cascade,
  kaydetme_tarihi          timestamptz not null default now(),
  durum                    text not null default 'kaydedildi' check (durum in ('kaydedildi','basvurdum','sonuc_bekliyor')),
  hatirlatma_7g_gonderildi boolean not null default false,
  hatirlatma_1g_gonderildi boolean not null default false,
  primary key (ogrenci_id, firsat_id)
);

alter table public.kaydedilenler enable row level security;
drop policy if exists "kendi kayıtları" on public.kaydedilenler;
create policy "kendi kayıtları" on public.kaydedilenler for all to authenticated
  using (ogrenci_id = auth.uid()) with check (ogrenci_id = auth.uid());
