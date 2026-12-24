import type { YerelKayit } from "./depo";

export interface Hatirlatma { id: number; firsatId: string; baslik: string; zaman: Date; kalan: number }

/** Android bildirim numarası 32 bit tam sayı olmalı: ilan + gün için hep aynı numara. */
export function numara(metin: string) {
  let h = 7;
  for (let i = 0; i < metin.length; i++) h = (Math.imul(h, 31) + metin.charCodeAt(i)) | 0;
  return Math.abs(h % 2_000_000_000);
}

/** Son tarihten 7 ve 1 gün önce, İstanbul saatiyle 10.00. Geçmiş zamanlar atlanır; en yakın 60 tanesi (iPhone sınırı 64). */
export function hatirlatmaPlani(kayitlar: YerelKayit[], simdi: Date, sinir = 60): Hatirlatma[] {
  const plan: Hatirlatma[] = [];
  for (const k of kayitlar) {
    const t = k.firsat.son_basvuru_tarihi;
    if (!t || k.durum !== "kaydedildi") continue; // başvurduysa hatırlatmaya gerek yok
    for (const kalan of [7, 1]) {
      const zaman = new Date(Date.parse(`${t}T10:00:00+03:00`) - kalan * 86_400_000);
      if (Number.isNaN(+zaman) || zaman <= simdi) continue;
      plan.push({ id: numara(`${k.firsat_id}:${kalan}`), firsatId: k.firsat_id, zaman, kalan, baslik: `${kalan === 1 ? "Yarın son gün" : "Son 7 gün"}: ${k.firsat.baslik}` });
    }
  }
  return plan.sort((a, b) => +a.zaman - +b.zaman).slice(0, sinir);
}
