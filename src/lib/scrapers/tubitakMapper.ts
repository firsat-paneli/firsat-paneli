import type { TubitakItem } from "./tubitak";
import type { Firsat, FirsatTuru } from "../tipler";

export type FirsatInsert = Omit<Firsat, "id">;

const trLower = (s: string) => s.toLocaleLowerCase("tr-TR");
const formatDateTr = (ymd: string) => {
  const [y, m, d] = ymd.split("-");
  return `${d}.${m}.${y}`;
};

function classifyTur(item: TubitakItem): FirsatTuru {
  const text = trLower(`${item.title} ${item.slug} ${item.summary ?? ""}`);
  if (text.includes("staj") || text.includes("2247-c") || /\bstar\b/.test(text)) return "staj";
  if (text.includes("hackathon")) return "hackathon";
  if (/yarışma|yarisma|teknofest/.test(text)) return "yarisma";
  if (item.section === "program" || /burs|2205|2209|2248|biçaba|bicaba/.test(text)) return "burs";
  return "duyuru";
}

export function mapTubitakItemToFirsat(item: TubitakItem, checkedAt: string): FirsatInsert {
  const parts: string[] = [];
  if (item.publishedDate) parts.push(`Yayın Tarihi: ${formatDateTr(item.publishedDate)}`);
  if (item.summary) parts.push(item.summary);

  return {
    baslik: item.title,
    tur: classifyTur(item),
    kurum: "TÜBİTAK",
    aciklama: parts.length ? parts.join("\n\n") : null,
    detay_linki: item.sourceUrl,
    basvuru_linki: item.applicationUrl,
    son_basvuru_tarihi: item.applicationEnd,
    basvuru_baslangic_tarihi: item.applicationStart,
    etkinlik_tarihi: null,
    yer: null,
    sehir: "Türkiye Geneli",
    online: null,
    universite: "tumu",
    uygun_bolumler: [],
    uygun_siniflar: [],
    dil_sarti_dil: null,
    dil_sarti_seviye: null,
    kaynak_id: `tubitak:${item.slug}`,
    son_kontrol_tarihi: checkedAt,
  };
}

export function mapTubitakItemsToFirsatlar(items: TubitakItem[], checkedAt: string): FirsatInsert[] {
  const byKey = new Map<string, FirsatInsert>();
  for (const item of items) {
    const row = mapTubitakItemToFirsat(item, checkedAt);
    const key = row.kaynak_id ?? row.baslik;
    if (!byKey.has(key)) byKey.set(key, row);
  }
  return [...byKey.values()];
}
