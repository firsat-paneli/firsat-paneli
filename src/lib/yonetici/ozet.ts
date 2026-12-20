import type { Firsat } from "@/lib/tipler";

export type YoneticiIlani = Pick<Firsat,
  "id" | "baslik" | "tur" | "kurum" | "aciklama" | "detay_linki" | "basvuru_linki" | "basvuru_baslangic_tarihi" |
  "son_basvuru_tarihi" | "etkinlik_tarihi" | "sehir" | "online" | "universite" | "kaynak_id" | "son_kontrol_tarihi"
> & { otomatik: boolean | null };

export type KaynakSatiri = { kaynak: string; adet: number; son: string | null };

/** Kaynak başına ilan sayısı ve en son kontrol tarihi; elle eklenenler "elle" altında toplanır. */
export function kaynakOzeti(ilanlar: YoneticiIlani[]): KaynakSatiri[] {
  const m = new Map<string, KaynakSatiri>();
  for (const i of ilanlar) {
    const kaynak = i.otomatik === false && !i.kaynak_id ? "elle" : (i.kaynak_id ?? "bilinmiyor");
    const s = m.get(kaynak) ?? { kaynak, adet: 0, son: null };
    s.adet++;
    if (i.son_kontrol_tarihi && (!s.son || i.son_kontrol_tarihi > s.son)) s.son = i.son_kontrol_tarihi;
    m.set(kaynak, s);
  }
  return [...m.values()].sort((a, b) => b.adet - a.adet || a.kaynak.localeCompare(b.kaynak, "tr"));
}
