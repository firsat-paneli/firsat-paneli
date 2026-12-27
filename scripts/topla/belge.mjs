// İlanın ekindeki belge ya da "tıklayınız" sayfası: son başvuru tarihi ilanda yazmıyorsa buradan okunur.
import { execFile } from "node:child_process";
import { mkdtemp, readdir, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { promisify } from "node:util";
import { extractText } from "unpdf";
import { TARAYICI } from "./banu.mjs";
import { tarihleriBul, tarihleriSinifla } from "./kural.mjs";

const EN_BUYUK = 8_000_000; // bayt
const EN_UZUN = 30_000; // harf: son başvuru tarihi ilanın ilk sayfalarındadır

const TARANMIS_SAYFA = 3; // taranmış belgede okunan sayfa sayısı

const ISTENEN = /ilan|duyuru|başvur|basvur|takvim|şartname|sartname|afiş|afis|doküman|dokuman|döküman|detay|ayrıntı|ayrinti|tıkla|tikla|indir|metni|çağrı|cagri|call|announcement/i;
const ISTENMEYEN = /form(?!asyon)|dilekçe|dilekce|yönerge|yonerge|yönetmelik|yonetmelik|kılavuz|kilavuz|klavuz|kvkk|aydınlatma|aydinlatma|kimlik|ücret|ucret|iletişim|iletisim|rehber|politika|protokol|kontenjan|sonuç|sonuc|liste|denklik|puan|vpn|genel[-_ ]*(şart|sart)|ilkeleri/i;
const ONCELIKLI = /takvim|ilan(?=[ıi]?(?![a-zçğıöşü]))|başvuru (koşul|şart|kılavuz)|basvuru[-_ ]k[ıi]lavuz|basvuru[-_ ](kosul|sart)/i;

/** İlandaki bağlantılardan tarihi taşıyabilecek belgeler (PDF, Word) ve kısa ilanlarda devam sayfası; en umutlu önce. */
export function devamAdaylari(baglantilar, ilanUrl, metin) {
  const ev = new URL(ilanUrl).hostname.split(".").slice(-3).join(".");
  const puanli = [];
  // Bağlantı yapılmadan düz yazı olarak verilen adresler
  const duz = [...metin.matchAll(/https?:\/\/[^\s<>"')]+[^\s<>"').,;]/g)].map(([url]) => ({ metin: url, url })).filter((x) => !baglantilar.some((b) => b.url === x.url));
  for (const b of [...baglantilar, ...duz]) {
    let u;
    try { u = new URL(b.url); } catch { continue; }
    let yol = u.pathname;
    try { yol = decodeURIComponent(yol); } catch { /* bozuk kodlama */ }
    // Türkçe küçük harf: "TIKLAYINIZ" ve "İLAN" yalnızca böyle "tıklayınız" ve "ilan" ile eşleşir
    const yazi = b.metin.toLocaleLowerCase("tr"), dosya = /\.(?:ashx|aspx|php)$/i.test(yol) ? [...u.searchParams.values()].find((v) => /\.(pdf|docx)$/i.test(v)) : null; // "indir.ashx?f=ilan.pdf"
    const son = dosya ?? yol.split("/").pop();
    const ad = `${yazi} ${son} ${son.toLocaleLowerCase("tr")}`;
    if (!/^https?:$/.test(u.protocol) || (ISTENMEYEN.test(ad) && !ONCELIKLI.test(ad))) continue;
    const tur = /\.pdf$/i.test(dosya ?? yol) ? "pdf" : /\.docx$/i.test(dosya ?? yol) ? "docx" : "sayfa";
    if (tur === "sayfa") {
      // Yalnızca "ayrıntı için tıklayınız" diyen kısa ilanda ve aynı kurumun sitesinde
      if (metin.length > 700 || !u.hostname.endsWith(ev) || b.url === ilanUrl || !(/tıkla|tikla|detay|ayrıntı|devam/.test(yazi) || (/^https?:/.test(yazi) && /ilan|lisans|basvuru/i.test(yol)))) continue;
      if (/login|giris|oibs|ubys|basvuru\./i.test(b.url) || /\.\w{3,4}$/.test(yol) && !/\.(html?|aspx?|php)$/i.test(yol)) continue;
    }
    puanli.push({ tur, ad, url: b.url, metin: b.metin, puan: (tur === "sayfa" ? 0 : 1) + (ISTENEN.test(ad) ? 2 : 0) + (/takvim/i.test(ad) ? 1 : 0) });
  }
  return puanli.sort((a, b) => b.puan - a.puan).slice(0, 2);
}

/** Word (docx) belgesinin düz metni. */
async function docxMetni(baytlar) {
  const klasor = await mkdtemp(join(tmpdir(), "ilan-"));
  try {
    const yol = join(klasor, "belge.docx");
    await writeFile(yol, baytlar);
    const { stdout } = await promisify(execFile)("unzip", ["-p", yol, "word/document.xml"], { timeout: 15_000, maxBuffer: 20_000_000 });
    return stdout.replace(/<\/w:p>/g, "\n").replace(/<[^>]+>/g, "").replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">");
  } finally { await rm(klasor, { recursive: true, force: true }); }
}

/** Belgenin düz metni; taranmış (yalnız resim) belge ya da okunamayan dosya için boş metin. */
export async function belgeMetni(baytlar, tur) {
  if (tur === "docx") return (await docxMetni(baytlar)).slice(0, EN_UZUN);
  const { text } = await extractText(new Uint8Array(baytlar).slice(), { mergePages: false });
  return text.join("\n").replace(/[ \t]+/g, " ").slice(0, EN_UZUN);
}

async function belgeIndir(aday) {
  const yanit = await fetch(aday.url, { headers: { "user-agent": TARAYICI }, signal: AbortSignal.timeout(20_000) });
  if (!yanit.ok) throw new Error(`HTTP ${yanit.status}`);
  if (Number(yanit.headers.get("content-length")) > EN_BUYUK) throw new Error("belge çok büyük");
  const baytlar = await yanit.arrayBuffer();
  if (baytlar.byteLength > EN_BUYUK) throw new Error("belge çok büyük");
  return baytlar;
}

export async function belgeGetir(aday) {
  return belgeMetni(await belgeIndir(aday), aday.tur);
}

/** Taranmış (yalnız resim) PDF'in ilk sayfaları, resimden yazı okuma ile. Araç kurulu değilse boş metin. */
export async function taranmisMetin(baytlar, cozunurluk) {
  const klasor = await mkdtemp(join(tmpdir(), "tarama-")), calistir = promisify(execFile);
  try {
    await writeFile(join(klasor, "belge.pdf"), new Uint8Array(baytlar));
    await calistir("pdftoppm", ["-r", String(cozunurluk), "-l", String(TARANMIS_SAYFA), "-gray", "-png", join(klasor, "belge.pdf"), join(klasor, "s")], { timeout: 60_000 });
    const sayfalar = (await readdir(klasor)).filter((x) => x.endsWith(".png")).sort();
    const metinler = [];
    for (const x of sayfalar) metinler.push((await calistir("tesseract", [join(klasor, x), "stdout", "-l", "tur", "--psm", "4"], { timeout: 60_000, maxBuffer: 5_000_000, env: { ...process.env, OMP_THREAD_LIMIT: "1" } })).stdout);
    return metinler.join("\n").replace(/[ \t]+/g, " ").slice(0, EN_UZUN);
  } catch (e) {
    if (e.code === "ENOENT") return "";
    throw e;
  } finally { await rm(klasor, { recursive: true, force: true }); }
}

/** Resimden okumada rakam yanılabilir: tarih ancak iki ayrı çözünürlükte aynı çıkarsa kabul edilir. */
export function ikiOkumadaAyni(birinci, ikinci, yayin, yayinKesin = true) {
  const a = belgedenTarih(birinci, yayin, yayinKesin), b = a && belgedenTarih(ikinci, yayin, yayinKesin);
  if (!b || a.son_basvuru_tarihi !== b.son_basvuru_tarihi) return null;
  return { son_basvuru_tarihi: a.son_basvuru_tarihi, basvuru_baslangic_tarihi: a.basvuru_baslangic_tarihi === b.basvuru_baslangic_tarihi ? a.basvuru_baslangic_tarihi : null };
}

/** Belgeden okunan başvuru takvimi. Süresi geçmiş tarih de döner: ilanın kapandığı böyle anlaşılır. */
export function belgedenTarih(metin, yayin, yayinKesin = true) {
  const { son_basvuru_tarihi: son, basvuru_baslangic_tarihi: bas } = tarihleriSinifla(metin, yayin, yayinKesin);
  if (!son) return null;
  return { son_basvuru_tarihi: son, basvuru_baslangic_tarihi: bas && bas <= son ? bas : null };
}

/** Tarihi ilan metninde yazmayan ilan için ekleri ve devam sayfasını sırayla okur; bulamazsa null, bir ek o an açılmadıysa { okunamadi: true }. */
export async function devamdanTarih({ baslik, metin, baglantilar, url, yayin, yayinKesin = true }, sayfaMetni, not) {
  const adaylar = devamAdaylari(baglantilar, url, metin);
  let okunamadi = false;
  for (const aday of adaylar) {
    try {
      let icerik, tarih;
      if (aday.tur === "sayfa") {
        const sayfa = await sayfaMetni(aday.url, baslik);
        icerik = sayfa.metin;
        // Devam sayfası da yalnızca belgeye götürüyorsa o belge de okunur; daha ileri gidilmez
        if (sayfa.baglantilar?.length) adaylar.push(...devamAdaylari(sayfa.baglantilar, aday.url, sayfa.metin).filter((x) => x.tur !== "sayfa" && (sayfa.baslikBulundu || (ONCELIKLI.test(x.ad) && /20\d{2}|bahar|güz|guz/i.test(x.ad))) && !adaylar.some((y) => y.url === x.url)));
      } else {
        const baytlar = await belgeIndir(aday);
        icerik = await belgeMetni(baytlar, aday.tur);
        if (aday.tur === "pdf" && icerik.trim().length < 80) {
          icerik = await taranmisMetin(baytlar, 200);
          if (icerik && belgedenTarih(icerik, yayin, yayinKesin)) tarih = ikiOkumadaAyni(icerik, await taranmisMetin(baytlar, 300), yayin, yayinKesin);
          not?.(`taranmış belge (${icerik.length} harf, ${tarih ? "tarih bulundu" : "tarih yok"}): ${aday.url}`);
          if (!tarih) continue;
        }
      }
      tarih ??= icerik && belgedenTarih(icerik, yayin, yayinKesin);
      if (tarih) {
        // Tarihin geçtiği yerler denetim için günlüğe yazılır
        const cumle = tarihleriBul(icerik, yayin, yayinKesin).filter((t) => t.iso === tarih.son_basvuru_tarihi).slice(0, 4)
          .map((t) => icerik.slice(Math.max(0, t.konum - 130), t.konum + 90).replace(/\s+/g, " ").trim()).join(" // ");
        return { ...tarih, kaynak: aday.url, cumle };
      }
    } catch { okunamadi = true; }
  }
  return okunamadi ? { okunamadi: true } : null;
}
