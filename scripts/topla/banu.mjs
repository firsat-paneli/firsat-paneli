// BANÜ duyuru sayfalarını okur ve ayrıştırır.
import { execFile } from "node:child_process";
import { promisify } from "node:util";
import * as cheerio from "cheerio";

/** İçeriğini tarayıcıda çizen siteler için sayfayı Chrome'da açar; Chrome yoksa null. Bot denetimi olan sayfaya karışmaz. */
export async function tarayiciylaGetir(url, { sure = 40_000 } = {}) {
  const chrome = process.env.CHROME_YOLU ?? "google-chrome";
  try {
    const { stdout } = await promisify(execFile)(chrome, ["--headless=new", "--disable-gpu", "--no-sandbox", "--blink-settings=imagesEnabled=false", `--user-agent=${TARAYICI}`,
      "--virtual-time-budget=12000", "--dump-dom", url], { timeout: sure, maxBuffer: 20_000_000 });
    return stdout || null;
  } catch { return null; }
}

/** Sayfa bir insan doğrulaması mı gösteriyor? Böyle siteler atlanır, denetim aşılmaya çalışılmaz. */
export const DOGRULAMA = /<title>[^<]*(just a moment|bir dakika lütfen|attention required|güvenlik (kontrol|doğrula))/i;

// Bazı üniversite siteleri tarayıcı olmayan istemcileri reddediyor (HTTP 403); kimliğimizi saklamadan tarayıcı uyumlu bir ad kullanılır.
export const TARAYICI = "Mozilla/5.0 (compatible; FirsatRadari-Toplayici/1.0; +https://github.com/firsat-paneli/firsat-paneli)";

/** Eski siteler windows-1254 / iso-8859-9 kullanıyor; UTF-8 sayılırsa Türkçe harfler bozulur. */
export function metneCevir(baytlar, icerikTuru) {
  const kume = /charset=["']?([\w-]+)/i;
  const ad = kume.exec(icerikTuru ?? "")?.[1] ?? kume.exec(new TextDecoder("latin1").decode(baytlar.slice(0, 2048)))?.[1] ?? "utf-8";
  try { return new TextDecoder(ad).decode(baytlar); } catch { return new TextDecoder().decode(baytlar); }
}

export async function sayfaGetir(url, { deneme = 2, sure = 20_000 } = {}) {
  let son;
  for (let i = 0; i <= deneme; i++) {
    try {
      const yanit = await fetch(url, { headers: { "user-agent": TARAYICI, "accept-language": "tr,en;q=0.8", accept: "text/html,application/xhtml+xml,*/*;q=0.8" }, signal: AbortSignal.timeout(sure) });
      if (!yanit.ok) throw new Error(`HTTP ${yanit.status}`);
      return metneCevir(new Uint8Array(await yanit.arrayBuffer()), yanit.headers.get("content-type"));
    } catch (e) {
      son = e;
      if (i < deneme) await new Promise((r) => setTimeout(r, 1500 * (i + 1)));
    }
  }
  const neden = son?.cause?.code ?? son?.cause?.message; // "fetch failed" tek başına neyin bozuk olduğunu söylemez
  throw new Error(`${url} alınamadı: ${son?.message ?? son}${neden ? ` (${neden})` : ""}`);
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

const harfler = (s) => s.toLocaleLowerCase("tr").replace(/[^a-zçğıöşü0-9]/g, "");

/** Duyuru sayfasının metni: başlık (h3) ve onu izleyen paragraflar.
 *  Sayfada menü başlıkları da h3 olabildiği için, listedeki başlığa en çok benzeyen ve ardından paragraf gelen h3 seçilir. */
export function detayAyristir(html, url, beklenenBaslik = "") {
  const $ = cheerio.load(html);
  const hedef = harfler(beklenenBaslik);
  const adaylar = $("h3").toArray().filter((e) => temiz($(e).text()).length > 3);
  const puan = (e) => {
    const b = harfler($(e).text());
    const benzer = hedef && b ? (b === hedef ? 3 : hedef.includes(b) || b.includes(hedef) ? 2 : 0) : 0;
    return benzer + ($(e).parent().find("p").length > 0 ? 1 : 0);
  };
  const h3 = $(adaylar.sort((a, b) => puan(b) - puan(a))[0] ?? []);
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
