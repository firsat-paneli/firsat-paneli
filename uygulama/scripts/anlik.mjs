// İlanları veritabanından bir kez okur ve herkese giden tek dosyayı üretir: public/veri/ilanlar.json
//   node scripts/anlik.mjs                    -> Supabase'den (SUPABASE_URL + SUPABASE_ANAHTAR, yalnızca okuma)
//   node scripts/anlik.mjs --dosya x.json     -> yerel bir dizi dosyasından (deneme için)
//   node scripts/anlik.mjs --dosya x.json --kaydir 2026-12-27   -> o gün hazırlanan örneği bugüne taşır (tarihler aynı gün sayısı kadar ilerler)
//   SITE_ADRESI=https://…                     -> canlı listeyle karşılaştırır; ilan sayısı birden çok düşerse yayını durdurur (ZORLA=1 geçer)
//   OZEL_STAJ_GIZLE=1                         -> şirketlerin staj/iş ilanlarını yayına alma (İŞKUR izni netleşene kadar)
import { createHash } from "node:crypto";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { ayniIlanMi, konuAnahtari, puan } from "../../scripts/topla/tekrar.mjs";
import { kaliteDuzelt } from "./kalite.mjs";

/** Yayına çıkan alanlar. Listede olmayan hiçbir sütun (ör. yz_ham) dosyaya girmez. */
export const ALANLAR = ["id", "baslik", "tur", "kurum", "aciklama", "detay_linki", "basvuru_linki", "son_basvuru_tarihi",
  "basvuru_baslangic_tarihi", "etkinlik_tarihi", "yer", "sehir", "online", "universite", "uygun_bolumler", "uygun_siniflar",
  "dil_sarti_dil", "dil_sarti_seviye", "kaynak_id", "son_kontrol_tarihi", "seviyeler", "kurum_tipi", "sinav_sarti", "min_gano",
  "eklenme_tarihi", "yz_ozet", "yz_guven", "yz_islendi"];
const TARIHSIZ_GORULMEDI = 14; // gün: tarihi bilinmeyen ilan bu kadar süre kaynağında görülmediyse yayından kalkar
const EN_AZ_ORAN = 0.6; // yeni liste canlı listenin bu oranından kısaysa tarama bozulmuş demektir
const GIZLI = ["yz_ilgili", "otomatik", "kaynak_url"]; // karar için okunur; yalnızca otomatik işareti yayına geçer
const TARIH = ["son_basvuru_tarihi", "basvuru_baslangic_tarihi", "etkinlik_tarihi", "son_kontrol_tarihi"];

const gunOnce = (bugun, n) => new Date(Date.parse(bugun) - n * 86_400_000).toISOString().slice(0, 10);
const guvenliAdres = (u) => typeof u === "string" && /^https?:\/\//i.test(u);

/** İşvereni belli olmayan staj da şirket stajı sayılır: gizleme açıkken yalnızca kamu olduğu bilinenler kalır. */
const kamuStajiMi = (s) => (s.kurum_tipi ? ["kamu", "devlet_universitesi"].includes(s.kurum_tipi)
  : /ulusal staj|bakanlığı|başkanlığı|belediye|tübitak|merkez bankası|genel müdürlüğü|erasmus|hareketlili|doktora staj/.test(`${s.baslik} ${s.kurum ?? ""}`.toLocaleLowerCase("tr")));

/** Türü "staj" olmasa da şirketin eleman ya da stajyer araması mı? ("Yeni Mezun İstihdamı", "MT Programı") */
const sirketIsi = (s) => /istihdam|iş programı|iş ilanı|pozisyonu|stajyer|(?<!\p{L})(?:intern(?:ship)?|mt) (?:program|poz)|işe alım/iu.test(s.baslik.toLocaleLowerCase("tr")) && !/iş ?kur/.test(s.baslik.toLocaleLowerCase("tr"));

/** Yeni liste canlı listeye göre şüpheli derecede kısaysa nedeni, değilse null. */
export function supheliDusus(yeni, canli) {
  return canli >= 50 && yeni < canli * EN_AZ_ORAN ? `Canlı sitede ${canli} ilan var, yeni listede ${yeni}` : null;
}

async function canliSayisi(site) {
  try {
    const y = await fetch(`${site.replace(/\/$/, "")}/veri/ilanlar.json`, { signal: AbortSignal.timeout(20_000) });
    return y.ok ? ((await y.json()).ilanlar?.length ?? 0) : 0;
  } catch { return 0; } // ilk yayın ya da site kapalı: karşılaştırma yapılamaz
}

/** Saf dönüşüm: ham satırlar -> yayınlanacak ilanlar. */
export function yayinaHazirla(satirlar, { bugun, ozelStajGizle = false }) {
  const sinir = gunOnce(bugun, 14); // süresi yeni geçenler arşiv filtresi için 14 gün kalır
  const uygun = satirlar.map((s) => (s.id && s.baslik ? kaliteDuzelt(s, bugun) : null)).filter((s) => {
    if (!s || !guvenliAdres(s.detay_linki)) return false;
    if (s.yz_ilgili === false) return false;
    if (s.son_basvuru_tarihi && s.son_basvuru_tarihi < sinir) return false;
    if (!s.son_basvuru_tarihi && s.etkinlik_tarihi && s.etkinlik_tarihi < sinir) return false;
    if (s.otomatik === true && !s.son_basvuru_tarihi && !(s.etkinlik_tarihi >= bugun) && s.son_kontrol_tarihi && s.son_kontrol_tarihi.slice(0, 10) < gunOnce(bugun, TARIHSIZ_GORULMEDI)) return false;
    if (ozelStajGizle && (s.tur === "staj" || sirketIsi(s)) && !kamuStajiMi(s)) return false;
    return true;
  });
  // Farklı kaynaklardan gelen aynı ilanın en bilgili olanı kalır. Süresi geçen kopya, açık ilanı elemesin.
  const bitti = (s) => !!s.son_basvuru_tarihi && s.son_basvuru_tarihi < bugun;
  const sirali = uygun.map((s) => ({ ...s })).sort((a, b) => Number(bitti(a)) - Number(bitti(b)) || puan(b) - puan(a) || String(a.id).localeCompare(String(b.id)));
  const kalan = [];
  for (const s of sirali) s._anahtar = konuAnahtari(s.baslik); // karşılaştırmada her seferinde hesaplanmasın
  for (const s of sirali) if (!kalan.some((k) => ayniIlanMi(k, s) || ayniAdres(k, s))) kalan.push(s);
  return kalan.map(sadelestir).sort((a, b) => String(a.id).localeCompare(String(b.id)));
}

const adres = (u) => { try { const x = new URL(u); return x.hostname.replace(/^www\./, "") + x.pathname.replace(/\/$/, "") + x.search; } catch { return null; } };
const sonParca = (u) => adres(u)?.split("/").pop() ?? "";
/** Aynı başlıklı ilan: www'lu ve www'suz sayfa ya da aynı okulun iki sitesindeki aynı adlı sayfa */
function ayniAdres(a, b) {
  if (a.baslik.trim() !== b.baslik.trim()) return false;
  return adres(a.detay_linki) === adres(b.detay_linki) || (a.kurum === b.kurum && sonParca(a.detay_linki).length > 25 && sonParca(a.detay_linki) === sonParca(b.detay_linki));
}

function sadelestir(s) {
  const c = {};
  for (const a of ALANLAR) {
    let v = s[a];
    if (v == null || v === "" || (Array.isArray(v) && !v.length)) continue; // boş alan taşınmaz, uygulama tamamlar
    if (TARIH.includes(a)) v = String(v).slice(0, 10);
    if (a === "yz_islendi") v = String(v).slice(0, 10);
    if (a === "basvuru_linki" && !guvenliAdres(v)) continue;
    c[a] = v;
  }
  if (s.otomatik === true) c.otomatik = true; // uygulama "şart yok" yerine "ilanda görünmüyor" der
  return c;
}

export async function supabasedenOku(url, anahtar) {
  const sonuc = [];
  for (let bas = 0; ; bas += 1000) {
    const y = await fetch(`${url}/rest/v1/firsatlar?select=${[...ALANLAR, ...GIZLI].join(",")}&order=id&limit=1000&offset=${bas}`,
      { headers: { apikey: anahtar, ...(anahtar.startsWith("ey") ? { Authorization: `Bearer ${anahtar}` } : {}) } });
    if (!y.ok) throw new Error(`İlanlar okunamadı: HTTP ${y.status} ${(await y.text()).slice(0, 200)}`);
    const parca = await y.json();
    sonuc.push(...parca);
    if (parca.length < 1000) return sonuc;
  }
}

const kimlik = (metin) => createHash("sha256").update(String(metin)).digest("hex").replace(/^(.{8})(.{4})(.{4})(.{4})(.{12}).*$/, "$1-$2-$3-$4-$5");

/** Örnek ilanların tarihlerini, hazırlandıkları günden bugüne geçen süre kadar ileri alır. */
export function kaydir(satirlar, hazirlandi, bugun) {
  const fark = Date.parse(bugun) - Date.parse(hazirlandi);
  const ileri = (t) => new Date(Date.parse(t) + fark).toISOString().slice(0, 10);
  return satirlar.map((s) => ({ ...s, ...Object.fromEntries(TARIH.filter((a) => s[a]).map((a) => [a, ileri(s[a].slice(0, 10))])) }));
}

async function main() {
  const i = process.argv.indexOf("--dosya");
  const url = process.env.SUPABASE_URL?.trim().replace(/\/$/, ""), anahtar = process.env.SUPABASE_ANAHTAR?.replace(/\s+/g, "");
  let ham;
  // Toplayıcının kuru çıktısında veritabanı numarası yoktur; adresten hep aynı numara üretilir
  if (i > 0) ham = JSON.parse(await readFile(process.argv[i + 1], "utf8")).map((s) => ({ ...s, id: s.id ?? kimlik(String(s.detay_linki).replace(/^https?:\/\/(www\.)?/i, "")) }));
  else if (url && anahtar) ham = await supabasedenOku(url, anahtar);
  else throw new Error("SUPABASE_URL ve SUPABASE_ANAHTAR gerekli (ya da --dosya)");
  const bugun = new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Istanbul" }).format(new Date());
  const k = process.argv.indexOf("--kaydir");
  if (k > 0) ham = kaydir(ham, process.argv[k + 1], bugun);
  const ilanlar = yayinaHazirla(ham, { bugun, ozelStajGizle: process.env.OZEL_STAJ_GIZLE === "1" });
  // Boş ya da yarım okuma canlı listeyi silmesin
  if (!ilanlar.length || ilanlar.length < Number(process.env.EN_AZ_ILAN ?? 1)) throw new Error(`Yalnızca ${ilanlar.length} ilan kaldı; yayın durduruldu`);
  const dusus = process.env.SITE_ADRESI && process.env.ZORLA !== "1" ? supheliDusus(ilanlar.length, await canliSayisi(process.env.SITE_ADRESI)) : null;
  if (dusus) throw new Error(`${dusus}; yayın durduruldu, canlı liste duruyor. Düşüş gerçekse iş akışını "zorla" ile çalıştır.`);
  await mkdir("public/veri", { recursive: true });
  const metin = JSON.stringify({ surum: 1, uretim: new Date().toISOString(), ilanlar });
  await writeFile("public/veri/ilanlar.json", metin);
  console.log(`${ham.length} satır okundu, ${ilanlar.length} ilan yayına hazır, ${(metin.length / 1024).toFixed(0)} KB`);
}

if (import.meta.url === `file://${process.argv[1]}`) main().catch((e) => { console.error(e.message); process.exit(1); });
