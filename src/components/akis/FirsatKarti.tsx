import Link from "next/link";
import type { CSSProperties } from "react";
import { MapPin, Wifi } from "lucide-react";
import { KaydetButonu } from "@/components/KaydetButonu";
import { KartTarihRozeti } from "@/components/SonTarihRozeti";
import { TUR_TON, TurEtiketi } from "@/components/tasarim/tur";
import { basvuruAcilisYazisi, kisaKonum, tarihYaz, yeniMi } from "@/lib/yardimcilar";
import type { Ozet } from "@/lib/uygunluk";
import type { Firsat } from "@/lib/tipler";
import { cn } from "@/lib/utils";

export function FirsatKarti({ firsat, uyum = null, kayitliMi, sira = 0, className, soluk = false }: {
  firsat: Firsat; uyum?: Ozet | null; kayitliMi: boolean; sira?: number; className?: string; soluk?: boolean;
}) {
  const acilis = basvuruAcilisYazisi(firsat);
  const konum = kisaKonum(firsat);
  const yeni = yeniMi(firsat);
  const stil = { "--ton": `rgba(${TUR_TON[firsat.tur]},.13)`, "--i": sira } as CSSProperties;
  return (
    <article className={cn("cam kart kart-gir", soluk && "opacity-60", className)} style={stil}>
      <div className="flex items-start justify-between gap-2">
        <div className="flex min-w-0 items-center gap-1.5 pt-1">
          <TurEtiketi tur={firsat.tur} uyum={uyum} />
          {yeni && <span className="rounded-full bg-[var(--vurgu)] px-1.5 py-px text-[10px] font-bold tracking-wide text-white uppercase">Yeni</span>}
        </div>
        <div className="-mt-2 -mr-2 shrink-0"><KaydetButonu firsatId={firsat.id} kayitliMi={kayitliMi} baslik={firsat.baslik} /></div>
      </div>
      <h3 className="line-clamp-3 text-[15px] leading-snug font-semibold tracking-tight md:text-base">
        <Link href={`/firsat/${firsat.id}`} className="after:absolute after:inset-0 after:content-[''] focus-visible:outline-none">
          {firsat.baslik}
        </Link>
      </h3>
      {firsat.kurum && <p className="line-clamp-1 text-[13px] text-[var(--ikincil)]">{firsat.kurum}</p>}
      <div className="flex flex-wrap items-center gap-1.5">
        {acilis && (
          <span className={cn("w-fit rounded-full px-2 py-0.5 text-[11px] font-semibold",
            acilis === "Başvurular açıldı" ? "bg-emerald-600/10 text-[var(--yesil)]" : "bg-amber-500/10 text-[var(--turuncu)]")}>
            {acilis}
          </span>
        )}
        {konum && (
          <span className="inline-flex items-center gap-1 text-[11px] font-medium text-[var(--ikincil)]">
            {konum === "Online" ? <Wifi className="size-3" aria-hidden /> : <MapPin className="size-3" aria-hidden />}{konum}
          </span>
        )}
      </div>
      <div className="mt-auto flex flex-wrap items-center gap-x-2 gap-y-1 pt-1">
        <KartTarihRozeti firsat={firsat} />
        {firsat.son_basvuru_tarihi && <small className="text-[11px] text-[var(--soluk)]">{tarihYaz(firsat.son_basvuru_tarihi)}</small>}
      </div>
    </article>
  );
}
