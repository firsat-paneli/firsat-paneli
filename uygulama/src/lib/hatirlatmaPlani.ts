import type { YerelKayit } from "./depo";

export interface Hatirlatma { id: number; firsatId: string; baslik: string; zaman: Date; kalan: number; govde: string }

const BASVUR = "Başvurunu unutma. Detay için dokun.";

/** Android bildirim numarası 32 bit tam sayı olmalı: ilan + gün için hep aynı numara. */
export function numara(metin: string) {
  let h = 7;
  for (let i = 0; i < metin.length; i++) h = (Math.imul(h, 31) + metin.charCodeAt(i)) | 0;
  return Math.abs(h % 2_000_000_000);
}

/**
 * İstanbul saatiyle 10.00'da: son tarihten 7 ve 1 gün önce, başvurunun açıldığı gün, sınav ya da etkinlikten 1 gün önce.
 * Son tarih ve açılış başvurmuş olana hatırlatılmaz; sınav günü hatırlatılır. Geçmiş zamanlar atlanır; en yakın 60 tanesi (iPhone sınırı 64).
 */
export function hatirlatmaPlani(kayitlar: YerelKayit[], simdi: Date, sinir = 60): Hatirlatma[] {
  const plan: Hatirlatma[] = [];
  for (const k of kayitlar) {
    const { son_basvuru_tarihi: son, basvuru_baslangic_tarihi: acilis, etkinlik_tarihi: gun, tur, baslik } = k.firsat;
    const ekle = (tarih: string, kalan: number, anahtar: string, ne: string, govde: string) => {
      const zaman = new Date(Date.parse(`${tarih}T10:00:00+03:00`) - kalan * 86_400_000);
      if (Number.isNaN(+zaman) || zaman <= simdi) return;
      plan.push({ id: numara(`${k.firsat_id}:${anahtar}`), firsatId: k.firsat_id, zaman, kalan, baslik: `${ne}: ${baslik}`, govde });
    };
    if (k.durum === "kaydedildi") {
      if (son) ekle(son, 7, "7", "Son 7 gün", BASVUR);
      if (son) ekle(son, 1, "1", "Yarın son gün", BASVUR);
      if (acilis && acilis !== son) ekle(acilis, 0, "acilis", "Başvurular bugün açılıyor", "Detay için dokun.");
    }
    const sinavMi = tur === "sinav" || tur === "kadro" || tur === "yukseklisans";
    if (gun && !(gun === son && k.durum === "kaydedildi")) ekle(gun, 1, "gun", sinavMi ? "Yarın sınav var" : "Yarın", "Yer ve saat için ilan sayfasını kontrol et.");
  }
  return plan.sort((a, b) => +a.zaman - +b.zaman).slice(0, sinir);
}
