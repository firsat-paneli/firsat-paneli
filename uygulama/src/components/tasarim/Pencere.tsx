"use client";
import { useEffect, useRef } from "react";
import { X } from "lucide-react";

/** Telefonda alttan açılan, masaüstünde ortada duran basit pencere. */
export function Pencere({ baslik, kapat, children }: { baslik: string; kapat: () => void; children: React.ReactNode }) {
  const kutu = useRef<HTMLDivElement>(null);
  const kapatRef = useRef(kapat);
  useEffect(() => { kapatRef.current = kapat; });
  useEffect(() => {
    const onceki = document.activeElement as HTMLElement | null;
    kutu.current?.querySelector<HTMLElement>("input, button, a, textarea")?.focus();
    const tus = (e: KeyboardEvent) => { if (e.key === "Escape") kapatRef.current(); };
    document.addEventListener("keydown", tus);
    document.body.style.overflow = "hidden";
    return () => { document.removeEventListener("keydown", tus); document.body.style.overflow = ""; onceki?.focus(); };
  }, []);
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center md:items-center">
      <div className="solgun-gir absolute inset-0 bg-slate-900/30 backdrop-blur-[2px]" onClick={kapat} aria-hidden />
      <div ref={kutu} role="dialog" aria-modal="true" aria-label={baslik}
        className="pencere alttan-gir relative max-h-[88dvh] w-full overflow-y-auto rounded-t-[28px] border p-5 pb-[calc(20px+var(--safe-area-inset-bottom,env(safe-area-inset-bottom,0px)))] shadow-2xl backdrop-blur-xl md:max-w-md md:rounded-[24px]">
        <div className="mb-3 flex items-center justify-between gap-3">
          <h2 className="text-xl font-bold tracking-tight">{baslik}</h2>
          <button type="button" onClick={kapat} aria-label="Kapat" className="flex size-10 items-center justify-center rounded-full hover:bg-slate-900/5"><X className="size-5" /></button>
        </div>
        {children}
      </div>
    </div>
  );
}
