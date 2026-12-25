// İlanın ekindeki belge ya da "tıklayınız" sayfası: son başvuru tarihi ilanda yazmıyorsa buradan okunur.
import { execFile } from "node:child_process";
import { mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { promisify } from "node:util";
import { extractText } from "unpdf";
import { TARAYICI } from "./banu.mjs";
import { tarihleriBul, tarihleriSinifla } from "./kural.mjs";

const EN_BUYUK = 8_000_000; // bayt
const EN_UZUN = 30_000; // harf: son başvuru tarihi ilanın ilk sayfalarındadır

const ISTENEN = /ilan|duyuru|başvur|basvur|takvim|şartname|sartname|afiş|afis|doküman|dokuman|döküman|detay|ayrıntı|ayrinti|tıkla|tikla|indir|metni|çağrı|cagri|call|announcement/i;
const ISTENMEYEN = /form(?!asyon)|dilekçe|dilekce|yönerge|yonerge|yönetmelik|yonetmelik|kılavuz|kilavuz|klavuz|kvkk|aydınlatma|aydinlatma|kimlik|ücret|ucret|iletişim|iletisim|rehber|politika|protokol|kontenjan|sonuç|sonuc|liste|denklik|puan|vpn|genel[-_ ]*(şart|sart)|ilkeleri/i;
const ONCELIKLI = /takvim|ilan(?=[ıi]?(?![a-zçğıöşü]))|başvuru (koşul|şart|kılavuz)|basvuru[-_ ]k[ıi]lavuz|basvuru[-_ ](kosul|sart)/i;

/** İlandaki bağlantılardan tarihi taşıyabilecek belgeler (PDF, Word) ve kısa ilanlarda devam sayfası; en umutlu önce. */
export function devamAdaylari(baglantilar, ilanUrl, metin) {
  const ev = new URL(ilanUrl).hostname.split(".").slice(-3).join(".");
  const puanli = [];
  for (const b of baglantilar) {
    let u;
    try { u = new URL(b.url); } catch { continue; }
    let yol = u.pathname;
    try { yol = decodeURIComponent(yol); } catch { /* bozuk kodlama */ }
    const ad = `${b.metin} ${yol.split("/").pop()}`;
    if (!/^https?:$/.test(u.protocol) || (ISTENMEYEN.test(ad) && !ONCELIKLI.test(ad))) continue;
    const tur = /\.pdf$/i.test(yol) ? "pdf" : /\.docx$/i.test(yol) ? "docx" : "sayfa";
    if (tur === "sayfa") {
      // Yalnızca "ayrıntı için tıklayınız" diyen kısa ilanda ve aynı kurumun sitesinde
      if (metin.length > 700 || !u.hostname.endsWith(ev) || b.url === ilanUrl || !/tıkla|detay|ayrıntı|devam/i.test(b.metin)) continue;
      if (/login|giris|oibs|ubys|basvuru\./i.test(b.url) || /\.\w{3,4}$/.test(yol) && !/\.(html?|aspx?|php)$/i.test(yol)) continue;
    }
    puanli.push({ tur, url: b.url, metin: b.metin, puan: (tur === "sayfa" ? 0 : 1) + (ISTENEN.test(ad) ? 2 : 0) + (/takvim/i.test(ad) ? 1 : 0) });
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
  const { text } = await extractText(new Uint8Array(baytlar), { mergePages: false });
  return text.join("\n").replace(/[ \t]+/g, " ").slice(0, EN_UZUN);
}

export async function belgeGetir(aday) {
  const yanit = await fetch(aday.url, { headers: { "user-agent": TARAYICI }, signal: AbortSignal.timeout(20_000) });
  if (!yanit.ok) throw new Error(`HTTP ${yanit.status}`);
  if (Number(yanit.headers.get("content-length")) > EN_BUYUK) throw new Error("belge çok büyük");
  const baytlar = await yanit.arrayBuffer();
  if (baytlar.byteLength > EN_BUYUK) throw new Error("belge çok büyük");
  return belgeMetni(baytlar, aday.tur);
}

/** Belgeden okunan başvuru takvimi. Süresi geçmiş tarih de döner: ilanın kapandığı böyle anlaşılır. */
export function belgedenTarih(metin, yayin, yayinKesin = true) {
  const { son_basvuru_tarihi: son, basvuru_baslangic_tarihi: bas } = tarihleriSinifla(metin, yayin, yayinKesin);
  if (!son) return null;
  return { son_basvuru_tarihi: son, basvuru_baslangic_tarihi: bas && bas <= son ? bas : null };
}

/** Tarihi ilan metninde yazmayan ilan için ekleri ve devam sayfasını sırayla okur; bulamazsa null. */
export async function devamdanTarih({ baslik, metin, baglantilar, url, yayin, yayinKesin = true }, sayfaMetni) {
  for (const aday of devamAdaylari(baglantilar, url, metin)) {
    try {
      const icerik = aday.tur === "sayfa" ? await sayfaMetni(aday.url, baslik) : await belgeGetir(aday);
      const tarih = icerik && belgedenTarih(icerik, yayin, yayinKesin);
      if (tarih) {
        // Tarihin geçtiği yerler denetim için günlüğe yazılır
        const cumle = tarihleriBul(icerik, yayin, yayinKesin).filter((t) => t.iso === tarih.son_basvuru_tarihi).slice(0, 4)
          .map((t) => icerik.slice(Math.max(0, t.konum - 130), t.konum + 90).replace(/\s+/g, " ").trim()).join(" // ");
        return { ...tarih, kaynak: aday.url, cumle };
      }
    } catch { /* okunamayan ek: ilan tarihsiz kalır */ }
  }
  return null;
}
