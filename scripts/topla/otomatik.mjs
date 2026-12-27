// Türkiye'deki üniversiteler için otomatik kaynak: duyuru sayfasını sitenin ana sayfasından kendisi bulur.
// Her üniversite için ayrı ayrıştırıcı yazmak yerine:
//   1. Ana sayfada "Duyurular" / "Tüm Duyurular" bağlantısını arar (yoksa ana sayfanın kendisi liste sayılır).
//   2. Listede, üniversitenin alan adında olup adresinde "duyuru" geçen ilan bağlantılarını alır.
//   3. İlan sayfalarını genel ayrıştırıcıyla (genel.mjs) okur.
import { readFileSync } from "node:fs";
import * as cheerio from "cheerio";

const temiz = (s) => (s ?? "").replace(/\s+/g, " ").trim();

/** src/lib/universiteler.json: uygulamanın profil seçenekleriyle aynı liste. */
export function universiteListesi() {
  return JSON.parse(readFileSync(new URL("../../src/lib/universiteler.json", import.meta.url), "utf8"));
}

const okulAdlari = new Map();
/** Başlık bir üniversitenin adıyla başlıyorsa listedeki yazılışı: "Sinop üniversitesi 2026-2027 … ilanı" → "Sinop Üniversitesi". */
export function anilanOkul(baslik) {
  const ad = (s) => s.toLocaleLowerCase("tr").replace(/[âî]/g, (h) => (h === "â" ? "a" : "i"));
  if (!okulAdlari.size) for (const u of universiteListesi()) okulAdlari.set(ad(u.ad), u.ad);
  const m = /^\s*(?:t\.?c\.?\s*)?((?:[^\s]+\s+){1,6}?(?:üniversitesi|enstitüsü))(?=\s)/.exec(ad(baslik));
  return (m && okulAdlari.get(m[1].replace(/\s+/g, " "))) || null;
}

/** Listedeki yazılışıyla verilen üniversitenin şehri. */
export const okulunSehri = (ad) => (ad && universiteListesi().find((u) => u.ad === ad)?.sehir) || null;

const kacis = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/**
 * İlan bağlantısı deseni: üniversitenin (alt) alan adında, yolunda duyuru/announcement geçen ve
 * ardından bir ilan adı ya da numarası gelen adresler. Liste/sayfalama adresleri uymaz.
 */
export function ilanDeseni(alan) {
  return new RegExp(
    `^https?:\\/\\/([a-z0-9-]+\\.)*${kacis(alan)}\\/` +
    `(?:[^?#]*\\/)?(?:duyuru|duyurular|duyuru-detay|duyurudetay|announcement|announcements|d)(?:\\/|-detay\\/|\\.aspx\\?|\\?|\\/detay\\/)` +
    `(?=[^#]*[a-z0-9çğıöşü]{3,}[-_][a-z0-9çğıöşü]|[^#]*(?:id=|\\/)\\d{2,})(?![^#]*[?&](page|sayfa|p)=\\d+$)[^#]+$`,
    "i",
  );
}

/**
 * Geniş desen: birincil desen hiçbir bağlantı bulamazsa kullanılır. "notice", "detay", "icerik", "content",
 * "haberduyuru" gibi yolları ve ?id= biçimini de kabul eder. Gürültüyü başlık ve fırsat süzgeçleri eler.
 */
export function genisDesen(alan) {
  return new RegExp(
    `^https?:\\/\\/([a-z0-9-]+\\.)*${kacis(alan)}\\/` +
    `(?:[^?#]*\\/)?[^/?#]*(?:duyuru|notice|announcement|haberduyuru|detay|detail|icerik|content|haber-duyuru)[^/?#]*(?:\\/|\\?|\\.aspx\\?|\\.php\\?|-)` +
    `(?=[^#]*[a-z0-9çğıöşü]{3,}[-_][a-z0-9çğıöşü]|[^#]*(?:id=|\\/|-)\\d{2,})(?![^#]*[?&](page|sayfa|p)=\\d+$)[^#]+$`,
    "i",
  );
}

/** Serbest desen: üniversitenin alanındaki her içerik sayfası. Yalnızca öteki desenler boş kalınca, uzun başlıklarla kullanılır. */
export function serbestDesen(alan) {
  return new RegExp(`^https?:\\/\\/([a-z0-9-]+\\.)*${kacis(alan)}\\/(?=[^#]*[a-z0-9çğıöşü%]{3,})(?![^#]*\\.(pdf|docx?|xlsx?|jpe?g|png|zip)([?#]|$))[^#]+$`, "i");
}

/** Teşhis için: bağlantısı bulunamayan sayfadaki uzun başlıklı bağlantılardan örnekler. */
export function baglantiOrnekleri(html, tabanUrl, adet = 12) {
  const $ = cheerio.load(html);
  return $("a[href]").toArray().map((a) => ({ metin: temiz($(a).text() || $(a).attr("title")), href: $(a).attr("href") }))
    .filter((x) => x.metin.length >= 20).slice(0, adet)
    .map((x) => { try { return `${x.metin.slice(0, 50)} → ${new URL(x.href, tabanUrl)}`; } catch { return x.metin.slice(0, 50); } });
}

/** Otomatik kaynaklarda (kimsenin elle ayarlamadığı) yalnızca başlığında açık bir fırsat işareti olan duyurular alınır. */
export const OTO_FIRSAT = /başvuru|burs|staj|erasmus|mevlana|farabi|hackathon|hackaton|ideathon|datathon|yarışma|kariyer|fuar|kurs|bootcamp|sertifika|tübitak|teknofest|ünides|iş ilanı|uzmanlık programı|zirve|konferans|kongre|seminer|söyleşi|panel|atölye|çağrı|lisansüstü|yüksek lisans|doktora|araştırma görevlisi|öğrenci alım|değişim program|hareketlili|yatay geçiş|kısmi zamanlı|iş ?kur gençlik|gençlik program|teknoloji|girişim/i;
export const OTO_ALAKASIZ = /sınav (programı|takvimi|salon|yerleri|tarihleri)|final|bütünleme|ara sınav|vize|mazeret|ders (programı|kayıt)|kayıt yenileme|lojman|parola|şifre|çalışma saatleri|müsabaka|maç|anket|af kanunu|tez (teslim|savunma|[iİ]zleme)|(doktora|lisans) savunma|savunma s[ıi]nav|t[iİ]k (rapor|sunum|toplant)|seminer sunu|yatay geçiş sonuç|kesin kayıt|kayıt hakkı kazanan|danışman(?!lık)|yemekhane|menü|ulaşım|servis|kapanış|tatil|bakım|kesinti|seçim|başarıyla tamamlandı|ziyaret|tebrik|akademik teşvik|(?<!öğrenci ve (?:akademik )?)personel(?! (?:ve )?öğrenci)|öğretim (üyesi|elemanı|görevlisi)|kamu konut|tahsisli konut|azami (öğrenim )?süre|madalya|ödül (al|kazan|tören)|ödülle (dön|ayrıl)|sahiplerini buldu|sonu[çc](u|lar|ları)\b|ön değerlendirme|(gerçekleştirildi|düzenlendi|tamamla(n)?dı|ele alındı|buluştu(rdu)?|imzalandı|anıldı|kutlandı|konuşuldu|tanıtıldı)$/iu;

/**
 * Yayın tarihi olmayan tanıtım/mevzuat sayfaları: ilan değildir, açılıp tarama sınırını doldurmasın.
 * Başlıkta yıl ya da "başladı/uzatıldı/ilanı" varsa duyuru olabilir, elenmez.
 */
export function sabitSayfaMi(baslik) {
  const b = baslik.toLocaleLowerCase("tr");
  if (/faaliyet raporu|beyanname|el kitabı|charter|policy|politika beyan/.test(b)) return true;
  if (/20\d{2}|başla|uzat|açıl|ilan|duyuru|çağrı|son gün|son başvuru|başvurular|açıklan/.test(b) && !/yönetmeli|yönerge/.test(b)) return false;
  return /yönetmeli|yönerge|mevzuat|etik kurul|komisyon|beyanname|faaliyet raporu|politika|usul|esaslar|akademik takvim|form(u|ları)?$|belge(si|ler|leri)?$|dilekçe|nedir|nasıl|kılavuzu$|rehberi$|sorular|sorumlulu|koordinatörlüğü$|direktörlüğü$|anabilim dal|bölümü$|tez (kapağı|yazım)|^(tezli |tezsiz )?(yüksek lisans|doktora|lisansüstü)( programları| programı)?$|programları$|anlaşma|ücret|iletişim|salonları|şartları|süreci|öğrenci hareketliliği$/.test(b);
}

/**
 * Başlığındaki dönem geçmiş mi? Yayın tarihi bilinmeyen ilanlar için: "2026-2027 güz … başvuru" aralıkta, "2024-2025 …" her zaman geçmiştir.
 * Erasmus proje yılları (2025 KA131, 2025 projesi) sonraki yıllarda da başvuruya açılır, geçmiş sayılmaz.
 */
export function gecmisDonem(baslik, bugun) {
  const b = baslik.toLocaleLowerCase("tr");
  const donemler = [...b.matchAll(/(20\d{2})\s?[-–/]\s?(20\d{2})(?!\d)/g)].map((m) => +m[1]);
  const yil = +bugun.slice(0, 4), akademik = bugun.slice(5, 7) >= "09" ? yil : yil - 1;
  if (donemler.length) {
    const son = Math.max(...donemler);
    return son < akademik || (son === akademik && /güz/.test(b) && !/bahar/.test(b) && bugun > `${akademik}-11-15`);
  }
  const yillar = [...b.matchAll(/(?<![\d/-])20[1-9]\d(?![\d-])/g)].map((m) => +m[0]);
  return yillar.length > 0 && Math.max(...yillar) < yil && !/proje|sözleşme|ka ?1|erasmus/.test(b);
}

const LISTE_METNI = /^(tüm|bütün)?\s*duyurular(ı| arşivi)?$|^tüm duyurular|^duyuru arşivi$|^tümünü gör|^daha fazla duyuru|^all announcements$/i;

/** Ana sayfadan duyuru listesi adresini bulur; bulamazsa null. */
export function listeSayfasiBul(html, tabanUrl, alan) {
  const $ = cheerio.load(html);
  const ayni = new RegExp(`^https?:\\/\\/([a-z0-9-]+\\.)*${kacis(alan)}(\\/|$)`, "i");
  const adaylar = [];
  $("a[href]").each((_, a) => {
    let u;
    try { u = new URL($(a).attr("href"), tabanUrl); } catch { return; }
    u.hash = "";
    const adres = u.toString();
    if (!ayni.test(adres)) return;
    const metin = temiz($(a).text() || $(a).attr("title"));
    const yol = decodeURIComponent(u.pathname + u.search).toLocaleLowerCase("tr");
    let puan = 0;
    if (LISTE_METNI.test(metin)) puan += 3;
    else if (/duyuru/i.test(metin) && metin.length < 30) puan += 1;
    if (/duyurular?\/?$|duyuru\/(liste|tum|tumu|arsiv)|duyuru-?liste|duyurular\.aspx|announcements?\/?$|\/duyuru\/?$/.test(yol)) puan += 2;
    if (/\/(www|tr)?\/?$/.test(u.pathname) && !u.search) puan = 0; // ana sayfanın kendisi
    if (puan > 0) adaylar.push({ adres, puan, alt: u.hostname.split(".").length });
  });
  // En yüksek puan; eşitse ana alan adındaki (alt birim olmayan) sayfa
  adaylar.sort((x, y) => y.puan - x.puan || x.alt - y.alt);
  return adaylar[0]?.puan >= 2 ? adaylar[0].adres : null;
}

// Öğrenciye yönelik ilanların asıl yayımlandığı birimler. alt: ana sayfada bağlantı yoksa denenecek yaygın alt alan adları.
const BIRIMLER = [
  { tur: "enstitu", desen: /lisansüstü eğitim|(fen|sosyal|sağlık) bilimleri enstitüsü|^enstitü(ler)?$/, alt: ["lee", "enstitu", "fbe", "sbe"] },
  { tur: "erasmus", desen: /erasmus|uluslararası (ilişkiler|ofis)|dış ilişkiler|değişim programları/, alt: ["erasmus", "international", "uluslararasi"] },
  { tur: "kariyer", desen: /kariyer/, alt: ["kariyer"] },
  { tur: "ogrenci", desen: /öğrenci işleri/, alt: ["oidb", "ogrenciisleri"] },
];

/** Ana sayfadaki birim bağlantılarından her tür için en uygun olanı: Map(tür -> adres). turBul(metin) türü ya da undefined döndürür. */
function enUygunBaglanti(html, tabanUrl, alan, turBul) {
  const $ = cheerio.load(html);
  const ayni = new RegExp(`^https?:\\/\\/([a-z0-9-]+\\.)*${kacis(alan)}(\\/|$)`, "i");
  const ana = new URL(tabanUrl).hostname.replace(/^www\./, "");
  const bulunan = new Map();
  $("a[href]").each((_, a) => {
    let u;
    try { u = new URL($(a).attr("href"), tabanUrl); } catch { return; }
    u.hash = "";
    const metin = temiz($(a).text() || $(a).attr("title")).toLocaleLowerCase("tr");
    // Uzun ya da başvuru/sonuç anlatan metin birim adı değil, haber başlığıdır
    if (!ayni.test(u.toString()) || metin.length > 60 || /başvur|sonuç|ilan|\.(pdf|docx?)$|takvim|yönerge|form/.test(`${metin} ${u.pathname}`)) return;
    const altSite = u.hostname.replace(/^www\./, "") !== ana;
    if (!altSite && u.pathname.length < 2) return;
    const tur = turBul(metin);
    if (!tur) return;
    const puan = (altSite ? 4 : 0) + (u.pathname.length < 5 ? 2 : 0) - metin.length / 60;
    if (!(bulunan.get(tur)?.puan >= puan)) bulunan.set(tur, { puan, adres: u.toString() });
  });
  return new Map([...bulunan].map(([tur, b]) => [tur, b.adres]));
}

/**
 * Ana sayfadaki enstitü, Erasmus, kariyer ve öğrenci işleri sitelerinin adresleri; her türden en uygun biri.
 * Döner: [{ tur, adresler }]. Bağlantısı bulunamayan birimde denenecek olası adresler listelenir (tahmin: true).
 */
export function birimSiteleri(html, tabanUrl, alan) {
  const bulunan = enUygunBaglanti(html, tabanUrl, alan, (metin) => BIRIMLER.find((b) => b.desen.test(metin))?.tur);
  return BIRIMLER.map((b) => (bulunan.has(b.tur)
    ? { tur: b.tur, adresler: [bulunan.get(b.tur)], tahmin: false }
    : { tur: b.tur, adresler: b.alt.map((x) => `https://${x}.${alan}/`), tahmin: true }));
}

/** Listesi bulunan üniversite için genel ayrıştırıcıya verilecek kaynak tanımı. */
export function otomatikKaynak(u) {
  return {
    id: `oto-${u.alan.replace(/\.edu\.tr$|\.edu$/, "").replace(/[^a-z0-9]+/g, "-")}`,
    ad: u.ad,
    ana: `https://www.${u.alan}/`,
    tip: "genel",
    otomatik: true,
    universite: u.ad,
    sehir: u.sehir,
    erasmusOkulaOzel: true,
    desen: ilanDeseni(u.alan),
    genisDesen: genisDesen(u.alan),
    serbestDesen: serbestDesen(u.alan),
    sinir: 10,
  };
}

// "sbe" burada yok: kimi okulda Sosyal, kiminde Sağlık Bilimleri Enstitüsü demek; hangisi olduğu sayfasından okunur.
// [site adı, enstitü, ana sayfada bağlantı yoksa denenecek yaygın alt alan adları]
const ENSTITULER = [
  [/^(fbe|fenbil|fen-?bilimleri|fenbilim)/, "Fen Bilimleri Enstitüsü", ["fbe", "fenbilimleri"]],
  [/^(sobe\.|sosyal-?b|sosbil)/, "Sosyal Bilimler Enstitüsü", ["sbe", "sosyalbilimler", "sosbil"]],
  [/^(sabe\.|sagbe\.|sagbil|saglik-?b)/, "Sağlık Bilimleri Enstitüsü", ["sabe", "sagbe", "saglikbilimleri", "sagbil"]],
  [/^(ebe\.|egitim-?bil)/, "Eğitim Bilimleri Enstitüsü", ["ebe", "egitimbilimleri", "egitimbil"]],
];
/** Sitesinin adından belli olan enstitü ("fbe.ornek.edu.tr"); belli değilse null. */
export function siteninEnstitusu(url) {
  let ad; try { ad = new URL(url).hostname.replace(/^www\./, ""); } catch { return null; }
  return ENSTITULER.find(([desen]) => desen.test(ad))?.[1] ?? null;
}

const enstituSay = (metin) => ENSTITULER.map(([, ad]) => [ad, metin.split(ad.toLocaleLowerCase("tr").replace("enstitüsü", "enstitü")).length - 1]).filter(([, n]) => n).sort((x, y) => y[1] - x[1]);
/** Açılan enstitü sitesinin adı: önce sayfa başlığından, sonra sayfada en çok geçen addan, en son adresinden. Tek çatı enstitüde null. */
export function sayfaninEnstitusu(html, url) {
  const $ = cheerio.load(html);
  const baslik = temiz($("title").first().text()).toLocaleLowerCase("tr");
  if (/lisansüstü eğitim/.test(baslik)) return null;
  const [ilk] = enstituSay(baslik);
  if (ilk) return ilk[0];
  $("script, style").remove();
  const sayilan = enstituSay(temiz($("body").text()).toLocaleLowerCase("tr"));
  if (sayilan.length && sayilan[0][1] >= 2 * (sayilan[1]?.[1] ?? 0)) return sayilan[0][0];
  return siteninEnstitusu(url);
}

/**
 * Lisansüstü işleri tek çatıda olmayan üniversitenin, taranan enstitü (ilk) dışındaki enstitüleri (birimSiteleri biçiminde).
 * Taranan site tek bir alanın enstitüsü değilse (ilk: null, ör. "lee.ornek.edu.tr") hepsi oradadır: boş döner.
 */
export function digerEnstituler(html, tabanUrl, alan, ilk) {
  if (!ilk) return [];
  const bulunan = enUygunBaglanti(html, tabanUrl, alan, (metin) => ENSTITULER.find(([, ad]) => metin.includes(ad.toLocaleLowerCase("tr").replace("enstitüsü", "enstitü")))?.[1]);
  return ENSTITULER.filter(([, ad]) => ad !== ilk).map(([, ad, alt]) => (bulunan.has(ad)
    ? { tur: ad, adresler: [bulunan.get(ad)], tahmin: false }
    : { tur: ad, adresler: alt.map((x) => `https://${x}.${alan}/`), tahmin: true }));
}

/**
 * Aynı üniversitenin iki enstitüsü "Lisansüstü Öğrenci Alım İlanı" gibi aynı başlığı kullanıyor.
 * Başlık enstitüyü söylemiyorsa başına eklenir: ilanlar karışmaz, öğrenci hangisi olduğunu görür.
 */
export function enstituluBaslik(baslik, enstitu) {
  if (!enstitu || /enstit/i.test(baslik) || !/lisansüstü|yüksek lisans|doktora|öğrenci alım/.test(baslik.toLocaleLowerCase("tr"))) return baslik;
  return `${enstitu}: ${baslik}`;
}
