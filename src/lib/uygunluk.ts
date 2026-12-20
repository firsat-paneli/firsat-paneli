import type { CefrSeviye, Firsat, OgrenimDurumu, Profil } from "./tipler";
import { SEVIYE_ETIKET } from "./seviye";

/**
 * Uygunluk kuralları.
 *
 * - Profil doldurulmadıysa (yalnızca ilan kaydederken oluşan boş satır) hiçbir ilan "uygun" sayılmaz.
 * - Bir şart bilinmiyorsa ilan "uygun" değil, "kontrol" olarak işaretlenir.
 * - Hazırlık öğrencisinin sınıfı veritabanında boş (null) tutulur; profil doluysa bu "hazırlık" demektir.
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

// Biçimlendirici bir kez kurulur: her ilan için yeniden kurmak uygunluk hesabının en pahalı adımıydı
const ISTANBUL_GUN = new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Istanbul" });

function suresiGecti(f: Firsat) {
  if (!f.son_basvuru_tarihi) return false;
  const bugun = ISTANBUL_GUN.format(new Date());
  return f.son_basvuru_tarihi < bugun;
}

/** Profilin sınıfı: hazırlık 0, mezun ve üstü için null (sınıf kavramı yok). */
function sinifNo(p: Profil): number | null {
  if (p.ogrenim_durumu && LISANSUSTU.includes(p.ogrenim_durumu)) return null;
  return p.sinif ?? 0;
}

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
  const diplomaGerekir = f.tur === "yukseklisans" || /yüksek lisans|master|mundus|kpss \(lisans/.test(ad);
  // Lisans öğrencisi bu programlara ancak son sınıfta başvurabilir
  if (f.seviyeler?.length) return { seviyeler: f.seviyeler, sonSinifLisans: diplomaGerekir && f.seviyeler.includes("lisans"), ortuk: false };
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
  if (uygun && k.sonSinifLisans && p.ogrenim_durumu === "lisans") uygun = (p.sinif ?? 0) >= 4;
  return uygun
    ? { anahtar: "seviye", durum: "uygun", metin: `Öğrenim durumun uygun (${SEVIYE_ETIKET[p.ogrenim_durumu]})` }
    : { anahtar: "seviye", durum: "uygun_degil", metin: `${metinBas}${istenen}` };
}

/** Şart şart uygunluk listesi. Profil dolu değilse boş liste döner. */
export function uygunlukSatirlari(f: Firsat, p: Profil | null): UygunlukSatiri[] {
  if (!profilDoluMu(p)) return [];
  const satirlar: UygunlukSatiri[] = [];

  if (f.universite === "tumu") satirlar.push({ anahtar: "okul", durum: "sart_yok", metin: "Okul şartı yok" });
  else if (p.universite === f.universite) satirlar.push({ anahtar: "okul", durum: "uygun", metin: "Okulun uygun" });
  else satirlar.push({ anahtar: "okul", durum: "uygun_degil", metin: `Sadece ${f.universite} öğrencileri` });

  const sv = seviyeSatiri(f, p);
  if (sv) satirlar.push(sv);

  if (!f.uygun_bolumler.length) satirlar.push({ anahtar: "bolum", durum: "sart_yok", metin: "Bölüm şartı yok" });
  else if (!p.bolum) satirlar.push({ anahtar: "bolum", durum: "bilinmiyor", metin: `Bölüm şartı (${f.uygun_bolumler.join(", ")}); profilinde bölüm yok` });
  else if (f.uygun_bolumler.includes(p.bolum)) satirlar.push({ anahtar: "bolum", durum: "uygun", metin: "Bölümün uygun" });
  else satirlar.push({ anahtar: "bolum", durum: "uygun_degil", metin: `Bölümün uygun değil (${f.uygun_bolumler.join(", ")})` });

  if (!f.uygun_siniflar.length) satirlar.push({ anahtar: "sinif", durum: "sart_yok", metin: "Sınıf şartı yok" });
  else {
    const n = sinifNo(p);
    if (n === null) satirlar.push({ anahtar: "sinif", durum: "uygun_degil", metin: `Yalnızca ${siniflarYazisi(f.uygun_siniflar)} (öğrenciler için)` });
    else if (f.uygun_siniflar.includes(n)) satirlar.push({ anahtar: "sinif", durum: "uygun", metin: "Sınıfın uygun" });
    else satirlar.push({ anahtar: "sinif", durum: "uygun_degil", metin: `Sınıfın uygun değil (${siniflarYazisi(f.uygun_siniflar)}; sen: ${sinifAdi(n)})` });
  }

  if (f.min_gano != null) {
    const ort = (n: number) => n.toLocaleString("tr-TR", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
    if (p.gano == null) satirlar.push({ anahtar: "gano", durum: "bilinmiyor", metin: `En az ${ort(f.min_gano)} not ortalaması isteniyor; profilinde ortalama yok` });
    else if (p.gano >= f.min_gano) satirlar.push({ anahtar: "gano", durum: "uygun", metin: `Not ortalaman yeterli (en az ${ort(f.min_gano)})` });
    else satirlar.push({ anahtar: "gano", durum: "uygun_degil", metin: `En az ${ort(f.min_gano)} not ortalaması isteniyor (sen: ${ort(p.gano)})` });
  }

  if (!f.dil_sarti_dil) satirlar.push({ anahtar: "dil", durum: "sart_yok", metin: "Dil şartı yok" });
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
  return ozettenSanaUygunMu(f, f.yz_ilgili === false ? null : uygunlukOzeti(f, p));
}

/** sanaUygunMu'nun önceden hesaplanmış özetle çalışan hâli (uzun listelerde özet bir kez hesaplanır). */
export function ozettenSanaUygunMu(f: Pick<Firsat, "yz_ilgili">, o: Ozet | null): boolean {
  if (f.yz_ilgili === false) return false;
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
