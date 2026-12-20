import { Check, CircleHelp } from "lucide-react";
import type { Ozet } from "@/lib/uygunluk";
import type { FirsatTuru } from "@/lib/tipler";
import { TUR_ETIKET } from "@/lib/yardimcilar";

/** Tür başına nokta rengi ve kartın köşesindeki hafif ton (r, g, b). */
export const TUR_NOKTA: Record<FirsatTuru, string> = {
  erasmus: "#2563EB", staj: "#0D9488", hackathon: "#7C3AED", burs: "#16A34A",
  yarisma: "#DB2777", etkinlik: "#EA580C", sinav: "#4F46E5", duyuru: "#DC2626",
  kadro: "#9333EA", yukseklisans: "#0284C7",
};
export const TUR_TON: Record<FirsatTuru, string> = {
  erasmus: "37,99,235", staj: "13,148,136", hackathon: "124,58,237", burs: "22,163,74",
  yarisma: "219,39,119", etkinlik: "234,88,12", sinav: "79,70,229", duyuru: "220,38,38",
  kadro: "147,51,234", yukseklisans: "2,132,199",
};

export function TurEtiketi({ tur, uyum = null }: { tur: FirsatTuru; uyum?: Ozet | null }) {
  return (
    <div className="flex min-w-0 items-center gap-1.5 text-xs font-medium text-[var(--ikincil)]">
      <i className="size-1.5 shrink-0 rounded-full" style={{ background: TUR_NOKTA[tur] }} aria-hidden />
      <span className="truncate">{TUR_ETIKET[tur]}</span>
      {uyum === "uygun" && (
        <span className="inline-flex items-center text-[var(--vurgu)]" title="Sana uygun">
          <Check className="size-3.5" strokeWidth={2.6} aria-hidden />
          <span className="sr-only">Sana uygun</span>
        </span>
      )}
      {uyum === "kontrol" && (
        <span className="inline-flex items-center text-[var(--turuncu)]" title="Şartları kontrol et">
          <CircleHelp className="size-3.5" strokeWidth={2.4} aria-hidden />
          <span className="sr-only">Şartları kontrol et</span>
        </span>
      )}
    </div>
  );
}
