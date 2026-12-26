import { ilgiAlaninaUyarMi, profilDoluMu, sanaUygunMu } from "./uygunluk";
import { numara, type Hatirlatma } from "./hatirlatmaPlani";
import type { Firsat, Profil } from "./tipler";

const GUN = 86_400_000;
const metin = (d: Date) => new Date(+d + 3 * 3_600_000).toISOString().slice(0, 10); // İstanbul günü

/**
 * Önümüzdeki iki pazartesi, İstanbul saatiyle 10.00'da: o hafta son başvurusu dolacak ve öğrenciye uyan ilan sayısı.
 * Sayı, uygulama en son açıldığında bilinen ilanlardan hesaplanır. Uyan ilan yoksa o hafta bildirim gitmez.
 */
export function haftalikPlan(ilanlar: Firsat[], profil: Profil | null, gizli: string[], simdi: Date): Hatirlatma[] {
  const saklanan = new Set(gizli), dolu = profilDoluMu(profil);
  const uyan = ilanlar.filter((f) => f.son_basvuru_tarihi && !saklanan.has(f.id) && (!dolu || (sanaUygunMu(f, profil) && ilgiAlaninaUyarMi(f, profil))));
  const bugun = new Date(`${metin(simdi)}T10:00:00+03:00`);
  let pazartesi = new Date(+bugun + ((8 - new Date(+bugun + 3 * 3_600_000).getUTCDay()) % 7) * GUN);
  if (pazartesi <= simdi) pazartesi = new Date(+pazartesi + 7 * GUN);
  return [0, 1].flatMap((h) => {
    const zaman = new Date(+pazartesi + h * 7 * GUN), bas = metin(zaman), son = metin(new Date(+zaman + 6 * GUN));
    const biten = uyan.filter((f) => f.son_basvuru_tarihi! >= bas && f.son_basvuru_tarihi! <= son);
    if (!biten.length) return [];
    return [{ id: numara(`hafta:${bas}`), firsatId: "", zaman, kalan: 0, baslik: `Bu hafta ${biten.length} başvuru bitiyor`, govde: dolu ? "Sana uyan ilanlara göz at." : "İlanlara göz at." }];
  });
}
