-- Yapay zekâ ile ilan şartlarını doldurma (scripts/topla/yz-doldur.mjs) için kolonlar. Tekrar çalıştırmak güvenlidir.
-- Supabase > SQL Editor'de 01, 03 ve 04'ten sonra çalıştırın.
--
-- Betik her ilanı bir kez okur; yalnızca boş olan şart alanlarını doldurur (uygun_bolumler, uygun_siniflar,
-- seviyeler, min_gano, şehir/online, tarihler, dil şartı...). Elle girilmiş değerleri ezmez.

alter table public.firsatlar
  add column if not exists yz_ozet     text,        -- kartta gösterilen tek cümlelik özet
  add column if not exists yz_guven    text,        -- 'yuksek' | 'orta' | 'dusuk'
  add column if not exists yz_ilgili   boolean,     -- false: model bunu öğrenciye yönelik bir fırsat saymadı (silinmez, listelenir)
  add column if not exists yz_ham      jsonb,       -- modelin ham cevabı (hata ayıklama)
  add column if not exists yz_hata     text,
  add column if not exists yz_islendi  timestamptz; -- null = henüz işlenmedi

alter table public.firsatlar drop constraint if exists firsatlar_yz_guven_check;
alter table public.firsatlar add constraint firsatlar_yz_guven_check check (yz_guven is null or yz_guven in ('yuksek', 'orta', 'dusuk'));

create index if not exists firsatlar_yz_islendi on public.firsatlar (yz_islendi) where yz_islendi is null;

-- Doğrulama (betik çalıştıktan sonra):
-- select count(*) toplam,
--        count(*) filter (where yz_islendi is not null) islenen,
--        count(*) filter (where yz_hata is not null) hatali,
--        count(*) filter (where yz_guven = 'dusuk') dusuk_guven,
--        count(*) filter (where cardinality(uygun_bolumler) > 0) bolum_sartli,
--        count(*) filter (where cardinality(uygun_siniflar) > 0) sinif_sartli,
--        count(*) filter (where yz_ilgili = false) ilgisiz
-- from public.firsatlar;
