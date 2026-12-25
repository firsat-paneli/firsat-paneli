import { test } from "node:test";
import assert from "node:assert/strict";
import { basvuruLinkiBul, ilgiliMi, kuralIleAyristir, tarihleriBul, konumBul, tarihleriSinifla, turBul, yaklasanDonem, etkinlikGunuBul, yalnizPersonel, etkinlikGunuGercekMi } from "./kural.mjs";

test("son başvuru: 'tarihine kadar'", () => {
  const r = kuralIleAyristir({ baslik: "ÜNİDES 8. Dönem Başvuruları Başladı", yayin: "2026-12-18",
    metin: "2026-2027 döneminde yerel projelere 85.000 TL destek sağlanacaktır. ÜNİDES 8. Dönem başvuruları 11 Şubat 2027 tarihine kadar gerçekleştirilebilecek." });
  assert.equal(r.son_basvuru_tarihi, "2027-02-11");
});

test("uzatılan başvuru ve staj türü", () => {
  const r = kuralIleAyristir({ baslik: "Ulusal Staj Programı 2026 Yılı Başvuruları Uzatıldı!", yayin: "2026-12-14",
    metin: "Ulusal Staj Programı’nın 2027 yılı başvuruları 11 Ocak 2027 tarihine uzatıldı. Başvuru adresi: kariyerkapisi.gov.tr" });
  assert.equal(r.tur, "staj");
  assert.equal(r.son_basvuru_tarihi, "2027-01-11");
});

test("tarih aralığı + giriş sınavı -> kadro", () => {
  const r = kuralIleAyristir({ baslik: "Öğretim Elemanı Alım İlanı (2026-02)", yayin: "2026-12-03",
    metin: "Başvurular 3-17 Aralık 2026 tarihleri arasında yalnızca çevrimiçi yapılacak, giriş sınavı 4 Ocak 2027'de." });
  assert.equal(r.tur, "kadro");
  assert.equal(r.basvuru_baslangic_tarihi, "2026-12-03");
  assert.equal(r.son_basvuru_tarihi, "2026-12-17");
  assert.equal(r.etkinlik_tarihi, "2027-01-04");
});

test("Erasmus dil sınavı: başvuru aralığı ve sınav günü", () => {
  const r = kuralIleAyristir({ baslik: "2025-2026 Erasmus+ Öğrenci Hareketliliği Yabancı Dil Seviye Tespit Sınavı Hk.", yayin: "2025-10-10", kaynakId: "banu-erasmus",
    metin: "Başvuru Aralığı 13–31 Ekim 2025 (Bitiş: 31 Ekim 17:00). Sınav Tarihi/Saati 22 Kasım 2025 • 10:00" });
  assert.equal(r.tur, "sinav");
  assert.equal(r.basvuru_baslangic_tarihi, "2025-10-13");
  assert.equal(r.son_basvuru_tarihi, "2025-10-31");
  assert.equal(r.etkinlik_tarihi, "2025-11-22");
});

test("etkinlik günü, yer ve kampüs", () => {
  const r = kuralIleAyristir({ baslik: "Denizcilik Meslek Yüksekokulu Kariyer Söyleşileri Başlıyor", yayin: "2026-12-16",
    metin: "Söyleşi 23 Aralık 2026 tarihinde saat 14.00'te Rektörlük Konferans Salonunda düzenlenecektir." });
  assert.equal(r.tur, "etkinlik");
  assert.equal(r.etkinlik_tarihi, "2026-12-23");
  assert.equal(r.son_basvuru_tarihi, null);
  assert.equal(r.sehir, "Bandırma");
  assert.match(r.yer, /Rektörlük Konferans Salonu/);
});

test("yılsız tarih yayın yılından tamamlanır, yıl dönümü", () => {
  const t = tarihleriBul("Etkinlik 5 Ocak tarihinde yapılacak.", "2026-12-20");
  assert.equal(t[0].iso, "2027-01-05");
});

test("geçersiz tarih yok sayılır", () => {
  assert.equal(tarihleriBul("31 Şubat 2027", null).length, 0);
});

test("belirsiz: tarih yoksa null", () => {
  const r = kuralIleAyristir({ baslik: "Kariyer Günleri", metin: "Ayrıntılar yakında duyurulacaktır.", yayin: "2026-12-01" });
  assert.equal(r.son_basvuru_tarihi, null);
  assert.equal(r.etkinlik_tarihi, null);
});

test("alakasız duyurular elenir", () => {
  assert.equal(ilgiliMi("Öğretim Üyesi İptal İlanı Hk.", "İPTAL İLANI"), false);
  assert.equal(ilgiliMi("4/B Sözleşmeli Personel Alım İlanı", "temizlik"), false);
  assert.equal(ilgiliMi("ÜNİDES 8. Dönem Başvuruları Başladı", "başvuruları"), true);
});

test("tür: yüksek lisans ve burs", () => {
  assert.equal(turBul("2026-2027 Bahar Yarıyılı Lisansüstü Başvuruları", "Yüksek lisans programlarına öğrenci alımı başvuruları", "banu-lee"), "yukseklisans");
  assert.equal(turBul("TEV Burs Başvuruları Açıldı", "", "banu-duyurular"), "burs");
});

test("sonuç duyuruları fırsat sayılmaz", () => {
  assert.equal(ilgiliMi("Yeterlik (Muafiyet) Sınavı Sonuçları", "sınav sonuçları"), false);
});

test("lisansüstü: başlar/sona erer, mülakat aralığı, kesin kayıt başvuru sayılmaz", () => {
  const r = kuralIleAyristir({ baslik: "2026-2027 Eğitim Öğretim Yılı Bahar Dönemi Lisansüstü Başvuruları Başladı !", yayin: "2026-12-18", kaynakId: "banu-lee",
    metin: "Başvurular 21 Aralık 2026 tarihinde başlayacak olup 8 Ocak 2027 tarihinde sona erecektir. Mülakatlar 12-13 Ocak 2027 tarihlerinde gerçekleştirilecek. Sonuçlar 15 Ocak 2027 tarihinde saat 17.00'den sonra ilan edilecektir. Kesin kayıtlar 18-22 Ocak 2027 tarihleri arasında yapılacaktır." });
  assert.equal(r.tur, "yukseklisans");
  assert.equal(r.basvuru_baslangic_tarihi, "2026-12-21");
  assert.equal(r.son_basvuru_tarihi, "2027-01-08");
  assert.equal(r.etkinlik_tarihi, "2027-01-12");
});

test("uzatma: yeni son tarih alınır", () => {
  const r = kuralIleAyristir({ baslik: "Erasmus+ KA131 Seçim Başvuru Süresinin Uzatılması", yayin: "2026-12-11", kaynakId: "banu-erasmus",
    metin: "Son başvuru tarihi 14 Aralık 2026 olan başvurular 29 Aralık 2026 tarihine kadar uzatılmıştır." });
  assert.equal(r.son_basvuru_tarihi, "2026-12-29");
});

test("yılsız 'Aralık'ta' etkinlik günü", () => {
  const r = kuralIleAyristir({ baslik: "AI for Tomorrow Zirvesi", yayin: "2026-12-16", metin: "Zirve 18 Aralık'ta çevrim içi yapılacak." });
  assert.equal(r.etkinlik_tarihi, "2026-12-18");
  assert.equal(r.online, true);
});

test("yalnızca Türkiye: yurt dışı hackathonlar elenir", async () => {
  const { turkiyeMi } = await import("./kural.mjs");
  assert.equal(turkiyeMi("Gençlik 2053 Hackathonu", ""), true);
  assert.equal(turkiyeMi("Fırat Üniversitesi BİLTAG Hackathon 2026", ""), true);
  assert.equal(turkiyeMi("AI Hackathon Istanbul", "Kadıköy, İstanbul"), true);
  assert.equal(turkiyeMi("TechEx Global London Hackathon 2027", "Hybrid event in London"), false);
  assert.equal(turkiyeMi("Arbiter Hacks V1", "Online, open worldwide. Prize pool 7,800 USD."), false);
  assert.equal(turkiyeMi("Cosmo Hacks 2026", "Online olarak düzenlenen uluslararası öğrenci hackathonu"), false);
});

test("yazıyla ve rakamla tarih aralığı: ilk gün başlangıç, son gün son başvuru", () => {
  const b = (m) => { const r = tarihleriSinifla(m, "2026-12-17"); return [r.basvuru_baslangic_tarihi, r.son_basvuru_tarihi]; };
  assert.deepEqual(b("Adayların 28 Aralık 2026-08 Ocak 2027 tarihleri arasında başvuru yapması gerekir."), ["2026-12-28", "2027-01-08"]);
  assert.deepEqual(b("Başvuru tarihleri: 15.12.2026 – 22.02.2027, saat 17.30"), ["2026-12-15", "2027-02-22"]);
  assert.deepEqual(b("Talep başvuruları 04.01.2027 ve 22.01.2027 tarihleri arasında yapılacaktır."), ["2027-01-04", "2027-01-22"]);
});
test("yılı yazılmamış uzak tarih gelecek yıla atılmaz", () => {
  assert.deepEqual(tarihleriBul("Başvurular 8 Haziran'da başlıyor", "2026-12-24"), []);
  assert.equal(tarihleriBul("Son başvuru 4 Ocak", "2026-12-24")[0].iso, "2027-01-04");
});

test("başvuru takviminin değişik yazılışları", () => {
  const son = (metin, yayin = "2026-12-20") => tarihleriSinifla(metin, yayin).son_basvuru_tarihi;
  assert.equal(son("Öğrenci alım başvuruları 28 Aralık 2026 09:00 ile 4 Ocak 2027 17:30 tarihleri arasında yapılacaktır."), "2027-01-04");
  assert.equal(son("Adayların 28 Aralık 2026-08 Ocak 2027 tarihlerin arasında https://ubys.ornek.edu.tr adresindeki başvuru formunu doldurmaları gerekir."), "2027-01-08");
  assert.equal(son("Başvurular 29 Aralık 2026 tarihi saat 10:00 itibariyle başlayacak olup 13 Ocak 2027 tarihi saat 16:30 'da sona erecektir."), "2027-01-13");
  assert.equal(son("Başvuruları 4 Ocak’ta ücretsiz başlıyor. Son başvuru 15 Mart 2027."), "2027-03-15");
  assert.equal(son("Yarışma tarihleri: 14–26 Aralık 2026\nSon katılım tarihi: 26 Aralık 2026"), "2026-12-26");
  assert.equal(son("Tezli yüksek lisans programlarına 30/12/2026 - 05/01/2027 tarihleri arasında öğrenci alımı yapılacaktır."), "2027-01-05");
  // sınav günü, hemen altındaki satır son başvuruyu anlatsa da son başvuru sayılmaz
  assert.equal(son("Sınav giriş tarih ve saati 07 Ocak 2027 Saat: 10.00\nSon başvuru tarihi ve saati 22 Aralık 2026 23:59", "2026-12-08"), "2026-12-22");
  // proje bitişi son başvuru değildir
  assert.equal(son("1 Haziran 2025 – 31 Temmuz 2028 tarihleri arasında yürütülecek proje kapsamında çıkılan ilana başvuru yapanlar", "2026-11-09"), null);
});

test("başvuru bağlantısı yalnızca başvurunun yapıldığı sayfadır", () => {
  const b = (metin, url) => ({ metin, url });
  assert.equal(basvuruLinkiBul([b("Başvuru Formu", "https://a.edu.tr/dosya/basvuru-formu.pdf"), b("Tıklayınız", "https://obs.a.edu.tr/oibs/ina_app/")]), "https://obs.a.edu.tr/oibs/ina_app/");
  assert.equal(basvuruLinkiBul([b("Mavi Vatan Başvuruları Başladı", "https://a.edu.tr/tr/duyuru/29278/mavi-vatan-basvurulari"), b("Formlar", "https://a.edu.tr/formlar")]), null);
  assert.equal(basvuruLinkiBul([b("başvurmak için", "https://forms.gle/abc")]), "https://forms.gle/abc");
});

test("etkinlik günü, kurs bitişi ve sayfa tarihi son başvuru sayılmaz", () => {
  const r = (metin) => tarihleriSinifla(metin, "2026-12-10");
  assert.equal(r("bildiri başvurularını kabul etmektedir.\n3-4 Mart 2027 tarihlerinde düzenlenecek konferans, lisans öğrencilerine açıktır.").son_basvuru_tarihi, null);
  assert.equal(r("Son başvuru\nBelirtilmemiş\nEtkinlik tarihi\n19–20 Aralık 2026\nKonum").son_basvuru_tarihi, null);
  assert.equal(r("Kursa başvuru için formu doldurun. Kurs Başlama Tarihi: 11/01/2027 Kurs Bitiş Tarihi: 15/01/2027").son_basvuru_tarihi, null);
  assert.equal(r("Kongre başvuruları açıldı.\nBaşlangıç : 16 Nisan 2027 Cuma 12:00\nBitiş : 17 Nisan 2027 Cumartesi 12:00").son_basvuru_tarihi, null);
  assert.equal(r("Ön kayıt duyurusu\nSon Güncelleme : 23.12.2026 09:51:35").son_basvuru_tarihi, null);
  assert.equal(r("Başvuru Başlangıç Tarihi: 21 Aralık 2026\nBaşvuru Bitiş Tarihi: 29 Ocak 2027").son_basvuru_tarihi, "2027-01-29");
});

test("şart cümlesindeki ve kesin kayıt satırındaki tarih son başvuru sayılmaz, tablodaki aralık okunur", () => {
  const t = (m) => tarihleriSinifla(m, "2026-12-20");
  assert.equal(t("Her ne sebeple olursa olsun 09.12.2026 tarihinden önce ilişiği kesilenlerin, b) Bir programa kayıt hakkı kazananların 5 gün içinde başvurması gerekir, son gün").son_basvuru_tarihi, null);
  assert.equal(t("Yedek Kontenjan Kesin Kayıt Tarihi 28.01.2027 01.02.2027 mesai bitimine kadar.").son_basvuru_tarihi, null);
  const tablo = t("ÖN KAYIT (BAŞVURU) 28.12.2026 08.01.2027 mesai bitimine kadar. KESİN KAYIT 20.01.2027 26.01.2027");
  assert.equal(tablo.basvuru_baslangic_tarihi, "2026-12-28");
  assert.equal(tablo.son_basvuru_tarihi, "2027-01-08");
  assert.equal(t("Başvurular 15.01.2027 tarihinden önce başvuru sistemine yüklenmelidir, son gün 14.01.2027").son_basvuru_tarihi !== null, true);
});

test("yaklaşan dönemin öğrenci alımı günceldir, geçmiş dönem ve sonuçlar değildir", () => {
  const g = "2026-12-25";
  assert.equal(yaklasanDonem("Lisansüstü Eğitim Enstitüsü 2026-2027 bahar dönemi öğrenci alım", g), true);
  assert.equal(yaklasanDonem("2026-2027 Eğitim Öğretim Yılı Güz Dönemi Lisansüstü Başvuruları", g), false);
  assert.equal(yaklasanDonem("2025-2026 Bahar Dönemi Yüksek Lisans Başvuruları", g), false);
  assert.equal(yaklasanDonem("2026-2027 Bahar Dönemi Öğrenci Alımı Başvuru Sonuçları", g), false);
});

test("yayın tarihi bilinmeyen sayfadaki yılsız tarih, yılı metinde yazmıyorsa kullanılmaz", () => {
  const oku = (metin, yayinKesin) => kuralIleAyristir({ baslik: "Erasmus Başvuru Süresi Uzatılmıştır", metin, yayin: "2026-12-25", yayinKesin }).son_basvuru_tarihi;
  assert.equal(oku("Başvurular 8 Ocak tarihine kadar uzatılmıştır.", false), null);
  assert.equal(oku("Başvurular 8 Ocak tarihine kadar uzatılmıştır.", true), "2027-01-08");
  assert.equal(oku("2026-2027 bahar dönemi başvuruları 8 Ocak tarihine kadar uzatılmıştır.", false), "2027-01-08");
});

test("haftanın günü tutmayan yılsız tarih başka yılındır", () => {
  const oku = (metin) => kuralIleAyristir({ baslik: "Başvurular", metin, yayin: "2026-12-20" }).son_basvuru_tarihi;
  assert.equal(oku("Başvurular 18 Şubat Çarşamba saat 23.59'a kadar uzatılmıştır."), null); // 2026
  assert.equal(oku("Başvurular 18 Şubat Perşembe saat 23.59'a kadar uzatılmıştır."), "2027-02-18");
});

test("Erasmus proje bitişi (31 Temmuz) son başvuru sayılmaz", () => {
  const oku = (metin, yayin) => kuralIleAyristir({ baslik: "Erasmus+ KA131-2025 BIP Ön Başvuru Çağrısı", metin, yayin }).son_basvuru_tarihi;
  assert.equal(oku("Hareketliliklerin 31 Temmuz 2027 tarihine kadar tamamlanması gerekir.", "2026-12-15"), null);
  assert.equal(oku("Başvurular 31 Temmuz 2027 tarihine kadar alınır.", "2027-07-10"), "2027-07-31");
});

test("gerçek sayfalardan kaçan başvuru aralıkları", () => {
  const oku = (metin, yayin = "2026-12-15") => kuralIleAyristir({ baslik: "Hareketlilik İlanı", metin, yayin });
  assert.equal(oku("Başvuru Tarihleri: 11.12.2026 (17.00) - 9.01.2027 (23:59)").son_basvuru_tarihi, "2027-01-09");
  assert.equal(oku("Başvurular https://iro.x.edu.tr/content/32146/1/2025-ilan ad\nresinden 22 Ocak -12 Şubat 2027 tarihleri arasında yapılacaktır.").son_basvuru_tarihi, "2027-02-12");
  assert.equal(oku("Başvuru Tarihleri\n15.12.2026 - 10.00\n25.12.2026 - 23.59").son_basvuru_tarihi, "2026-12-25");
  assert.equal(oku("Türkçe A1 kursu için talep toplama tarihleri 21 Aralık 2026 - 5 Şubat 2027 olup dersler 8 Şubat 2027 tarihinde başlayacaktır.").son_basvuru_tarihi, "2027-02-05");
  assert.equal(oku("2026 Proje Dönemi başvuruları 02 Şubat 2026 – 27 Şubat 2026* tarihleri arasında alınacaktır.").son_basvuru_tarihi, "2026-02-27");
});

test("etkinlik günü takvim kutusundan ve cümleden okunur, yayın tarihi sanılmaz", () => {
  const y = "2026-12-20";
  assert.equal(etkinlikGunuBul("Erasmus+ 2027 Bilgi Günü ve Deneyim Paylaşımları", "Tarih: 25 Aralık 2026, Cuma", y, true), "2026-12-25");
  assert.equal(etkinlikGunuBul("18. Teknik Bilimler Kongresi", "Etkinlik Bilgisi:\nBaşlangıç :\n18 Aralık 2026 Cuma 12:00", y, true), "2026-12-18");
  assert.equal(etkinlikGunuBul("TOEFL Hazırlık Kursu", "04.01.2027-28.01.2027 tarihleri arasında Pazartesi-Perşembe", y, true), "2027-01-04");
  assert.equal(etkinlikGunuBul("Lisansüstü Öğrenci Alımı", "Tarih: 14 Aralık 2026", y, true), null);
  assert.equal(etkinlikGunuBul("Kariyer Kongresi", "Yayın Tarihi: 14 Aralık 2026", y, true), null);
  const k = kuralIleAyristir({ baslik: "SiberFast'26", metin: "Yarışma 17–18 Aralık 2026 tarihlerinde, çevrim içi aşama ve finalle yapılacaktır.", yayin: "2026-12-09" });
  assert.deepEqual([k.etkinlik_tarihi, k.son_basvuru_tarihi], ["2026-12-17", null]);
});

test("cadde adı ve kesin kaydın son günü son başvuru sanılmaz; yalnız personele açık ilan ayırt edilir", () => {
  const oku = (metin) => kuralIleAyristir({ baslik: "Lisansüstü Başvuruları", metin, yayin: "2026-12-21" }).son_basvuru_tarihi;
  assert.equal(oku("Son başvuru için tıklayınız. Gençosman Mahallesi, 21 Şubat Caddesi, Bayburt"), null);
  assert.equal(oku("Başvuru Başlangıç Tarihi 14 Aralık 2026\nKesin Kayıt İşlemleri İçin Son Tarih 12 Şubat 2027"), null);
  assert.equal(yalnizPersonel("Kimler başvurabilir? İTÜ akademik personeli Son başvuru tarihi 8 Ocak 2027"), true);
  assert.equal(yalnizPersonel("Kimler başvurabilir? Akademik personel ve doktora öğrencileri"), false);
});

test("ilanın yayın günü etkinlik günü sanılmaz", () => {
  assert.equal(etkinlikGunuGercekMi("Bahar Yarıyılı Lisansüstü Öğrenci Alım İlanı", "2026-12-22", "2026-12-22"), false);
  assert.equal(etkinlikGunuGercekMi("Yapay Zekâ Paneli", "2026-12-22", "2026-12-22"), true);
  assert.equal(etkinlikGunuGercekMi("Proje Pazarı", "2027-01-10", "2026-12-22"), true);
  assert.equal(yaklasanDonem("2026-2027 Akademik Yılı Bahar Dönemi Erasmus+ KA131 Programı Öğrenci Staj Hareketliliği Ek İlanı", "2026-12-25"), true);
  assert.equal(yaklasanDonem("2026-2027 Bahar Dönemi Yüksek Lisans Programları Mülakat Tarihleri", "2026-12-25"), false);
});

test("kısa yazılmış aralıklar okunur", () => {
  const s = (m) => { const r = tarihleriSinifla(m, "2026-12-24"); return [r.basvuru_baslangic_tarihi, r.son_basvuru_tarihi]; };
  assert.deepEqual(s("Başvuru: 04-15.01.2027"), ["2027-01-04", "2027-01-15"]);
  assert.deepEqual(s("Başvuru Tarihleri: 28.12-08.01.2027"), ["2026-12-28", "2027-01-08"]);
  assert.deepEqual(s("Başvurular 4 Ocak'tan 15 Ocak 2027'ye kadar yapılabilir."), ["2027-01-04", "2027-01-15"]);
});

test("başvurusu çevrim içi olan program çevrim içi sayılmaz", () => {
  const o = (baslik, metin, tur) => konumBul(metin, null, { baslik, tur }).online;
  assert.notEqual(o("Lisansüstü Öğrenci Alım İlanı", "Online Başvuru İçin Tıklayınız", "yukseklisans"), true);
  assert.notEqual(o("Stajyer Öğrenci Talebi", "Uzaktan çalışma yoktur", "staj"), true);
  assert.notEqual(o("Fotoğraf Yarışması", "Başvurular çevrim içi olarak yapılacaktır.", "yarisma"), true);
  assert.equal(o("Kariyer Zirvesi", "Etkinlik Zoom üzerinden gerçekleştirilecek", "etkinlik"), true);
  assert.equal(o("Uzaktan Öğretim Tezsiz Yüksek Lisans Başvuruları", "", "yukseklisans"), true);
  assert.equal(o("İstatistik Kursu", "Kurs çevrim içi yapılacaktır.", "duyuru"), true);
});

test("takvim tablosunda sonuç, sınav ve inceleme günleri son başvuru sayılmaz", () => {
  const son = (metin) => tarihleriSinifla(metin, "2026-12-25").son_basvuru_tarihi;
  assert.equal(son("Yazılı veya Sözlü Sınavları 14 Ocak 2027 Ana bilim Dalları Tarafından Öğrenci Alım Sonuçlarının Gönderilmesinin Son Günü 18 Ocak 2027 Lisansüstü Programlara Yapılan Başvuru Sonuçlarının Duyurulmasının Son Günü"), null);
  assert.equal(son("Başvuruların Ön İncelemesi 14-15 Ocak 2027 Yazılı ve/veya Sözlü Sınavlar (Doktora Programları için) 18 Ocak 2027"), null);
  assert.equal(son("Sınav Sonuçlarının İlanının Son Günü 22 Ocak 2027 Bütünleme Sınavları 27-28 Ocak 2027 Bütünleme Sınav Sonuçları İlanının Son Günü 31 Ocak 2027"), null);
  assert.equal(son("Sözlü Sınavları\n14 Ocak 2027\nAna bilim Dalları Tarafından Öğrenci Alım Sonuçlarının\nGönderilmesinin Son Günü\n18 Ocak 2027\nLisansüstü Programlara Yapılan Başvuru\nSonuçlarının Duyurulmasının Son Günü"), null);
  assert.equal(son("Lisansüstü Programlara On - Line Başvurular\n28 Aralık 2026\n12 Ocak 2027\nBaşvuruların Ön\nİncelemesi\n14-15 Ocak 2027\nYazılı ve/veya Sözlü Sınavlar\n18 Ocak 2027\nYazılı"), null);
  assert.equal(son("Yarıyıl İçi Mazeret Sınavının Son İlan Günü 23 Nisan 2027 Bahar Yarıyılı Derslerin Son Günü 4 Haziran 2027 Yarıyıl Sonu Sınavları 7-11 Haziran 2027"), null);
  assert.equal(son("Öğrenci Alım Sonuçlarının Gönderilmesinin Son Günü 18 Ocak 2027 Lisansüstü Programlara Yapılan Başvuru Sonuçlarının Duyurulmasının Son Günü ( Online Başvuru Sistemi Üzerinden) 19 Ocak 2027 21 Ocak 2027 Kazanan (Asil) Öğrencilerin Lisansüstü Programlara Kesin Kayıtları. Asil öğrenciler kesin kayıtlarını 19-21 Ocak 2027 tarihleri arasında yapar"), null);
  assert.equal(son("18 Ocak 2027 Yazılı ve/veya Sözlü Sınav Sonuçlarının Enstitüye İletilmesi için Son Gün 20 Ocak 2027 Lisansüstü Programlara Başvuru Sonuçlarının Duyurulması (Mail Yoluyla ve/veya web)"), null);
  assert.equal(son("12 Ocak 2027 sınav başvuruları için son gün."), "2027-01-12");
  assert.equal(son("Erasmus sınav başvurularının son günü 12 Ocak 2027"), "2027-01-12");
  assert.equal(son("Uzmanlık Programları başvuruları 20.01.2027 tarihinde sonlanacaktır."), "2027-01-20");
});
