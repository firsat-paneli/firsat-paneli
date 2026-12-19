-- Fırsat Radarı: öncelikli içerik (sınavlar ve BANÜ duyuruları)
-- Supabase > SQL Editor'de bir kez çalıştırın. Aynı başlık varsa o satırı atlar (tekrar çalıştırmak güvenli).
-- Tarihler 19 Aralık 2026'da resmi/basın kaynaklarından doğrulandı. Açıklanmamış tarihler NULL bırakıldı
-- (uygulama bunları "Belirsiz" gösterir).
--   ÖSYM 2027 takvimi: https://www.osym.gov.tr (28 Ekim 2026'da açıklandı)
--   BANÜ YDYO 2026-2027 sınav takvimi: https://ydyo.bandirma.edu.tr

insert into firsatlar (
  baslik, tur, kurum, aciklama, detay_linki, basvuru_linki,
  basvuru_baslangic_tarihi, son_basvuru_tarihi, etkinlik_tarihi,
  yer, sehir, online, universite, uygun_bolumler, uygun_siniflar,
  dil_sarti_dil, dil_sarti_seviye, kaynak_id, son_kontrol_tarihi
)
select v.* from (values
  ('BANÜ Hazırlık Yeterlilik Sınavı-II (2026-2027)', 'sinav', 'BANÜ Yabancı Diller Yüksekokulu',
   'Zorunlu hazırlık sınıfı öğrencileri için ikinci yeterlilik sınavı. Yazılı sınav 14 Ocak 2027, konuşma sınavı 15 Ocak 2027 (her öğrenciye ayrı saat). Sınav yeri ve saatleri YDYO web sayfasında duyurulur.',
   'https://ydyo.bandirma.edu.tr', null,
   date '2026-12-07', date '2026-12-21', date '2027-01-14',
   null, 'Bandırma', false, 'BANÜ', array[]::text[], array[]::int[], null, null, null, date '2026-12-19'),

  ('2027-YÖKDİL/1', 'sinav', 'ÖSYM',
   'Yükseköğretim Kurumları Yabancı Dil Sınavı. Geç başvuru günü 28 Ocak 2027. Lisansüstü başvurularda ve akademik kadrolarda kullanılır.',
   'https://www.osym.gov.tr', 'https://ais.osym.gov.tr',
   date '2027-01-12', date '2027-01-20', date '2027-02-28',
   null, null, false, 'tumu', array[]::text[], array[]::int[], null, null, null, date '2026-12-19'),

  ('e-YDS 2027/2 İngilizce', 'sinav', 'ÖSYM',
   'Elektronik Yabancı Dil Sınavı (İngilizce). Sonuçlar sınav günü açıklanır. Erasmus ve lisansüstü başvurularında kabul edilir.',
   'https://www.osym.gov.tr', 'https://ais.osym.gov.tr',
   date '2027-01-20', date '2027-01-28', date '2027-02-06',
   null, null, false, 'tumu', array[]::text[], array[]::int[], null, null, null, date '2026-12-19'),

  ('2027-YDS/1', 'sinav', 'ÖSYM',
   'Yabancı Dil Bilgisi Seviye Tespit Sınavı. Geç başvuru günü 18 Şubat 2027. BANÜ Erasmus başvurularında da kabul edilir.',
   'https://www.osym.gov.tr', 'https://ais.osym.gov.tr',
   date '2027-02-03', date '2027-02-11', date '2027-03-28',
   null, null, false, 'tumu', array[]::text[], array[]::int[], null, null, null, date '2026-12-19'),

  ('2027-ALES/1', 'sinav', 'ÖSYM',
   'Akademik Personel ve Lisansüstü Eğitimi Giriş Sınavı. Geç başvuru günü 17 Mart 2027, sonuçlar 7 Mayıs 2027. Yüksek lisans ve araştırma görevliliği başvuruları için gerekir.',
   'https://www.osym.gov.tr', 'https://ais.osym.gov.tr',
   date '2027-02-24', date '2027-03-04', date '2027-04-18',
   null, null, false, 'tumu', array[]::text[], array[]::int[], null, null, null, date '2026-12-19'),

  ('2027-KPSS (Lisans / A Grubu)', 'sinav', 'ÖSYM',
   'Genel Yetenek-Genel Kültür oturumu 12 Eylül 2027; Alan Bilgisi 18-19 Eylül 2027. Geç başvuru 28-29 Temmuz 2027.',
   'https://www.osym.gov.tr', 'https://ais.osym.gov.tr',
   date '2027-07-08', date '2027-07-19', date '2027-09-12',
   null, null, false, 'tumu', array[]::text[], array[]::int[], null, null, null, date '2026-12-19'),

  ('BANÜ Erasmus+ Yabancı Dil Seviye Tespit Sınavı (2026-2027)', 'duyuru', 'BANÜ Uluslararası İlişkiler Koordinatörlüğü / YDYO',
   'Erasmus+ öğrenim ve staj başvuruları için yılda bir kez yapılan dil sınavı; baraj 100 üzerinden 55. 2026-2027 tarihleri henüz açıklanmadı (geçen yıl başvurular Ekim''de, sınav Kasım''da yapıldı). YDS, e-YDS, YÖKDİL ve TOEFL sonuçları da kabul edilir.',
   'https://ydyo.bandirma.edu.tr', null,
   null, null, null,
   null, 'Bandırma', false, 'BANÜ', array[]::text[], array[]::int[], null, null, null, date '2026-12-19'),

  ('İŞKUR Gençlik Programı: BANÜ 2026-2027 başvuruları', 'duyuru', 'BANÜ ve İŞKUR',
   'Üniversite içinde yarı zamanlı çalışma ve günlük ödeme imkânı. 2026-2027 için ortak bir ulusal takvim yok; her üniversite kendi tarihini duyuruyor. BANÜ tarihleri açıklandığında güncellenecek.',
   'https://www.bandirma.edu.tr', null,
   null, null, null,
   null, 'Bandırma', false, 'BANÜ', array[]::text[], array[]::int[], null, null, null, date '2026-12-19')
) as v(baslik, tur, kurum, aciklama, detay_linki, basvuru_linki,
       basvuru_baslangic_tarihi, son_basvuru_tarihi, etkinlik_tarihi,
       yer, sehir, online, universite, uygun_bolumler, uygun_siniflar,
       dil_sarti_dil, dil_sarti_seviye, kaynak_id, son_kontrol_tarihi)
where not exists (select 1 from firsatlar f where f.baslik = v.baslik);
