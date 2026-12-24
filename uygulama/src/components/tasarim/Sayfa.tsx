import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

/** Büyük başlıklı sayfa üst kısmı. */
export function SayfaBasligi({ ust, baslik, alt, sag }: { ust?: ReactNode; baslik: ReactNode; alt?: ReactNode; sag?: ReactNode }) {
  return (
    <header className="mb-5 flex items-end justify-between gap-4">
      <div className="min-w-0">
        {ust && <p className="kucuk-et mb-1">{ust}</p>}
        <h1 className="buyuk-baslik">{baslik}</h1>
        {alt && <p className="mt-1.5 text-[15px] text-[var(--ikincil)]">{alt}</p>}
      </div>
      {sag}
    </header>
  );
}

export function Bolum({ baslik, sag, children, className }: { baslik?: ReactNode; sag?: ReactNode; children: ReactNode; className?: string }) {
  return (
    <section className={cn("mt-7", className)}>
      {(baslik || sag) && (
        <div className="mb-3 flex items-center justify-between gap-3">
          {baslik && <h2 className="text-lg font-semibold tracking-tight">{baslik}</h2>}
          {sag}
        </div>
      )}
      {children}
    </section>
  );
}

export function BosDurum({ baslik, aciklama, children }: { baslik: string; aciklama?: string; children?: ReactNode }) {
  return (
    <div className="cam rounded-[20px] px-6 py-10 text-center">
      <h3 className="text-base font-semibold">{baslik}</h3>
      {aciklama && <p className="mx-auto mt-1 max-w-sm text-sm text-[var(--ikincil)]">{aciklama}</p>}
      {children && <div className="mt-4 flex justify-center gap-2">{children}</div>}
    </div>
  );
}

export function HataKutusu({ children }: { children: ReactNode }) {
  return <div role="alert" className="rounded-[16px] border border-red-200 bg-red-50/80 p-4 text-sm text-[var(--kirmizi)]">{children}</div>;
}

export function KartIskeleti({ adet = 6 }: { adet?: number }) {
  return (
    <div className="flex flex-col gap-2.5" aria-busy="true" aria-label="Yükleniyor">
      {Array.from({ length: adet }, (_, i) => (
        <div key={i} className="cam kart-yatay h-[92px] animate-pulse" aria-hidden>
          <div className="hidden size-11 shrink-0 rounded-[14px] bg-slate-200/70 sm:block" />
          <div className="flex flex-1 flex-col gap-2">
            <div className="h-2.5 w-24 rounded bg-slate-200/70" />
            <div className="h-3.5 w-3/4 rounded bg-slate-200/70" />
            <div className="h-3 w-1/3 rounded bg-slate-200/70" />
          </div>
          <div className="hidden h-5 w-20 rounded-full bg-slate-200/70 md:block" />
        </div>
      ))}
    </div>
  );
}
