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
export const OTO_FIRSAT = /başvuru|burs|staj|erasmus|mevlana|farabi|hackathon|hackaton|ideathon|datathon|yarışma|kariyer|fuar|kurs|bootcamp|sertifika|tübitak|teknofest|ünides|iş ilanı|uzmanlık programı|zirve|konferans|kongre|seminer|söyleşi|panel|atölye|çağrı|lisansüstü|yüksek lisans|doktora|araştırma görevlisi|öğrenci alım|değişim program|gençlik program|teknoloji|girişim/i;
export const OTO_ALAKASIZ = /sınav (programı|takvimi|salon|yerleri|tarihleri)|final|bütünleme|ara sınav|vize|mazeret|ders (programı|kayıt)|kayıt yenileme|lojman|parola|şifre|çalışma saatleri|müsabaka|maç|anket|af kanunu|tez (teslim|savunma)|yatay geçiş sonuç|kesin kayıt|kayıt hakkı kazanan|danışman|yemekhane|menü|ulaşım|servis|kapanış|tatil|bakım|kesinti|seçim|başarıyla tamamlandı|ziyaret|tebrik|akademik teşvik|personel|öğretim (üyesi|elemanı|görevlisi)|kamu konut|tahsisli konut|azami (öğrenim )?süre|madalya|ödül (al|kazan|tören)|ödülle (dön|ayrıl)|sahiplerini buldu|sonu[çc](u|lar|ları)\b|ön değerlendirme|(gerçekleştirildi|düzenlendi|tamamla(n)?dı|ele alındı|buluştu(rdu)?|imzalandı|anıldı|kutlandı|konuşuldu|tanıtıldı)$/iu;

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
