import type { BanuAnnouncementItem } from "./banu";
import type { Firsat, FirsatTuru } from "../tipler";

export type FirsatInsert = Omit<Firsat, "id">;

const trLower = (s: string) => s.toLocaleLowerCase("tr-TR");
const formatDateTr = (ymd: string) => {
  const [y, m, d] = ymd.split("-");
  return `${d}.${m}.${y}`;
};

function classifyTur(item: BanuAnnouncementItem): FirsatTuru {
  const text = trLower(`${item.title} ${item.summary ?? ""}`);
  if (text.includes("staj")) return "staj";
  if (text.includes("hackathon")) return "hackathon";
  if (text.includes("erasmus")) return "erasmus";
  if (text.includes("burs")) return "burs";
  if (/yarışma|yarisma|proje pazarı|proje pazari|teknofest/.test(text)) return "yarisma";
  if (/kariyer fuarı|fuar|panel|seminer|söyleşi|soylesi|konferans|atölye|atolye|etkinlik|etkinliği|eğitim|egitim|kongre/.test(text)) return "etkinlik";
  return "duyuru";
}

function detectOnline(item: BanuAnnouncementItem): boolean | null {
  const text = trLower(`${item.title} ${item.summary ?? ""}`);
  if (/çevrimiçi|çevrim içi|online|uzaktan/.test(text)) return true;
  if (/kampüs|yerleşke|salonu|yüz yüze|fuar/.test(text)) return false;
  return null;
}

export function mapBanuItemToFirsat(item: BanuAnnouncementItem, checkedAt: string): FirsatInsert {
  const parts: string[] = [];
  if (item.publishedDate) parts.push(`Yayın Tarihi: ${formatDateTr(item.publishedDate)}`);
  if (item.summary) parts.push(item.summary);

  return {
    baslik: item.title,
    tur: classifyTur(item),
    kurum: "Bandırma Onyedi Eylül Üniversitesi",
    aciklama: parts.length ? parts.join("\n\n") : null,
    detay_linki: item.sourceUrl,
    basvuru_linki: item.applicationUrl,
    son_basvuru_tarihi: item.applicationEnd,
    basvuru_baslangic_tarihi: item.applicationStart,
    etkinlik_tarihi: null,
    yer: null,
    sehir: "Bandırma",
    online: detectOnline(item),
    universite: "BANÜ",
    uygun_bolumler: [],
    uygun_siniflar: [],
    dil_sarti_dil: null,
    dil_sarti_seviye: null,
    kaynak_id: `banu:${item.sourceId}`,
    son_kontrol_tarihi: checkedAt,
  };
}

export function mapBanuItemsToFirsatlar(items: BanuAnnouncementItem[], checkedAt: string): FirsatInsert[] {
  const byKey = new Map<string, FirsatInsert>();
  for (const item of items) {
    const row = mapBanuItemToFirsat(item, checkedAt);
    const key = row.kaynak_id ?? row.baslik;
    if (!byKey.has(key)) byKey.set(key, row);
  }
  return [...byKey.values()];
}
