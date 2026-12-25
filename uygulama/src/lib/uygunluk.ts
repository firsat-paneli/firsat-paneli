import type { CefrSeviye, Firsat, OgrenimDurumu, Profil } from "./tipler";
import { SEVIYE_ETIKET } from "./seviye";
import { bugunMetni } from "./yardimcilar";
import { universiteSehri } from "./secenekler";
import universiteler from "./universiteler.json";

/**
 * Uygunluk kuralları.
 *
 * - Profil doldurulmadıysa (yalnızca ilan kaydederken oluşan boş satır) hiçbir ilan "uygun" sayılmaz.
 * - Bir şart bilinmiyorsa ilan "uygun" değil, "kontrol" olarak işaretlenir.
 * - Hazırlık sınıfı 0 tutulur; boş (null) sınıf "seçilmedi" demektir ve uygunsuz sayılmaz, sorulur.
 * - Otomatik okunan ilanda bulunamayan şart için "yok" denmez, "ilanda görünmüyor" denir.
 * - İlanda öğrenim seviyesi şartı yazmasa da türü ya da adı bir diploma gerektiriyorsa
 *   (yüksek lisans programı, akademik kadro, KPSS Lisans) bu şart örtük olarak uygulanır.
 */

export type Durum = "uygun" | "uygun_degil" | "sart_yok" | "bilinmiyor";
export type Ozet = "uygun" | "kontrol" | "uygun_degil";

export interface UygunlukSatiri { anahtar: string; durum: Durum; metin: string }

const CEFR: CefrSeviye[] = ["A1", "A2", "B1", "B2", "C1", "C2"];
const LISANSUSTU: OgrenimDurumu[] = ["mezun", "yukseklisans", "doktora"];

/** Profil formu her zaman üniversiteyi yazar; üniversitesi olmayan satır, kaydetme sırasında açılmış boş profildir. */
export function profilDoluMu(p: Profil | null | undefined): p is Profil {
  return !!p?.universite;
}

function suresiGecti(f: Firsat) {
  if (!f.son_basvuru_tarihi) return false;
  return f.son_basvuru_tarihi < bugunMetni();
}

/** Mezun ve üstünde sınıf kavramı yoktur. */
const sinifiVar = (p: Profil) => !(p.ogrenim_durumu && LISANSUSTU.includes(p.ogrenim_durumu));

function sinifAdi(n: number) {
  return n === 0 ? "hazırlık" : `${n}. sınıf`;
}

function siniflarYazisi(s: number[]) {
  return s.map((n) => `${n}.`).join(", ").replace(/, ([^,]*)$/, " ve $1") + " sınıflar";
}

type SeviyeKurali = { seviyeler: OgrenimDurumu[]; sonSinifLisans: boolean; ortuk: boolean } | null;

/** İlanın öğrenim seviyesi şartı: açıkça yazılan ya da türünden/adından kesin olarak anlaşılan. */
export function seviyeKurali(f: Firsat): SeviyeKurali {
  const ad = `${f.baslik} ${f.kurum ?? ""}`.toLocaleLowerCase("tr");
  const diplomaGerekir = f.tur === "yukseklisans" || /yüksek lisans|lisansüstü|tezli|tezsiz|master|mundus|1416|ylsy|kpss \(lisans/.test(ad);
  // Lisans öğrencisi bu programlara ancak son sınıfta başvurabilir
  if (f.seviyeler?.length) return { seviyeler: f.seviyeler, sonSinifLisans: diplomaGerekir && f.seviyeler.includes("lisans"), ortuk: false };
  if (/doktora/.test(ad) && !/yüksek lisans|lisansüstü|bütünleşik|lisansa dayalı/.test(ad)) return { seviyeler: ["yukseklisans", "doktora"], sonSinifLisans: false, ortuk: true };
  // Lisans öğrencisi destekleri ve lisans yatay geçişi mezunlara açık değildir
  if (/2205|2209/.test(ad)) return { seviyeler: /2205/.test(ad) ? ["lisans"] : ["onlisans", "lisans"], sonSinifLisans: false, ortuk: true };
  if (!diplomaGerekir && /yatay geçiş|yan ?dal|çift ?ana ?dal/.test(ad)) return { seviyeler: ["onlisans", "lisans"], sonSinifLisans: false, ortuk: true };
  if (f.tur === "kadro") return { seviyeler: LISANSUSTU, sonSinifLisans: false, ortuk: true };
  if (diplomaGerekir) return { seviyeler: ["lisans", ...LISANSUSTU], sonSinifLisans: true, ortuk: true };
  return null;
}

function seviyeSatiri(f: Firsat, p: Profil): UygunlukSatiri | null {
  const k = seviyeKurali(f);
  if (!k) return null;
  const istenen = k.sonSinifLisans ? "lisans diploması (son sınıflar da başvurabilir)" : k.seviyeler.map((s) => SEVIYE_ETIKET[s]).join(", ");
  const metinBas = k.ortuk ? "Gereken: " : "Seviye şartı: ";
  if (!p.ogrenim_durumu) return { anahtar: "seviye", durum: "bilinmiyor", metin: `${metinBas}${istenen}; profilinde öğrenim durumu yok` };
  let uygun = k.seviyeler.includes(p.ogrenim_durumu);
  if (uygun && k.sonSinifLisans && p.ogrenim_durumu === "lisans" && p.sinif == null) return { anahtar: "seviye", durum: "bilinmiyor", metin: `${metinBas}${istenen}; profilinde sınıf yok` };
  if (uygun && k.sonSinifLisans && p.ogrenim_durumu === "lisans") uygun = (p.sinif ?? 0) >= 4;
  return uygun
    ? { anahtar: "seviye", durum: "uygun", metin: `Öğrenim durumun uygun (${SEVIYE_ETIKET[p.ogrenim_durumu]})` }
    : { anahtar: "seviye", durum: "uygun_degil", metin: `${metinBas}${istenen}` };
}

const SEHIR_MERKEZI: Record<string, string> = { Bandırma: "Balıkesir" };
const sehirAdi = (s: string | null | undefined) => (!s || s === "Diğer" ? null : SEHIR_MERKEZI[s] ?? s);

/** Kısa ve yüz yüze: başka şehirden gidilmesi beklenmez. Kongre ve yarışma gibi yolculuğa değenler sayılmaz. */
const YEREL = /kurs(?!iyer)|seminer|panel|söyleşi|atölye|tanıtım günleri|buluşma|bilgilendirme toplantı|üniversitesi['’]nde(?!\p{L})/u;

/** Yerel etkinliğin şehri; çevrim içiyse, yerel değilse ya da bilinmiyorsa null. */
function yerelSehir(f: Firsat, ad: string): string | null {
  if (f.online === true || !YEREL.test(ad) || f.tur === "yarisma" || f.tur === "hackathon") return null;
  // Başka üniversitenin kursunu duyuran okulun şehri değil, kursu açan okulun şehri geçerlidir
  const acan = universiteler.find((u) => ad.includes(u.ad.toLocaleLowerCase("tr")));
  return sehirAdi(acan?.sehir ?? f.sehir ?? universiteSehri(f.kurum));
}

/** Başlıktan kesin anlaşılan, öğrencilerin çoğunu dışarıda bırakan koşullar. */
function kapsamSatiri(f: Firsat, p: Profil): UygunlukSatiri | null {
  const ad = f.baslik.toLocaleLowerCase("tr");
  const degil = (metin: string): UygunlukSatiri => ({ anahtar: "kapsam", durum: "uygun_degil", metin });
  if (/yabancı uyruklu|uluslararası öğrenci|tömer|türkçe (a1|a2|b1|b2|c1|hazırlık)/.test(ad) && !/t\.?c\.? uyruklu/.test(ad)) return degil("Yabancı uyruklu öğrenciler için");
  if (/af kanunu|af kapsamında|7592 sayılı/.test(ad)) return degil("Af kanunundan yararlananlar için");
  const yer = yerelSehir(f, ad), sen = sehirAdi(p.sehir) ?? sehirAdi(universiteSehri(p.universite));
  if (yer && sen && yer !== sen) return degil(`Yüz yüze, ${yer} şehrinde (senin şehrin: ${sen})`);
  return null;
}

/** Şart şart uygunluk listesi. Profil dolu değilse boş liste döner. */
export function uygunlukSatirlari(f: Firsat, p: Profil | null): UygunlukSatiri[] {
  if (!profilDoluMu(p)) return [];
  const satirlar: UygunlukSatiri[] = [];
  const sartYok = (ad: string) => (f.otomatik ? `İlanda ${ad} şartı görünmüyor` : `${ad[0].toLocaleUpperCase("tr")}${ad.slice(1)} şartı yok`);

  if (f.universite === "tumu") satirlar.push({ anahtar: "okul", durum: "sart_yok", metin: sartYok("okul") });
  else if (p.universite === f.universite) satirlar.push({ anahtar: "okul", durum: "uygun", metin: "Okulun uygun" });
  else satirlar.push({ anahtar: "okul", durum: "uygun_degil", metin: `Sadece ${f.universite} öğrencileri` });

  const kapsam = kapsamSatiri(f, p);
  if (kapsam) satirlar.push(kapsam);

  const sv = seviyeSatiri(f, p);
  if (sv) satirlar.push(sv);

  if (!f.uygun_bolumler.length) satirlar.push({ anahtar: "bolum", durum: "sart_yok", metin: sartYok("bölüm") });
  else if (!p.bolum) satirlar.push({ anahtar: "bolum", durum: "bilinmiyor", metin: `Bölüm şartı (${f.uygun_bolumler.join(", ")}); profilinde bölüm yok` });
  else if (f.uygun_bolumler.includes(p.bolum)) satirlar.push({ anahtar: "bolum", durum: "uygun", metin: "Bölümün uygun" });
  else satirlar.push({ anahtar: "bolum", durum: "uygun_degil", metin: `Bölümün uygun değil (${f.uygun_bolumler.join(", ")})` });

  if (!f.uygun_siniflar.length) satirlar.push({ anahtar: "sinif", durum: "sart_yok", metin: sartYok("sınıf") });
  else {
    const n = p.sinif;
    if (!sinifiVar(p)) satirlar.push({ anahtar: "sinif", durum: "uygun_degil", metin: `Yalnızca ${siniflarYazisi(f.uygun_siniflar)} (öğrenciler için)` });
    else if (n == null) satirlar.push({ anahtar: "sinif", durum: "bilinmiyor", metin: `Yalnızca ${siniflarYazisi(f.uygun_siniflar)}; profilinde sınıf yok` });
    else if (f.uygun_siniflar.includes(n)) satirlar.push({ anahtar: "sinif", durum: "uygun", metin: "Sınıfın uygun" });
    else satirlar.push({ anahtar: "sinif", durum: "uygun_degil", metin: `Sınıfın uygun değil (${siniflarYazisi(f.uygun_siniflar)}; sen: ${sinifAdi(n)})` });
  }

  if (f.min_gano != null) {
    const ort = (n: number) => n.toLocaleString("tr-TR", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
    if (p.gano == null) satirlar.push({ anahtar: "gano", durum: "bilinmiyor", metin: `En az ${ort(f.min_gano)} not ortalaması isteniyor; profilinde ortalama yok` });
    else if (p.gano >= f.min_gano) satirlar.push({ anahtar: "gano", durum: "uygun", metin: `Not ortalaman yeterli (en az ${ort(f.min_gano)})` });
    else satirlar.push({ anahtar: "gano", durum: "uygun_degil", metin: `En az ${ort(f.min_gano)} not ortalaması isteniyor (sen: ${ort(p.gano)})` });
  }

  if (!f.dil_sarti_dil) satirlar.push({ anahtar: "dil", durum: "sart_yok", metin: sartYok("dil") });
  else {
    const sart = f.dil_sarti_seviye ? `${f.dil_sarti_seviye} ${f.dil_sarti_dil}` : `${f.dil_sarti_dil}, seviye belirsiz`;
    if (!p.dil || (f.dil_sarti_seviye && !p.dil_seviyesi)) satirlar.push({ anahtar: "dil", durum: "bilinmiyor", metin: `Dil şartı ${sart}; profilinde dil bilgisi yok` });
    else if (p.dil !== f.dil_sarti_dil) satirlar.push({ anahtar: "dil", durum: "uygun_degil", metin: `Dil şartı ${sart} (senin dilin: ${p.dil})` });
    else if (!f.dil_sarti_seviye) satirlar.push({ anahtar: "dil", durum: "uygun", metin: `${f.dil_sarti_dil} biliyorsun (istenen seviye ilanda yazmıyor)` });
    else if (CEFR.indexOf(p.dil_seviyesi!) >= CEFR.indexOf(f.dil_sarti_seviye)) satirlar.push({ anahtar: "dil", durum: "uygun", metin: `Dil şartı ${sart} karşılanıyor` });
    else satirlar.push({ anahtar: "dil", durum: "uygun_degil", metin: `Dil şartı ${sart} (senin seviyen: ${p.dil_seviyesi})` });
  }
  return satirlar;
}

/** Tek kelimelik özet. Profil dolu değilse null. */
export function uygunlukOzeti(f: Firsat, p: Profil | null): Ozet | null {
  if (!profilDoluMu(p)) return null;
  if (suresiGecti(f)) return "uygun_degil";
  const s = uygunlukSatirlari(f, p);
  if (s.some((x) => x.durum === "uygun_degil")) return "uygun_degil";
  if (s.some((x) => x.durum === "bilinmiyor")) return "kontrol";
  return "uygun";
}

/**
 * "Sana uygun" sekmesine girer mi? Kesin uygun olanlar ve kontrol edilmesi gerekenler girer.
 * Yapay zekâ ilanı öğrenciye yönelik saymadıysa (ihale, personel alımı, haber...) kişisel listeye girmez; Tümü'nde kalır.
 */
export function sanaUygunMu(f: Firsat, p: Profil | null): boolean {
  if (f.yz_ilgili === false) return false;
  // Sınıfını seçmemiş lisans öğrencisinin listesi yüksek lisans ilanlarıyla dolmasın; ilgi alanlarında seçtiyse görür
  if (p?.ogrenim_durumu === "lisans" && p.sinif == null && seviyeKurali(f)?.sonSinifLisans && !p.ilgi_alanlari.includes("yukseklisans")) return false;
  const o = uygunlukOzeti(f, p);
  return o === "uygun" || o === "kontrol";
}

// Profilde hackathon ve yarışma ayrı seçilir ama ikisinden biri seçiliyse ikisi birlikte "yarışmalar" sayılır.
const YARISMA_GRUBU = ["hackathon", "yarisma"];

/** İlan türü profilin ilgi alanlarına uyuyor mu? İlgi alanı seçilmemişse her tür uyar. */
export function ilgiAlaninaUyarMi(f: Firsat, p: Profil | null): boolean {
  const ilgi = p?.ilgi_alanlari ?? [];
  if (!ilgi.length) return true;
  if (ilgi.includes(f.tur)) return true;
  return YARISMA_GRUBU.includes(f.tur) && ilgi.some((t) => YARISMA_GRUBU.includes(t));
}
