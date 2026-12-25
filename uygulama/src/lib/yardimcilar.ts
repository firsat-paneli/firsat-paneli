import type { Firsat, FirsatTuru } from "./tipler";

export const TUR_ETIKET: Record<FirsatTuru, string> = {
  erasmus: "Erasmus", staj: "Staj", hackathon: "Hackathon",
  burs: "Burs", yarisma: "Yarışma", etkinlik: "Etkinlik",
  sinav: "Sınav/ÖSYM", duyuru: "Duyuru",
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

// İstanbul saatine göre bugünün tarihi, "YYYY-MM-DD"
const gunBicimi = new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Istanbul" });
let bugunOnbellek = { dakika: -1, metin: "" };
export function bugunMetni(): string {
  const dakika = Math.floor(Date.now() / 60_000);
  if (bugunOnbellek.dakika !== dakika) bugunOnbellek = { dakika, metin: gunBicimi.format(new Date()) };
  return bugunOnbellek.metin;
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

/** İlan son 3 gün içinde mi eklendi? (eklenme_tarihi sütunu yoksa false) */
export function yeniMi(f: Firsat): boolean {
  if (!f.eklenme_tarihi) return false;
  return Date.now() - new Date(f.eklenme_tarihi).getTime() < 3 * 86_400_000;
}

/** Kartta kısa konum: Online, şehir ya da hiçbir şey (belirsizse gürültü yapmasın). */
export function kisaKonum(f: Firsat): string | null {
  if (f.online === true) return "Online";
  return f.sehir ?? null;
}

export function suresiGectiMi(f: Firsat): boolean {
  const k = kalanGun(f.son_basvuru_tarihi);
  return k !== null && k < 0;
}

export type { Durum } from "./uygunluk";

/** İlanların en son kontrol edildiği gün, okunur hâlde ("bugün", "dün", "18 Aralık 2026"). Hiç tarih yoksa null. */
export function sonGuncellemeYazisi(firsatlar: Pick<Firsat, "son_kontrol_tarihi">[]): string | null {
  let enSon: string | null = null;
  for (const f of firsatlar) if (f.son_kontrol_tarihi && (!enSon || f.son_kontrol_tarihi > enSon)) enSon = f.son_kontrol_tarihi;
  if (!enSon) return null;
  const k = kalanGun(enSon.slice(0, 10));
  if (k === 0) return "bugün";
  if (k === -1) return "dün";
  return tarihYaz(enSon.slice(0, 10));
}

/** İlanın alındığı sitenin adı: "ytu.edu.tr". */
export function kaynakSitesi(adres: string): string {
  try { return new URL(adres).hostname.replace(/^www\./, ""); } catch { return "belirsiz"; }
}
