import { paylasimAdresi } from "./site";
import type { Firsat } from "./tipler";

/**
 * Hata bildirimi ve ilan önerilerinin gideceği yer: e-posta adresi ya da form bağlantısı.
 * Form adresinde {ILAN} yazıyorsa yerine ilanın adresi konur. Boşsa düğmeler hiç görünmez.
 */
const HEDEF = (process.env.NEXT_PUBLIC_BILDIRIM_ADRESI ?? "").trim();
export const ILETISIM = HEDEF.includes("@") ? HEDEF : null;

function adres(konu: string, metin: string, ilan = "") {
  if (!HEDEF) return null;
  if (ILETISIM) return `mailto:${ILETISIM}?subject=${encodeURIComponent(konu)}&body=${encodeURIComponent(metin)}`;
  return HEDEF.replace("{ILAN}", encodeURIComponent(ilan));
}

export const hataBildirAdresi = (f: Firsat) => {
  const ilan = paylasimAdresi(f.id);
  return adres(`İlanda hata: ${f.baslik}`, `İlan: ${f.baslik}\n${ilan}\n\nYanlış olan bilgi:\n`, ilan);
};
export const ilanOnerAdresi = () => adres("İlan önerisi", "İlanın adresi:\n\nNeden faydalı olduğunu düşünüyorsun?\n");
