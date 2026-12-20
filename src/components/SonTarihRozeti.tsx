import { aciliyetRengi, kalanGun, sonTarihYazisi } from "@/lib/yardimcilar";
import type { Firsat } from "@/lib/tipler";
import { cn } from "@/lib/utils";

const RENK = { normal: "kalan-normal", turuncu: "kalan-turuncu", kirmizi: "kalan-kirmizi" };

export function SonTarihRozeti({ tarih, className }: { tarih: string | null; className?: string }) {
  if (!tarih) return <span className={cn("belirsiz text-xs", className)}>Son tarih: Belirsiz</span>;
  return <span className={cn("kalan", RENK[aciliyetRengi(tarih)], className)}>{sonTarihYazisi(tarih)}</span>;
}

function kisaTarih(t: string) {
  const [y, a, g] = t.split("-").map(Number);
  return new Intl.DateTimeFormat("tr-TR", { day: "numeric", month: "short", timeZone: "UTC" }).format(new Date(Date.UTC(y, a - 1, g)));
}

/** Kartta gösterilecek tarih rozeti: son başvuru varsa o, yoksa sınav/etkinlik günü. */
export function KartTarihRozeti({ firsat }: { firsat: Firsat }) {
  if (firsat.son_basvuru_tarihi) return <SonTarihRozeti tarih={firsat.son_basvuru_tarihi} />;
  if (!firsat.etkinlik_tarihi) return <span className="kalan kalan-normal" title="Kaynakta son başvuru tarihi yazmıyor; ilan sayfasını kontrol et">Son tarih yazmıyor</span>;
  const k = kalanGun(firsat.etkinlik_tarihi);
  const ne = firsat.tur === "sinav" || firsat.tur === "kadro" || firsat.tur === "yukseklisans" ? "Sınav" : "Etkinlik";
  const ne_zaman = k === 0 ? "bugün" : k === 1 ? "yarın" : kisaTarih(firsat.etkinlik_tarihi);
  return <span className="kalan kalan-normal">{k !== null && k < 0 ? `${ne} geçti` : `${ne} ${ne_zaman}`}</span>;
}
