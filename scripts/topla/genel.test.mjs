import { test } from "node:test";
import assert from "node:assert/strict";
import { aciklamaMetni, adrestenTarih, genelDetay, genelListe, ingilizceyiCevir, yayinTarihi, baslikSec, baslikTemizle, birimAdiMi } from "./genel.mjs";
import { kuralIleAyristir } from "./kural.mjs";

test("yayın tarihi biçimleri", () => {
  assert.equal(yayinTarihi("16 Ara 2026"), "2026-12-16");
  assert.equal(yayinTarihi("ARA 17 2026"), "2026-12-17");
  assert.equal(yayinTarihi("KAS 30 2026"), "2026-11-30");
  assert.equal(yayinTarihi("19 Kasım 2026 15:03"), "2026-11-19");
  assert.equal(yayinTarihi("10.12.2026 16:10:17"), "2026-12-10");
  assert.equal(yayinTarihi("tarih yok"), null);
  assert.equal(adrestenTarih("https://kariyer.balikesir.edu.tr/duyurular/sisecam-ilk-adim-myo-staj-programi-202611301555"), "2026-11-30");
  assert.equal(adrestenTarih("https://uludag.edu.tr/erasmus/2026-1-erasmus-staj-hareketliligi-basvuru-ilani-100784"), null);
});

test("İngilizce tarihler Türkçeye çevrilir ve ayrıştırılır", () => {
  const t = ingilizceyiCevir("Application Deadline 4 January 2027 - 18:30. Start & end 27 March 09:00 - 27 March 21:30");
  assert.match(t, /son başvuru 4 ocak 2027/i);
  const k = kuralIleAyristir({ baslik: "AI Career Days", metin: t, yayin: "2026-12-19" });
  assert.equal(k.son_basvuru_tarihi, "2027-01-04");
});

// MCBÜ arşiv sayfası (sadeleştirilmiş)
const MCBU = `<html><body><nav><a href="/Duyuru/menu-linki">Menü</a></nav><ul class="arsiv">
  <li><a href="https://www.mcbu.edu.tr/Duyuru/bilimsel-alt-yapi-proje-basvurulari-duyurusu#baslangic"><span class="t">19 Kas 2026</span> Bilimsel Alt Yapı Proje Başvuruları Duyurusu</a></li>
  <li><a href="https://ogrenciisleri.mcbu.edu.tr/Duyuru/yaz-okulu-basvurulari#baslangic">Yaz Okulu Başvuruları</a><small>03 Ara 2026</small></li>
  <li><a href="https://www.mcbu.edu.tr/Sayfa/iletisim">İletişim</a></li>
</ul></body></html>`;

test("liste: desene uyan bağlantılar, kart tarihi, # temizliği", () => {
  const l = genelListe(MCBU, "https://www.mcbu.edu.tr/Arsiv/1/1", /^https:\/\/[a-z]+\.mcbu\.edu\.tr\/Duyuru\//);
  const bilimsel = l.find((o) => o.url.endsWith("bilimsel-alt-yapi-proje-basvurulari-duyurusu"));
  assert.ok(bilimsel, "duyuru bulunmalı");
  assert.equal(bilimsel.yayin, "2026-11-19");
  const yaz = l.find((o) => o.url === "https://ogrenciisleri.mcbu.edu.tr/Duyuru/yaz-okulu-basvurulari");
  assert.equal(yaz.baslik, "Yaz Okulu Başvuruları");
  assert.equal(yaz.yayin, "2026-12-03");
  assert.ok(!l.some((o) => o.url.includes("/Sayfa/")));
});

// Coderspace benzeri kartlar: kapanmış olan işaretlenir
const KARTLAR = `<html><body>
  <div class="kart"><a href="/etkinlikler/ai-engineering-career-days-2027/"><h3>AI &amp; Engineering Career Days 2027</h3></a><p>Son başvuru 4 Ocak</p></div>
  <div class="kart"><a href="/etkinlikler/yenilikci-fikirler-kampi/"><h3>Yenilikçi Fikirler Kampı</h3></a><p>Başvurular Tamamlandı</p></div>
</body></html>`;

test("liste: kapanmış ilanlar işaretlenir", () => {
  const l = genelListe(KARTLAR, "https://coderspace.io/etkinlikler", /coderspace\.io\/etkinlikler\/[^/?#]+\/?$/);
  assert.equal(l.length, 2);
  assert.equal(l[0].kapandi, false);
  assert.equal(l[1].kapandi, true);
  assert.equal(l[0].baslik, "AI & Engineering Career Days 2027");
});

// Uludağ detay sayfası: menü metni ana içeriğe karışmamalı
const ULUDAG = `<html><head><title>Bursa Uludağ Üniversitesi</title></head><body>
  <header><ul><li>Erasmus</li><li>Staj</li><li>Burs</li></ul></header>
  <div class="menu"><ul><li><a href="/oidb/a">Tanıtım ve yasal dayanak sayfası bağlantısı</a></li></ul></div>
  <div class="icerik"><h1>Ozel Ogrenci Basvurulari</h1><h2>Duyuru - Öğrenci Duyuruları</h2><span class="date">10.12.2026 16:10:17</span>
    <div class="metin"><h3>Özel Öğrenci Başvuruları</h3>
      <p>Deprem bölgesindeki üniversitelerde kayıtlı öğrenciler özel öğrenci olarak başvurabilir.</p>
      <p>Başvurular 5 Ocak 2027 tarihine kadar Öğrenci İşleri Daire Başkanlığına şahsen yapılacaktır. Başvuru formu için <a href="/dosyalar/form.pdf">tıklayınız</a>.</p>
    </div></div>
  <footer><p>Görükle Kampüsü, Nilüfer / Bursa · Tüm hakları saklıdır · 2026</p></footer>
</body></html>`;

test("detay: ana içerik, yayın tarihi, bağlantılar", () => {
  const d = genelDetay(ULUDAG, "https://uludag.edu.tr/oidb/ozel-ogrenci-basvurulari-101259");
  assert.equal(d.baslik, "Ozel Ogrenci Basvurulari");
  assert.match(d.metin, /5 Ocak 2027 tarihine kadar/);
  assert.doesNotMatch(d.metin, /Tüm hakları saklıdır/);
  assert.doesNotMatch(d.metin, /yasal dayanak/);
  assert.equal(d.yayin, "2026-12-10");
  assert.equal(d.baglantilar[0].url, "https://uludag.edu.tr/dosyalar/form.pdf");
  assert.equal(d.kapandi, false);
  const k = kuralIleAyristir({ baslik: d.baslik, metin: d.metin, yayin: d.yayin, baglantilar: d.baglantilar });
  assert.equal(k.son_basvuru_tarihi, "2027-01-05");
});

test("kaynak desenleri: ilan bağlantıları seçilir, menü ve sayfalama bağlantıları seçilmez", async () => {
  const { KAYNAKLAR } = await import("./kaynaklar.mjs");
  const desen = (id) => KAYNAKLAR.find((k) => k.id === id).desen;
  const uyar = (id, ornekler) => ornekler.forEach(([u, beklenen]) => assert.equal(desen(id).test(u), beklenen, `${id}: ${u}`));
  uyar("mcbu-duyurular", [
    ["https://www.mcbu.edu.tr/Duyuru/bilimsel-alt-yapi-proje-basvurulari-duyurusu", true],
    ["https://ika.mcbu.edu.tr/Duyuru/hugo-boss-isletmede-mesleki-egitim-kapsaminda-stajyer-ogrenci-talebi", true],
    ["https://ika.mcbu.edu.tr/Sayfa/iskur", false],
    ["https://www.mcbu.edu.tr/Arsiv/1/1?page=2&pageSize=10", false],
  ]);
  uyar("baun-duyurular", [
    ["https://kariyer.balikesir.edu.tr/duyurular/sisecam-ilk-adim-myo-staj-programi-202611301555", true],
    ["https://balikesir.edu.tr/duyurular/erasmus-personel-hareketliligi-202612030836", true],
    ["https://balikesir.edu.tr/duyurular?page=2", false],
    ["https://library.balikesir.edu.tr/blog-detay?id=36", false],
  ]);
  uyar("buu-erasmus", [
    ["https://uludag.edu.tr/erasmus/2026-1-erasmus-staj-hareketliligi-basvuru-ilani-100784", true],
    ["https://uludag.edu.tr/oidb/ozel-ogrenci-basvurulari-deprem-bolgesi2026-2027-bahar-yariyili-101259", true],
    ["https://uludag.edu.tr/erasmus/duyuru", false],
    ["https://uludag.edu.tr/saglikkultur", false],
  ]);
  uyar("coderspace", [
    ["https://coderspace.io/etkinlikler/ai-engineering-career-days-2027/", true],
    ["https://coderspace.io/etkinlikler?page=2", false],
    ["https://coderspace.io/etkinlikler/bootcamp", false],
    ["https://coderspace.io/etkinlikler/hackathon/", false],
  ]);
  uyar("techcareer", [
    ["https://www.techcareer.net/hackathon/ai-builder-challenge-v2", true],
    ["https://www.techcareer.net/hackathon?cpage=2", false],
  ]);
  uyar("competeradar", [
    ["https://www.competeradar.com.tr/yarisma/cosmo-hacks-2026", true],
    ["https://www.competeradar.com.tr/yarismalar/hackathon", false],
  ]);
});

test("hackathon sitesinde tür ve tarih: CompeteRadar benzeri sayfa", async () => {
  const html = `<html><body><nav>Yarışmalar Hackathon Burs</nav><main><h1>Cosmo Hacks 2026</h1>
    <div class="bilgi"><dl><dt>Son başvuru</dt><dd>18 Ocak 2027</dd><dt>Etkinlik tarihi</dt><dd>19 Aralık 2026 – 18 Ocak 2027</dd></dl>
    <p>Online olarak düzenlenen öğrenci hackathonu; lisans ve lisansüstü öğrenciler en fazla 4 kişilik takımlarla katılabilir.</p>
    <p>Projeler son teslim 18 Ocak 16.00 CST (Türkiye saatiyle 19 Ocak 01.00) tarihine kadar gönderilmelidir.</p></div></main></body></html>`;
  const d = genelDetay(html, "https://www.competeradar.com.tr/yarisma/cosmo-hacks-2026");
  assert.equal(d.baslik, "Cosmo Hacks 2026");
  const k = kuralIleAyristir({ baslik: d.baslik, metin: d.metin, yayin: "2026-12-19", sehir: null });
  assert.equal(k.son_basvuru_tarihi, "2027-01-18");
  assert.equal(k.tur, "hackathon");
  assert.equal(k.online, true);
});

test("başlık temizliği ve kenar çubuğu tarihleri", async () => {
  const { baslikTemizle } = await import("./genel.mjs");
  assert.equal(baslikTemizle("ARA 17 2026 Milli Teknoloji Uzmanlık Programları Başvuruları"), "Milli Teknoloji Uzmanlık Programları Başvuruları");
  assert.equal(baslikTemizle("16 Ara 2026 Yaz Okulu Başvuruları Detaylı bilgi için tıklayınız"), "Yaz Okulu Başvuruları");
  assert.equal(baslikTemizle("Gençlik 2053 Hackathonu 10 Aralık 2026"), "Gençlik 2053 Hackathonu");
  // Kenar çubuğu ana içerikten önce gelse ve daha uzun olsa bile h1'den sonraki tarih alınır
  const html = `<html><body><div class="yan"><p>Benzer yarışmalar listesi burada yer alır, ilgini çekebilir.</p><p>Codegeist 2026 son başvuru 22 Aralık 2026 tarihine kadar devam ediyor, kaçırma.</p><p>Başka bir yarışma için son başvuru 22 Aralık 2026, uzun bir açıklama metni burada.</p></div>
    <div class="ana"><h1>Cosmo Hacks 2026</h1><dl><dt>Son başvuru</dt><dd>18 Ocak 2027</dd></dl><p>Online öğrenci hackathonu; lisans ve lisansüstü öğrenciler takım halinde katılabilir.</p></div></body></html>`;
  const d = genelDetay(html, "https://www.competeradar.com.tr/yarisma/cosmo-hacks-2026");
  const k = kuralIleAyristir({ baslik: d.baslik, metin: d.metin, yayin: "2026-12-19", sehir: null });
  assert.equal(k.son_basvuru_tarihi, "2027-01-18");
});

test("liste: boş başlıklı bağlantı hata vermez, kart metnindeki tarih ayrılır", () => {
  const html = `<div><a href="/etkinlikler/bos/"></a></div><div><a href="/etkinlikler/bos/"><img></a><a href="/etkinlikler/bos/"><span>ARA</span><span>17</span><span>2026</span><b>Gerçek Başlık Burada</b></a></div>`;
  const l = genelListe(html, "https://coderspace.io/etkinlikler", /coderspace\.io\/etkinlikler\/[a-z0-9-]+\/?$/);
  assert.equal(l.length, 1);
  assert.equal(l[0].baslik, "Gerçek Başlık Burada");
  assert.equal(l[0].yayin, "2026-12-17");
});

test("detay: div/span içindeki bilgi alanları da okunur (Coderspace/MCBÜ benzeri)", () => {
  const html = `<html><body><div class="logo"><h1>Coderspace</h1></div><div class="ust"><h2>AI &amp; Engineering Career Days 2027</h2>
    <div class="alanlar"><div><span>Son Başvuru</span><span>4 Ocak 2027 - 18:30</span></div><div><span>Konum</span><span>Four Seasons Hotel Bosphorus, İstanbul</span></div></div></div>
    <div class="yan"><div>Benzer etkinlik son başvuru 22 Aralık 2026</div></div></body></html>`;
  const d = genelDetay(html, "https://coderspace.io/etkinlikler/ai-engineering-career-days-2027/", "AI & Engineering Career Days 2027");
  assert.equal(d.baslik, "AI & Engineering Career Days 2027");
  const k = kuralIleAyristir({ baslik: d.baslik, metin: d.metin, yayin: "2026-12-19", sehir: null });
  assert.equal(k.son_basvuru_tarihi, "2027-01-04");
  assert.equal(k.sehir, "İstanbul");
});

test("detay: 'benzer yarışmalar' bloğundaki tarih alınmaz", () => {
  const html = `<html><body><main><h1>Arbiter Hacks V1</h1><p>Online, herkese açık bir hackathon. Ödül havuzu 7.800 dolar.</p>
    <h3>Başvurusu açık benzer yarışmalar</h3><div>Codegeist 2026 · son başvuru 22 Aralık 2026</div></main></body></html>`;
  const d = genelDetay(html, "https://www.competeradar.com.tr/yarisma/arbiter-hacks-v1", "Arbiter Hacks V1");
  assert.doesNotMatch(d.metin, /22 Aralık/);
});

test("baslikTemizle: başlığa karışan özet, tarih, sayaç ve BÜYÜK harf", async () => {
  const { baslikTemizle, GENEL_BASLIK } = await import("./genel.mjs");
  assert.equal(baslikTemizle("Milli Teknoloji Uzmanlık Programları Başvuruları Başladı T.C. Sanayi ve Teknoloji Bakanlığı tarafından Milli Teknoloji Hamlesi kapsamında, teknoloji sektörünün ihtiyaç duyduğu nitelikli i... 01 Aralık 2026 239"), "Milli Teknoloji Uzmanlık Programları Başvuruları Başladı");
  assert.equal(baslikTemizle("Erasmus+ Öğrenim Hareketliliği Başvuruları Başladı Üniversitemiz öğrencilerinin 2027-2028 akademik yılı... 12.12.2026"), "Erasmus+ Öğrenim Hareketliliği Başvuruları Başladı");
  assert.equal(baslikTemizle("2026 Yılı 1416 Bursları Başvuru Süreci Devam Ediyor 11 Aralık, 2026"), "2026 Yılı 1416 Bursları Başvuru Süreci Devam Ediyor");
  assert.equal(baslikTemizle("2026-2027 AKADEMİK YILI ZORUNLU İNGİLİZCE HAZIRLIK SINAVI – II HAKKINDA BİLGİLENDİRME"), "2026-2027 Akademik yılı zorunlu İngilizce hazırlık sınavı – II hakkında bilgilendirme");
  assert.equal(baslikTemizle("KPSS-2026-2: Bazı Kurum ve Kuruluşlarının Kadro ve Pozisyonlarına 2.Yerleştirme"), "KPSS-2026-2: Bazı Kurum ve Kuruluşlarının Kadro ve Pozisyonlarına 2.Yerleştirme");
  assert.ok(GENEL_BASLIK.test("Burs Duyuruları"));
  assert.ok(GENEL_BASLIK.test("Tüm Haberler"));
  assert.ok(!GENEL_BASLIK.test("1416 Bursları 2026 Başvuruları Hakkında"));
});

test("kart başlığı ile sayfa başlığından doğrusu seçilir", () => {
  assert.equal(baslikSec("Kariyer ve İletişim Paneli Üniversitemiz topluluğu tarafından 25 Aralık günü düzenlenecek", "Kariyer ve İletişim Paneli"), "Kariyer ve İletişim Paneli");
  assert.equal(baslikSec("Fen Bilimleri Enstitüsü 2026-2027 Lisansüstü Öğrenci Alım İlan", "Fen Bilimleri Enstitüsü 2026-2027 Lisansüstü Öğrenci Alım İlanları"), "Fen Bilimleri Enstitüsü 2026-2027 Lisansüstü Öğrenci Alım İlanları");
  assert.equal(baslikSec("Burs başvuruları başladı", "Ornek Üniversitesi"), "Burs başvuruları başladı");
});
test("başlığın başındaki birim adı ve tarih atılır", () => {
  assert.equal(baslikTemizle("ÖĞRENCİ 17.12.2026 DevFest Bursa, 19 Aralık'ta"), "DevFest Bursa, 19 Aralık'ta");
  assert.equal(baslikTemizle("Çift Anadal Başvuruları 22-12-2026"), "Çift Anadal Başvuruları");
});

test("ilan metni menüden ve son duyurular listesinden ayrılır", () => {
  const menu = Array.from({ length: 8 }, (_, i) => `<li><a href="/m${i}">Menü bağlantısı ${i}</a></li>`).join("");
  const html = `<body><header><h1>Örnek Üniversitesi</h1><ul>${menu}</ul></header>
    <article><header><h1>Kış Okulu Başvuru Çağrısı</h1></header><div>Paylaş</div>
    <p>Kış okulumuza bütün lisans öğrencileri katılabilir; program ücretsizdir ve yüz yüze yapılacaktır.</p>
    <p>Başvurular 10 Ocak 2027 tarihine kadar <a href="https://forms.gle/x">form</a> ile alınır.</p></article>
    <h3>Son Duyurular</h3><div>Başka ilan son başvuru 2 Ocak 2027 <a href="/tr/duyuru/2">Başvuru</a></div></body>`;
  const d = genelDetay(html, "https://ornek.edu.tr/tr/duyuru/1", "Kış Okulu Başvuru Çağrısı");
  assert.ok(d.baslikBulundu);
  assert.match(d.metin, /10 Ocak 2027/);
  assert.doesNotMatch(d.metin, /Menü|Başka ilan/);
  assert.deepEqual(d.baglantilar.map((b) => b.url), ["https://forms.gle/x"]);
});

test("başlığı kutu içinde yazan ve bütün sayfası form olan site", () => {
  const html = `<body><form><div class="t"><span>Girişimcilik Programı Başvuruları Başladı</span></div><div>Programa son başvuru 15 Ocak 2027 Cuma günüdür, herkes katılabilir.</div></form></body>`;
  const d = genelDetay(html, "https://ornek.edu.tr/d?id=1", "Girişimcilik Programı Başvuruları Başladı");
  assert.match(d.metin, /15 Ocak 2027/);
});

test("kartta etiket ya da kopuk yıl olan başlık sayfadakiyle düzeltilir", () => {
  assert.equal(baslikSec("Yeni Şubat 2027 Dönemi Türkçe Kursu", "Şubat 2027 Dönemi Türkçe Kursu"), "Şubat 2027 Dönemi Türkçe Kursu");
  assert.equal(baslikSec("-2027 Akademik Yılı Lisansüstü İlanı", "2026-2027 Akademik Yılı Lisansüstü İlanı"), "2026-2027 Akademik Yılı Lisansüstü İlanı");
  assert.equal(baslikTemizle("Yemek Bursu Duyurusu 3 Gün Önce 5"), "Yemek Bursu Duyurusu");
});

test("birim adı ilan başlığı sayılmaz, açıklamadan düğme satırları atılır", () => {
  const html = `<body><h2>LİSANSÜSTÜ EĞİTİM ENSTİTÜSÜ</h2><h1>Lisansüstü Eğitim Enstitüsü 2026-2027 Bahar Yarıyılı Öğrenci Alım İlanı</h1><p>Başvurular 31 Aralık 2026 tarihine kadar enstitünün çevrim içi sisteminden yapılır.</p></body>`;
  assert.match(genelDetay(html, "https://a.edu.tr/d/1", "Lisansüstü Eğitim Enstitüsü 2026-2027 Bahar Yarıyılı Öğrenci Alım İlanı").baslik, /Öğrenci Alım İlanı/);
  assert.equal(aciklamaMetni("Kış Okulu\n24 Aralık 2026\n+\n-\nYazdır\n547 görüntülenme\nProgram ücretsizdir.", "Kış Okulu"), "Program ücretsizdir.");
});

test("menüdeki birim adı ilan sayılmaz", () => {
  assert.equal(birimAdiMi("Lisansüstü Eğitim Enstitüsü"), true);
  assert.equal(birimAdiMi("Lisansüstü Eğitim Enstitüsü 2026-2027 Bahar Öğrenci Alımı"), false);
});

test("İngilizce başvuru aralığı ve kapanış günü okunur", async () => {
  const { tarihleriSinifla } = await import("./kural.mjs");
  const t = (m) => tarihleriSinifla(ingilizceyiCevir(m), "2026-12-10").son_basvuru_tarihi;
  assert.equal(t("The applications for Short-Term Doctoral Traineeship within the 2025/2026 project & Consortium Budgets will be accepted between 10.12.2026-08.01.2027 by 16:00. Mobility must end by 31.07.2027."), "2027-01-08");
  assert.equal(t("Applications open on Monday, December 14, 2026, and close on Friday, January 8, 2027."), "2027-01-08");
  assert.equal(yayinTarihi("March 5, 2026 Uncategorized"), "2026-03-05");
});

test("boşlukla ayrılmış kart takvimi yayın tarihidir ve başlıktan atılır", () => {
  assert.equal(yayinTarihi("16 12 2026 2026-2027 Akademik Yılı Erasmus+ Öğrenci Staj Hareketliliği Ek Başvuru İlanı"), "2026-12-16");
  assert.equal(baslikTemizle("16 12 2026 2026-2027 Akademik Yılı Erasmus+ Staj Hareketliliği İlanı"), "2026-2027 Akademik Yılı Erasmus+ Staj Hareketliliği İlanı");
  assert.equal(yayinTarihi("Salon 3 2026 kişi"), null);
});

test("yayın tarihi sayfanın yapılandırılmış verisinden okunur", () => {
  const d = genelDetay('<script type="application/ld+json">{"datePublished":"2026-12-18T10:00:00+03:00"}</script><h1>Burs Başvuruları Başladı</h1><p>Başvurular başladı.</p>', "https://x.edu.tr/a", "Burs Başvuruları Başladı");
  assert.equal(d.yayin, "2026-12-18");
});

test("her bağlantıda aynı olan title niteliği ve gün adı başlık sayılmaz", () => {
  const html = [1, 2, 3, 4, 5].map((n) => `<li><a title="Ege Üniversitesi" href="/duyuru/burs-ilani-${n}">Burs başvuruları ${n}. ilan</a></li>`).join("")
    + '<div><a href="/duyuru/erasmus-staj-ilani"><h4>Çarşamba</h4><span>23</span><p>Erasmus staj hareketliliği başvuruları</p></a></div>'
    + '<div><p>Yemek bursu başvuruları başladı</p><a href="/duyuru/yemek-bursu-2026">tıklayınız.</a></div>';
  const b = genelListe(`<ul>${html}</ul>`, "https://ege.edu.tr/", /\/duyuru\/.+/).map((o) => o.baslik);
  assert.equal(b[0], "Burs başvuruları 1. ilan");
  assert.match(b[5], /Erasmus staj hareketliliği başvuruları/);
  assert.equal(b[6], "Yemek bursu başvuruları başladı");
});

test("resim bağlantısının kart metni, aynı ilanın gerçek başlığının yerine geçmez", () => {
  const html = '<div><a href="/duyuru/erasmus-2027"><img src="a.jpg"></a><p>Üniversitemiz tarafından yürütülen program için uzun bir açıklama cümlesi burada yer alıyor</p></div><div><a href="/duyuru/erasmus-2027">2027 Erasmus başvuruları</a></div>';
  assert.deepEqual(genelListe(html, "https://x.edu.tr/", /\/duyuru\/.+/).map((o) => o.baslik), ["2027 Erasmus başvuruları"]);
});

test("Mayıs, İngilizce May sanılmaz; akademik yıl ve gün adı yayın tarihini bozmaz", () => {
  assert.equal(ingilizceyiCevir("Başvurular 15 Mayıs 2027 tarihine kadar"), "Başvurular 15 Mayıs 2027 tarihine kadar");
  assert.equal(ingilizceyiCevir("deadline 15 May 2027"), "son başvuru 15 mayıs 2027");
  assert.equal(yayinTarihi("Eklenme 18 Mayıs Pazartesi, 2026"), "2026-05-18");
  assert.equal(baslikTemizle("10 Aralık 2026-2027 Bahar Dönemi Lisansüstü Başvuruları"), "2026-2027 Bahar Dönemi Lisansüstü Başvuruları");
  assert.equal(baslikTemizle("16 Aralık 2026, Çarşamba 2026-2027 Bahar Dönemi Öğrenci Alımı"), "2026-2027 Bahar Dönemi Öğrenci Alımı");
});

test("takvim yaprağındaki gün, akademik yıla değil en son geçmiş yıla aittir", () => {
  assert.equal(yayinTarihi("15 Eylül 2026-2027 Güz Yarıyılı Başvuruları", "2026-12-25"), "2026-09-15");
  assert.equal(yayinTarihi("30 Aralık 2026-2027 Yeni Dönem Erasmus", "2026-12-25"), "2025-12-30");
});
