-- Kadro (akademik kadro / araştırma görevlisi) ve Yüksek lisans ilanları için şema değişikliği.
-- Supabase > SQL Editor'de ÖNCE bu dosyayı çalıştırın, ardından 02-kadro-yukseklisans-veri.sql dosyasını.
-- Tekrar çalıştırmak güvenlidir. Uygulama bu değişiklik yapılmadan da sorunsuz çalışır; yeni filtreler veri geldikçe görünür.

-- 1) "tur" sütununa iki yeni değer: kadro, yukseklisans
--    Sütun enum ise enum'a değer eklenir; CHECK kısıtıyla korunuyorsa kısıt yenilenir.
do $$
declare
  tur_tipi oid;
  k record;
begin
  select a.atttypid into tur_tipi
  from pg_attribute a
  where a.attrelid = 'public.firsatlar'::regclass and a.attname = 'tur';

  if (select typtype from pg_type where oid = tur_tipi) = 'e' then
    execute format('alter type %s add value if not exists %L', tur_tipi::regtype, 'kadro');
    execute format('alter type %s add value if not exists %L', tur_tipi::regtype, 'yukseklisans');
  else
    for k in
      select conname from pg_constraint
      where conrelid = 'public.firsatlar'::regclass and contype = 'c'
        and pg_get_constraintdef(oid) ~ '\mtur\M'
    loop
      execute format('alter table public.firsatlar drop constraint %I', k.conname);
    end loop;
    alter table public.firsatlar add constraint firsatlar_tur_check check (
      tur in ('erasmus','staj','hackathon','burs','yarisma','etkinlik','sinav','duyuru','kadro','yukseklisans')
    );
  end if;
end $$;

-- 2) İlan alanları
alter table public.firsatlar
  add column if not exists seviyeler text[] not null default '{}',  -- başvurabilecek öğrenim seviyeleri; boşsa şart yok
  add column if not exists kurum_tipi text,                         -- devlet_universitesi, vakif_universitesi, kamu, ozel_sektor, vakif_dernek, diger
  add column if not exists sinav_sarti text;                        -- ör. "ALES en az 70, YDS en az 50"

alter table public.firsatlar drop constraint if exists firsatlar_seviyeler_check;
alter table public.firsatlar add constraint firsatlar_seviyeler_check
  check (seviyeler <@ array['onlisans','lisans','mezun','yukseklisans','doktora']::text[]);

alter table public.firsatlar drop constraint if exists firsatlar_kurum_tipi_check;
alter table public.firsatlar add constraint firsatlar_kurum_tipi_check
  check (kurum_tipi is null or kurum_tipi in ('devlet_universitesi','vakif_universitesi','kamu','ozel_sektor','vakif_dernek','diger'));

-- 3) Öğrencinin öğrenim durumu (uygunluk kontrolündeki "seviye" satırı için)
alter table public.profiller
  add column if not exists ogrenim_durumu text;

alter table public.profiller drop constraint if exists profiller_ogrenim_durumu_check;
alter table public.profiller add constraint profiller_ogrenim_durumu_check
  check (ogrenim_durumu is null or ogrenim_durumu in ('onlisans','lisans','mezun','yukseklisans','doktora'));
