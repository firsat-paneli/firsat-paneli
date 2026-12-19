"use client";

import { useState } from "react";
import Link from "next/link";
import { Check } from "lucide-react";

const MADDELER = [
  "Burs ve staj ilanlarını kaçırıyorum.",
  "Hangi ilana başvurabileceğimi anlamak zaman alıyor.",
  "Son başvuru tarihlerini geç fark ediyorum.",
  "Okulumun duyuru sayfasını takip edemiyorum.",
  "Hackathon ve yarışmaları sonradan duyuyorum.",
];

export function UygunMu() {
  const [secili, setSecili] = useState<boolean[]>(MADDELER.map(() => false));
  const sayi = secili.filter(Boolean).length;
  const cevap = sayi === 0 ? null : sayi < 3 ? "Fırsat Radarı işine yarar." : "Fırsat Radarı tam sana göre.";
  return (
    <div className="mx-auto max-w-[640px]">
      <ul className="flex flex-col gap-2.5">
        {MADDELER.map((m, i) => (
          <li key={m}>
            <button
              type="button"
              aria-pressed={secili[i]}
              onClick={() => setSecili((s) => s.map((x, j) => (j === i ? !x : x)))}
              className={`flex w-full items-center gap-3 rounded-2xl border px-4 py-3.5 text-left text-[15px] font-medium transition ${secili[i] ? "border-[var(--vurgu)] bg-[rgba(47,91,234,0.06)]" : "border-slate-200 bg-white hover:border-slate-300"}`}
            >
              <span className={`grid size-6 shrink-0 place-items-center rounded-lg border-2 transition ${secili[i] ? "border-[var(--vurgu)] bg-[var(--vurgu)] text-white" : "border-slate-300"}`}>
                {secili[i] && <Check className="size-4" strokeWidth={3} />}
              </span>
              {m}
            </button>
          </li>
        ))}
      </ul>
      <div aria-live="polite" className={`mt-5 flex min-h-16 items-center justify-between gap-4 rounded-2xl px-5 py-4 transition ${cevap ? "bg-[var(--metin)] text-white" : "bg-slate-100 text-[var(--soluk)]"}`}>
        <span className="font-semibold">{cevap ?? "Sana uyanları işaretle."}</span>
        {cevap && <Link href="/baslangic" onClick={() => { document.cookie = "tanitim_goruldu=1; path=/; max-age=31536000"; }} className="btn-vurgu shrink-0 rounded-full px-4 py-2 text-sm font-semibold">Hemen başla</Link>}
      </div>
    </div>
  );
}
