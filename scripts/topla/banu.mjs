// BANÜ duyuru sayfalarını okur ve ayrıştırır.
import * as cheerio from "cheerio";

const TARAYICI = "FirsatRadari-Toplayici/1.0 (+https://github.com/firsat-paneli/firsat-paneli)";

export async function sayfaGetir(url, { deneme = 2 } = {}) {
  let son;
  for (let i = 0; i <= deneme; i++) {
    try {
      const yanit = await fetch(url, { headers: { "user-agent": TARAYICI, "accept-language": "tr" }, signal: AbortSignal.timeout(20_000) });
      if (!yanit.ok) throw new Error(`HTTP ${yanit.status}`);
      return await yanit.text();
    } catch (e) {
      son = e;
      await new Promise((r) => setTimeout(r, 1500 * (i + 1)));
    }
  }
  throw new Error(`${url} alınamadı: ${son?.message ?? son}`);
}

const temiz = (s) => (s ?? "").replace(/\s+/g, " ").trim();

/** "18.12.2026" -> "2026-12-18" */
export function noktaliTarih(s) {
  const m = /(\d{1,2})\.(\d{1,2})\.(\d{4})/.exec(s ?? "");
  if (!m) return null;
  return `${m[3]}-${m[2].padStart(2, "0")}-${m[1].padStart(2, "0")}`;
}

/** Liste sayfasındaki duyurular: { baslik, url, ozet, yayin } */
export function listeAyristir(html, tabanUrl) {
  const $ = cheerio.load(html);
  const goruldu = new Set();
  const sonuc = [];
  $("h5 a[href*='/d/']").each((_, a) => {
    const href = $(a).attr("href");
    if (!href) return;
    const url = new URL(href, tabanUrl).toString();
    if (goruldu.has(url)) return;
    goruldu.add(url);
    const kutu = $(a).closest("h5").parent();
    const ozet = temiz(kutu.find("p").first().text());
    let yayin = null;
    kutu.find("li").each((_, li) => { yayin ??= noktaliTarih($(li).text()); });
    sonuc.push({ baslik: temiz($(a).text()), url, ozet, yayin });
  });
  return sonuc;
}

/** Duyuru sayfasının metni: başlık (h3) ve onu izleyen paragraflar. */
export function detayAyristir(html, url) {
  const $ = cheerio.load(html);
  const h3 = $("h3").filter((_, e) => temiz($(e).text()).length > 3).first();
  const kap = h3.length ? h3.parent() : $("main, #main-content, body").first();
  const paragraflar = [];
  kap.find("p, li").each((_, p) => {
    const t = temiz($(p).text());
    if (!t || /^Gösterim:|Güncelleme Tarihi:/.test(t)) return;
    paragraflar.push(t);
  });
  const baglantilar = [];
  kap.find("a[href]").each((_, a) => {
    const h = $(a).attr("href");
    if (!h || h.startsWith("#") || h.startsWith("mailto:")) return;
    try { baglantilar.push({ metin: temiz($(a).text()), url: new URL(h, url).toString() }); } catch { /* geçersiz bağlantı */ }
  });
  return { baslik: temiz(h3.text()), metin: paragraflar.join("\n"), baglantilar };
}
