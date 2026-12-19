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
    sinir: 6,
  };
}
