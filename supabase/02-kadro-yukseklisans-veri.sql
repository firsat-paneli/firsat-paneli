-- Kadro ve Yüksek lisans örnek ilanları. 01-kadro-yukseklisans-sema.sql'den SONRA, ayrı bir çalıştırmada kullanın.
-- 19 Aralık 2026'da doğrulandı. Bilinmeyen alanlar NULL (uygulamada "Belirsiz").
--   ODTÜ: https://ilan.memurlar.net/ilan/87242
--   Alanya ALKÜ: Kamu İlan Portalı / kpss.digital özeti
--   İzmir Tınaztepe: https://www.anadolu.edu.tr/uploads/anadolu/files/kurum_disi_duyuru/6b1ba60a6d3ec.pdf

begin;

delete from firsatlar where baslik in (
  'ODTÜ 30 araştırma görevlisi alımı',
  'Alanya Alaaddin Keykubat Üniversitesi öğretim elemanı alımı',
  'İzmir Tınaztepe Üniversitesi bahar dönemi yüksek lisans başvuruları'
);

insert into firsatlar (
  baslik, tur, kurum, aciklama, detay_linki, basvuru_linki,
  basvuru_baslangic_tarihi, son_basvuru_tarihi, etkinlik_tarihi,
  sehir, online, universite, uygun_bolumler, uygun_siniflar, son_kontrol_tarihi,
  seviyeler, kurum_tipi, sinav_sarti
) values
('ODTÜ 30 araştırma görevlisi alımı', 'kadro', 'Orta Doğu Teknik Üniversitesi',
   'Fen-edebiyat, mühendislik ve mimarlık bölümlerine 2547 sayılı Kanun 50/d kapsamında araştırma görevlisi alımı. Ön değerlendirme sonuçları 5 Ocak 2027''de açıklanacak. Kadro ve şartlar için ilan metnine bakın.',
   'https://ilan.memurlar.net/ilan/87242', null,
   date '2026-12-15', date '2026-12-29', null,
   'Ankara', false, 'tumu', '{}', '{}', date '2026-12-19',
   array['yukseklisans','doktora'], 'devlet_universitesi', null),

('Alanya Alaaddin Keykubat Üniversitesi öğretim elemanı alımı', 'kadro', 'Alanya Alaaddin Keykubat Üniversitesi',
   '1 öğretim görevlisi (Akseki MYO) ve 2 araştırma görevlisi (Mühendislik ve Sağlık Bilimleri fakülteleri). Başvurular şahsen veya posta ile. Ön değerlendirme 30 Aralık 2026, sonuç 8 Ocak 2027.',
   'https://kpss.digital/kadro-bulucu/ilan/alanya-alaaddin-keykubat-universitesi-3-ogretim-elemani-alimi-20261210/', null,
   date '2026-12-10', date '2026-12-24', date '2027-01-05',
   'Antalya', false, 'tumu', '{}', '{}', date '2026-12-19',
   array['mezun','yukseklisans'], 'devlet_universitesi', 'ALES en az 70; araştırma görevlisi kadrolarında yabancı dil en az 50'),

('İzmir Tınaztepe Üniversitesi bahar dönemi yüksek lisans başvuruları', 'yukseklisans', 'İzmir Tınaztepe Üniversitesi Lisansüstü Eğitim Enstitüsü',
   '2026-2027 bahar dönemi tezli ve tezsiz yüksek lisans programları. Son başvuru 5 Ocak 2027 saat 17:00; sonuçlar 15 Ocak 2027, kesin kayıt 22 Ocak 2027''ye kadar.',
   'https://www.anadolu.edu.tr/uploads/anadolu/files/kurum_disi_duyuru/6b1ba60a6d3ec.pdf', null,
   date '2026-12-04', date '2027-01-05', date '2027-01-11',
   'İzmir', false, 'tumu', '{}', '{}', date '2026-12-19',
   array['lisans','mezun'], 'vakif_universitesi', null);

commit;
