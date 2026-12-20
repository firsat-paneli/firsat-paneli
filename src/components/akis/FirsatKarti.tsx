import Link from "next/link";
import type { CSSProperties } from "react";
import {
  Briefcase, CalendarDays, Code, GraduationCap, HandCoins, Landmark, MapPin, Megaphone, PenLine, Plane, Trophy, Wifi, type LucideIcon,
} from "lucide-react";
import { KaydetButonu } from "@/components/KaydetButonu";
import { KartTarihRozeti } from "@/components/SonTarihRozeti";
import { YzRozeti } from "@/components/YzRozeti";
import { TUR_NOKTA, TUR_TON, TurEtiketi } from "@/components/tasarim/tur";
import { basvuruAcilisYazisi, kisaKonum, tarihYaz, yeniMi } from "@/lib/yardimcilar";
import type { Ozet } from "@/lib/uygunluk";
import type { Firsat, FirsatTuru } from "@/lib/tipler";
import { cn } from "@/lib/utils";

const TUR_SIMGE: Record<FirsatTuru, LucideIcon> = {
  erasmus: Plane, staj: Briefcase, hackathon: Code, burs: HandCoins, yarisma: Trophy, etkinlik: CalendarDays,
  sinav: PenLine, duyuru: Megaphone, kadro: Landmark, yukseklisans: GraduationCap,
};

/** Yatay (satır) fırsat kartı: solda tür simgesi, ortada başlık ve bilgiler, sağda son tarih ve kaydet. */
export function FirsatKarti({ firsat, uyum = null, kayitliMi, sira = 0, className, soluk = false }: {
  firsat: Firsat; uyum?: Ozet | null; kayitliMi: boolean; sira?: number; className?: string; soluk?: boolean;
}) {
  const acilis = basvuruAcilisYazisi(firsat);
  const konum = kisaKonum(firsat);
  const yeni = yeniMi(firsat);
  const Simge = TUR_SIMGE[firsat.tur];
  const stil = { "--ton": `rgba(${TUR_TON[firsat.tur]},.10)`, "--i": sira } as CSSProperties;
  const tarih = (
    <>
      <KartTarihRozeti firsat={firsat} />
      {firsat.son_basvuru_tarihi && <small className="text-[11px] whitespace-nowrap text-[var(--soluk)]">{tarihYaz(firsat.son_basvuru_tarihi)}</small>}
    </>
  );
  return (
    <article className={cn("cam kart-yatay kart-gir", soluk && "opacity-60", className)} style={stil}>
      <span className="hidden size-11 shrink-0 items-center justify-center rounded-[14px] sm:flex"
        style={{ background: `rgba(${TUR_TON[firsat.tur]},.12)`, color: TUR_NOKTA[firsat.tur] }} aria-hidden>
        <Simge className="size-5" strokeWidth={2.1} />
      </span>

      <div className="flex min-w-0 flex-1 flex-col gap-1">
        <div className="flex min-w-0 items-center gap-1.5">
          <TurEtiketi tur={firsat.tur} uyum={uyum} />
          {yeni && <span className="rounded-full bg-[var(--vurgu)] px-1.5 py-px text-[10px] font-bold tracking-wide text-white uppercase">Yeni</span>}
          <YzRozeti firsat={firsat} />
        </div>
        <h3 className="line-clamp-2 text-[15px] leading-snug font-semibold tracking-tight md:text-base">
          <Link href={`/firsat/${firsat.id}`} className="after:absolute after:inset-0 after:content-[''] focus-visible:outline-none">
            {firsat.baslik}
          </Link>
        </h3>
        <div className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1 text-[13px] text-[var(--ikincil)]">
          {firsat.kurum && <span className="max-w-full truncate">{firsat.kurum}</span>}
          {konum && (
            <span className="inline-flex shrink-0 items-center gap-1 text-[12px]">
              {konum === "Online" ? <Wifi className="size-3" aria-hidden /> : <MapPin className="size-3" aria-hidden />}{konum}
            </span>
          )}
          {acilis && (
            <span className={cn("shrink-0 rounded-full px-2 py-0.5 text-[11px] font-semibold",
              acilis === "Başvurular açıldı" ? "bg-emerald-600/10 text-[var(--yesil)]" : "bg-amber-500/10 text-[var(--turuncu)]")}>
              {acilis}
            </span>
          )}
        </div>
        {firsat.yz_ozet && <p className="line-clamp-2 text-[13px] leading-snug text-[var(--soluk)]">{firsat.yz_ozet}</p>}
        {/* Telefonda tarih alt satırda */}
        <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 md:hidden">{tarih}</div>
      </div>

      <div className="hidden w-[150px] shrink-0 flex-col items-end gap-1 text-right md:flex">{tarih}</div>
      <div className="-my-1 -mr-2 shrink-0 self-start md:self-center"><KaydetButonu firsatId={firsat.id} kayitliMi={kayitliMi} baslik={firsat.baslik} /></div>
    </article>
  );
}
