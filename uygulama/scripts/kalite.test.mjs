import test from "node:test";
import assert from "node:assert/strict";
import { aciklamaDuzelt, baslikDuzelt, kaliteDuzelt } from "./kalite.mjs";
const bugun = "2026-12-24";
const ilan = (x) => ({ otomatik: true, tur: "duyuru", universite: "tumu", kurum: "Gazi Üniversitesi", ...x });
const dene = (x) => kaliteDuzelt(ilan(x), bugun);

test("öğrenciye açık olmayan duyurular gizlenir", () => {
  for (const baslik of ["Akademik Teşvik Ödeneği Başvuru Takvimi", "14.12.2026 Tarihli Öğretim Üyesi İlanımız", "Erasmus+ Staj Ön Değerlendirme Sonucu-2026",
    "Kısa Film Yarışması’ndan İki Ödül", "Girişimcilik Programı SBTÜ’de Gerçekleştirildi", "Pre-College Winter 2027 (Lise Kış Okulu) Başvuruları"]) assert.equal(dene({ baslik }), null, baslik);
});
test("gerçek fırsatlar gizlenmez", () => {
  for (const baslik of ["2026 Yılı 1416 Burs Başvuruları Başlamıştır", "Ulusal Staj Programı 2027", "Araştırma Görevlisi Alım İlanı", "Bursa Gezisi", "2209-A Üniversite Öğrencileri Araştırma Projeleri"]) assert.ok(dene({ baslik }), baslik);
});
test("tür başlıktan düzeltilir", () => {
  assert.equal(dene({ tur: "yukseklisans", baslik: "TEKNOFEST Mavi Vatan 2027 Başvuruları Başladı!" }).tur, "yarisma");
  assert.equal(dene({ tur: "kadro", baslik: "Umre Ödüllü Gençlik Bilgi Yarışması" }).tur, "yarisma");
  assert.equal(dene({ tur: "burs", baslik: "Bursa Kampüs Buluşma Günü" }).tur, "etkinlik");
  assert.equal(dene({ tur: "kadro", baslik: "Araştırma Görevlisi Alım İlanı" }).tur, "kadro");
});
test("elle girilen ilana ve yapay zekânın türüne karışılmaz", () => {
  assert.equal(dene({ otomatik: false, tur: "burs", baslik: "Akademik Teşvik" }).tur, "burs");
  assert.equal(dene({ yz_islendi: "2026-12-20", tur: "burs", baslik: "Yarışma Destek Programı" }).tur, "burs");
});
test("başlık listeden bulaşan parçalardan temizlenir", () => {
  assert.equal(baslikDuzelt("Yemek Bursu Duyurusu 3 Gün Önce 5"), "Yemek Bursu Duyurusu");
  assert.equal(baslikDuzelt("A1 Kursu Ön Kayıt Duyurusu 18.12.2026 00:00 tomer.mu.edu.tr"), "A1 Kursu Ön Kayıt Duyurusu");
  assert.equal(baslikDuzelt("30 Yıllık İz” Ulusal Kısa Film Yarışması"), "“30 Yıllık İz” Ulusal Kısa Film Yarışması");
  assert.equal(baslikDuzelt("Sosyal Bilimler Enstitüsü 2026-2027 Bahar Yarıyılı Lisansüstü Programlara Öğrenc", "Sosyal Bilimler Enstitüsü 2026-2027 Bahar Yarıyılı Lisansüstü Programlara Öğrenci Alımı. Başvurular"), "Sosyal Bilimler Enstitüsü 2026-2027 Bahar Yarıyılı Lisansüstü Programlara Öğrenci Alımı");
  assert.equal(baslikDuzelt('"Sosyal Hizmette Koruyucu ve Destekleyici Hizmet Modelleri" Paneli Iğdır Üniversitesi Sosyal Hizmet Topluluğu tarafından cuma günü düzenleniyor'), '"Sosyal Hizmette Koruyucu ve Destekleyici Hizmet Modelleri" Paneli');
});
test("bir yıldan uzak son tarih silinir, okulun kendi işlemi okula özel olur", () => {
  assert.equal(dene({ baslik: "Erasmus Öğrenim Hareketliliği Başvuruları", son_basvuru_tarihi: "2028-07-31" }).son_basvuru_tarihi, null);
  assert.equal(dene({ baslik: "Yemek Bursu Başvuruları" }).universite, "Gazi Üniversitesi");
  assert.equal(dene({ baslik: "Bahar Yarıyılı Yatay Geçiş Başvuruları" }).universite, "tumu");
  assert.equal(dene({ baslik: "Erasmus+ KA152 Gençlik Değişimi Katılımcı Çağrısı" }).universite, "tumu");
});
test("yarım kalan son sözcük atılır, tam başlığa dokunulmaz", () => {
  assert.equal(baslikDuzelt("2026-2027 Eğitim Öğretim Yılı Bahar Dönemi Lisansüstü P", "2026-2027 Eğitim Öğretim Yılı Bahar Dönemi Lisansüstü P..."), "2026-2027 Eğitim Öğretim Yılı Bahar Dönemi Lisansüstü…");
  const tam = "Odun Dışı Orman Ürünleri Ulusal Kısa Film Yarışması";
  assert.equal(baslikDuzelt(tam, `${tam} için başvurular açıldı`), tam);
  assert.equal(baslikDuzelt(tam, null), tam);
});
test("açıklamadaki tarih, menü ve yinelenen başlık atılır", () => {
  const b = "TEKNOFEST Mavi Vatan 2027 Başvuruları Başladı!";
  assert.equal(aciklamaDuzelt(`22 ARA 2026 ${b} 14:14\n22 Aralık 2026\n14:14\nTakım başvuruları 10 Ocak 2027 tarihine kadar açık.`, b), "Takım başvuruları 10 Ocak 2027 tarihine kadar açık.");
  assert.equal(aciklamaDuzelt("21 Aralık 2026 Yüksek Lisans Başvurusu Detaylar", "Yüksek Lisans Başvurusu"), null);
  assert.equal(aciklamaDuzelt("Bahar dönemi başvuruları 21 Aralık 2026 tarihinde başlayacaktır.", "x"), "Bahar dönemi başvuruları 21 Aralık 2026 tarihinde başlayacaktır.");
  assert.equal(aciklamaDuzelt("2026-2027 yılı başvuruları 8 Ocak tarihinde sona erecektir.", "x"), "2026-2027 yılı başvuruları 8 Ocak tarihinde sona erecektir.");
});
test("günü geçmiş etkinlik ve araştırmacı çağrısı gizlenir", () => {
  const i = (baslik, ek = {}) => kaliteDuzelt({ id: "a", otomatik: true, tur: "duyuru", baslik, detay_linki: "https://a.edu.tr/1", ...ek }, "2026-12-25");
  assert.equal(i("DevFest'26 Bursa, 19 Aralık'ta Merinos'ta"), null);
  assert.ok(i("DevFest'26 Bursa, 29 Aralık'ta Merinos'ta"));
  assert.equal(i("IRA-SME 39. Çağrısı Başvuruya Açıldı"), null);
  assert.equal(i("-2027 Akademik Yılı Bahar Yarıyılı Lisansüstü Öğrenci Kabul İlanı").baslik, "2026-2027 Akademik Yılı Bahar Yarıyılı Lisansüstü Öğrenci Kabul İlanı");
});

test("ilan hakkında bilgi vermeyen açıklama gösterilmez", () => {
  assert.equal(aciklamaDuzelt("Ayrıntılı bilgi için tıklayınız Duyuru24 Aralık 2026 Ayrıntılı bilgi için tıklayınız", "x"), null);
  assert.equal(aciklamaDuzelt("Ankara Yıldırım Beyazıt Üniversitesi resmi web sitesi. Akademik programlar, araştırma, haberler ve duyurular.", "x"), null);
  assert.equal(aciklamaDuzelt("Tüm Duyurulara Dön 23 Aralık 2026, Çarşamba 11:42 Kurum Dışı Kurs 6 Şubat 2027 tarihinde başlayacaktır ve çevrim içidir.", "x"), "Kurs 6 Şubat 2027 tarihinde başlayacaktır ve çevrim içidir.");
});

test("ara dönem öğrenci alımı yüksek lisans, İŞKUR gençlik programı okula özeldir", () => {
  const d = (baslik, kurum = "Bayburt Üniversitesi") => kaliteDuzelt({ baslik, kurum, tur: "duyuru", otomatik: true, universite: "tumu", detay_linki: "https://a.edu.tr/1" }, "2026-12-25");
  for (const b of ["Sosyal Bilimler Enstitüsü 2026-2027 Bahar Dönemi Başvuru Duyurusu", "2026-2027 Bahar Yarıyılı Ulusal (T.C. Uyruklu) Öğrenci Alım İlanı", "2026-2027 Akademik Yılı Bahar Başvuru Dönemi"]) assert.equal(d(b).tur, "yukseklisans", b);
  assert.equal(d("2026-2027 Bahar Dönemi Yatay Geçiş Başvuruları").tur, "duyuru");
  assert.equal(d("İŞKUR Gençlik Programı Yedek Başvuruları Başlıyor!", "Pamukkale Üniversitesi").universite, "Pamukkale Üniversitesi");
});

test("uzun başlıkta ayırt edici son korunur, bitmiş öğretim yılının ilanı gizlenir", () => {
  const b = baslikDuzelt("Lisansüstü Eğitim Enstitüsü 2026-2027 Eğitim-Öğretim Yılı Bahar Yarıyılı Tezli Yüksek Lisans ve Doktora Yabancı Uyruklu Öğrenci Alım İlanı", "");
  assert.equal(b, "Lisansüstü Eğitim Enstitüsü 2026-2027 Bahar Tezli Yüksek Lisans ve Doktora Yabancı Uyruklu Öğrenci Alım İlanı");
  const d = (baslik, son = null) => kaliteDuzelt({ baslik, kurum: "X", tur: "yukseklisans", otomatik: true, son_basvuru_tarihi: son }, "2026-12-25");
  assert.equal(d("Moleküler Biyoloji 2025-2026 Güz Dönemi Tezli Yüksek Lisans Programı"), null);
  assert.ok(d("2025-2026 Güz Dönemi Yüksek Lisans Programı", "2027-01-10"));
  assert.ok(d("2026-2027 Bahar Dönemi Yüksek Lisans Programı"));
});

test("birim sitelerinin haberleri ve iç duyuruları gizlenir, başvuru ilanları kalır", () => {
  const d = (baslik, tur = "duyuru") => kaliteDuzelt({ baslik, kurum: "X", tur, otomatik: true, universite: "tumu" }, "2026-12-25");
  for (const b of ["Doktora Savunma Sınavı AYŞE ÖRNEK", "Doktora TİK Rapor Sunumu Ayşe Örnek", "Güz Yarıyılı Seminer Sunuş Tarihleri", "ASÜ Kariyer Merkezi, Kariyer Temsilcileriyle Bir Araya Geldi", "Enstitü Lisansüstü Öğrencileri İçin Whatsapp Grubu", "Lisansüstü seminer sunumları hakkında", "İşletme Doktora Programı Yeterlik Sınav Bilgileri", "Lisansüstü Programları Tanıtım Toplantıları Devam Ediyor", "Turna portal başvuru sistemi değişikliği hk."]) assert.equal(d(b, "yukseklisans"), null, b);
  assert.equal(d("Doktora Savunma Sınavı AYŞE ÖRNEK", "sinav"), null);
  for (const b of ["Tezsiz Yüksek Lisans Programları için Öğrenci Kabulü", "2026/2027 Bahar dönemi lisansüstü eğitim ilan metni", "Avrupa Koleji Yüksek Lisans Burs Programı"]) assert.equal(d(b)?.tur, "yukseklisans", b);
  assert.equal(d("Commencis “Future Commencer Summer Internship Program” İçin Başvurular").tur, "staj");
  assert.equal(d("16 Aralık 2026, Çarşamba 2026-2027 Bahar Dönemi Lisansüstü Programlara Öğrenci Alımı").baslik, "2026-2027 Bahar Dönemi Lisansüstü Programlara Öğrenci Alımı");
  assert.equal(d("Kurum İçi KA131 Erasmus+ Staj Hareketliliği Programı").baslik, "KA131 Erasmus+ Staj Hareketliliği Programı");
});

test("biten başvurunun duyuruları, haberler ve bölüm tanıtımı gizlenir", () => {
  const d = (baslik, tur = "duyuru") => kaliteDuzelt({ baslik, kurum: "X", tur, otomatik: true, universite: "tumu" }, "2026-12-26");
  for (const b of ["Tezsiz Yüksek Lisans Programlarına Başvuran Adayların Mülakat Duyurusu", "Erasmus+ İngilizce Yabancı Dil Sınavı Katılımcı Sınıf Listeleri", "ERASMUS+ yabancı dil sınavına girecek öğrencilerin dikkatine", "Doktora Yeterlilik Sınavı", "ERASMUS+ Information Meeting Held", "BAP 2027 Yılı Proje Çağrısı", "İş Sağlığı ve Güvenliği Tezli Yüksek Lisans", "Kastamonu Üniversitesi ile"]) assert.equal(d(b), null, b);
  for (const b of ["Erasmus+ Yabancı Dil Sınavı Başvuruları Uzatılmıştır.", "2026-2027 Bahar Dönemi Klinik Embriyoloji Yüksek Lisans Öğrenci Alımı", "KPSS - 2026/2 Merkezi Yerleştirme Başvuru Duyurusu", "Sosyal Transkript Sistemi 2026-2027 Bahar Dönemi Başvuruları"]) assert.ok(d(b), b);
});

test("proje numarası başlıktan ayıklanır, staj hareketliliği Erasmus sayılır", () => {
  const d = (baslik) => kaliteDuzelt({ baslik, kurum: "X", tur: "staj", otomatik: true, universite: "tumu" }, "2026-12-26");
  const a = d("2026-1-Tr01-ka131-hed-000406072 projesi öğrenci staj hareketliliği başvuruları başlamıştır");
  assert.deepEqual([a.baslik, a.tur], ["Erasmus+ öğrenci staj hareketliliği başvuruları başlamıştır", "erasmus"]);
  assert.equal(d("2025-1-Tr01-ka131-hed-000306179 numaralı projeden ERASMUS+ kısa dönem doktora staj hareketliliği ilanı").baslik, "ERASMUS+ kısa dönem doktora staj hareketliliği ilanı");
  assert.equal(d("Ulusal Staj Programı 2027").tur, "staj");
});

test("alım yapılmayacağını bildiren duyuru ve bitmiş programın haberi gizlenir", () => {
  const d = (baslik, aciklama) => kaliteDuzelt({ baslik, aciklama, kurum: "X", tur: "duyuru", otomatik: true, universite: "tumu" }, "2026-12-26");
  assert.equal(d("Bahar yarıyılı yatay geçiş hakkında duyuru", "Ek Madde-1 kapsamında yatay geçiş yoluyla öğrenci alımı yapılmayacaktır."), null);
  assert.equal(d("Mekansal Kullanım ve Giresun Kenti", "Öğrencilerin ilgi gösterdiği programda kentin gelişim süreci ele alındı."), null);
  assert.ok(d("Kariyer Günleri", "Program 14 Ocak'ta kampüste düzenlenecektir."));
});

test("hitap ve 'Yeni' rozeti başlıktan ayıklanır", () => {
  assert.equal(baslikDuzelt("Değerli Öğrenci Adaylarımız, 2026-2027 Bahar Dönemi Lisansüstü Program Başvurularımız Başladı", ""), "2026-2027 Bahar Dönemi Lisansüstü Program Başvurularımız Başladı");
  assert.equal(baslikDuzelt("Yeni 7592 Sayılı Kanun Kapsamında Yatay Geçiş", ""), "7592 Sayılı Kanun Kapsamında Yatay Geçiş");
  assert.equal(baslikDuzelt("Yeni Nesil Girişimciler Yarışması", ""), "Yeni Nesil Girişimciler Yarışması");
});
test("eklenen enstitü adı başlık kurallarını etkilemez", () => {
  assert.equal(dene({ baslik: "Fen Bilimleri Enstitüsü: Değerli Öğrenci Adaylarımız, 2026-2027 Bahar Dönemi Lisansüstü Program Başvurularımız Başlamıştır", tur: "yukseklisans" }).baslik.startsWith("Fen Bilimleri Enstitüsü: 2026-2027"), true);
  assert.equal(dene({ baslik: "Sosyal Bilimler Enstitüsü: http://sbe.ornek.edu.tr/haber/doktora" }), null);
});
