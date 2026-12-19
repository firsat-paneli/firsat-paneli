import type { CefrSeviye, Firsat, FirsatTuru, Profil } from "./tipler";

export const TUR_ETIKET: Record<FirsatTuru, string> = {
  erasmus: "Erasmus", staj: "Staj", hackathon: "Hackathon",
  burs: "Burs", yarisma: "Yarışma", etkinlik: "Etkinlik",
  sinav: "Sınav", duyuru: "Duyuru",
  kadro: "Akademik kadro", yukseklisans: "Yüksek lisans",
};

export const TUR_RENK: Record<FirsatTuru, string> = {
  erasmus: "bg-blue-100 text-blue-800",
  staj: "bg-green-100 text-green-800",
  hackathon: "bg-purple-100 text-purple-800",
  burs: "bg-yellow-100 text-yellow-800",
  yarisma: "bg-pink-100 text-pink-800",
  etkinlik: "bg-teal-100 text-teal-800",
  sinav: "bg-red-100 text-red-800",
  duyuru: "bg-gray-100 text-gray-800",
  kadro: "bg-violet-100 text-violet-800",
  yukseklisans: "bg-indigo-100 text-indigo-800",
};

const SEVIYE_SIRASI: CefrSeviye[] = ["A1", "A2", "B1", "B2", "C1", "C2"];

// İstanbul saatine göre bugünün tarihi, "YYYY-MM-DD"
function bugunMetni(): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Istanbul" }).format(new Date());
}

function gunNo(yyyyAaGg: string): number {
  const [y, a, g] = yyyyAaGg.split("-").map(Number);
  return Math.round(Date.UTC(y, a - 1, g) / 86_400_000);
}

export function kalanGun(tarih: string | null): number | null {
  if (!tarih) return null;
  return gunNo(tarih) - gunNo(bugunMetni());
}

export function sonTarihYazisi(tarih: string | null): string {
  const k = kalanGun(tarih);
  if (k === null) return "Son tarih: Belirsiz";
  if (k < 0) return "Süresi geçti";
  if (k === 0) return "Bugün son gün";
  return `${k} gün kaldı`;
}

/** Başvuru başlangıcı boşsa ya da son tarih geçtiyse null döner (rozet gösterilmez). */
export function basvuruAcilisYazisi(f: Firsat): string | null {
  const k = kalanGun(f.basvuru_baslangic_tarihi);
  if (k === null || suresiGectiMi(f)) return null;
  if (k > 1) return `${k} gün sonra açılıyor`;
  if (k === 1) return "Yarın açılıyor";
  return "Başvurular açıldı";
}

export function aciliyetRengi(tarih: string | null): "normal" | "turuncu" | "kirmizi" {
  const k = kalanGun(tarih);
  if (k === null || k < 0) return "normal";
  if (k <= 1) return "kirmizi";
  if (k < 7) return "turuncu";
  return "normal";
}

export function tarihYaz(tarih: string | null): string {
  if (!tarih) return "Belirsiz";
  const [y, a, g] = tarih.split("-").map(Number);
  return new Intl.DateTimeFormat("tr-TR", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" })
    .format(new Date(Date.UTC(y, a - 1, g)));
}

export function konumYazisi(f: Firsat): string {
  if (f.online === true) return "Online";
  if (f.online === false) return f.sehir ?? "Yüz yüze, şehir belirsiz";
  return "Online/yüz yüze: Belirsiz";
}

export function suresiGectiMi(f: Firsat): boolean {
  const k = kalanGun(f.son_basvuru_tarihi);
  return k !== null && k < 0;
}

export type Durum = "uygun" | "uygun_degil" | "sart_yok" | "bilinmiyor";

export function uygunluk(f: Firsat, p: Profil | null) {
  const okul: Durum =
    f.universite === "tumu" ? "sart_yok"
    : !p?.universite ? "bilinmiyor"
    : p.universite === f.universite ? "uygun" : "uygun_degil";

  const bolum: Durum =
    f.uygun_bolumler.length === 0 ? "sart_yok"
    : !p?.bolum ? "bilinmiyor"
    : f.uygun_bolumler.includes(p.bolum) ? "uygun" : "uygun_degil";

  const sinif: Durum =
    f.uygun_siniflar.length === 0 ? "sart_yok"
    : p?.sinif == null ? "bilinmiyor"
    : f.uygun_siniflar.includes(p.sinif) ? "uygun" : "uygun_degil";

  let dil: Durum;
  if (!f.dil_sarti_dil) dil = "sart_yok";
  else if (!p?.dil || (f.dil_sarti_seviye && !p.dil_seviyesi)) dil = "bilinmiyor";
  else if (p.dil !== f.dil_sarti_dil) dil = "uygun_degil";
  else if (!f.dil_sarti_seviye) dil = "uygun";
  else dil = SEVIYE_SIRASI.indexOf(p.dil_seviyesi!) >= SEVIYE_SIRASI.indexOf(f.dil_sarti_seviye) ? "uygun" : "uygun_degil";

  return { okul, bolum, sinif, dil };
}

export function sanaUygunMu(f: Firsat, p: Profil | null): boolean {
  if (!p) return false;
  if (suresiGectiMi(f)) return false;
  const u = uygunluk(f, p);
  if (u.okul === "uygun_degil" || u.bolum === "uygun_degil" || u.sinif === "uygun_degil") return false;
  return ilgiyeUyar(f, p) && sehreUyar(f, p);
}

// Profilde ilgi alanı olarak seçilemeyen türler (genel duyurular, kadro, yüksek lisans) ilgi filtresine takılmaz
const ILGI_DISI: FirsatTuru[] = ["duyuru", "kadro", "yukseklisans"];

/** İlgi alanı seçildiyse yalnızca o türler; hiç seçilmediyse hepsi. */
export function ilgiyeUyar(f: Firsat, p: Profil): boolean {
  const ilgi = p.ilgi_alanlari ?? [];
  return ilgi.length === 0 || ILGI_DISI.includes(f.tur) || ilgi.includes(f.tur);
}

/** Yüz yüze ve başka şehirde yapılan etkinlikler uymaz; çevrim içi, şehri belirsiz ya da başvurusu uzaktan olanlar uyar. */
export function sehreUyar(f: Firsat, p: Profil): boolean {
  if (!p.sehir || p.sehir === "Diğer" || !f.sehir || f.online !== false) return true;
  if (f.tur !== "etkinlik" && f.tur !== "hackathon") return true;
  return f.sehir.toLocaleLowerCase("tr") === p.sehir.toLocaleLowerCase("tr");
}
