"use client";

import { useState } from "react";
import { Share2 } from "lucide-react";
import { kalanGun } from "@/lib/yardimcilar";
import type { Firsat } from "@/lib/tipler";

const buHafta = (t: string | null) => { const k = kalanGun(t); return k !== null && k >= 0 && k <= 7; };

/** Önümüzdeki 7 günün özeti: biten başvurular, sınav/etkinlikler ve kaydedilenlerden bitenler. Metin olarak paylaşılabilir. */
export function HaftalikOzet({ uygun, tumu, kayitli }: { uygun: Firsat[]; tumu: Firsat[]; kayitli: Set<string> }) {
  const [durum, setDurum] = useState<string | null>(null);
  const biten = uygun.filter((f) => buHafta(f.son_basvuru_tarihi)).sort((a, b) => a.son_basvuru_tarihi!.localeCompare(b.son_basvuru_tarihi!));
  const etkinlik = tumu.filter((f) => buHafta(f.etkinlik_tarihi));
  const kayitliBiten = tumu.filter((f) => kayitli.has(f.id) && buHafta(f.son_basvuru_tarihi));
  const sayilar = [
    { n: biten.length, et: "başvuru bitiyor" },
    { n: etkinlik.length, et: "sınav / etkinlik" },
    { n: kayitliBiten.length, et: "kaydettiğin ilan bitiyor" },
  ];

  async function paylas() {
    const satirlar = [
      "Fırsat Radarı · bu haftanın özeti",
      ...sayilar.map((s) => `• ${s.n} ${s.et}`),
      ...biten.slice(0, 5).map((f) => `- ${f.baslik} (son gün ${f.son_basvuru_tarihi!.split("-").reverse().join(".")})`),
      location.origin,
    ];
    const metin = satirlar.join("\n");
    try {
      if (navigator.share) await navigator.share({ title: "Bu haftanın özeti", text: metin });
      else { await navigator.clipboard.writeText(metin); setDurum("Özet kopyalandı"); }
    } catch { /* kullanıcı paylaşımı kapattı */ }
  }

  return (
    <section aria-label="Bu haftanın özeti" className="cam rounded-[20px] p-5">
      <div className="mb-4 flex items-center justify-between gap-3">
        <h2 className="text-[17px] font-semibold">Bu hafta</h2>
        <button type="button" onClick={paylas} className="inline-flex h-9 items-center gap-1.5 rounded-full px-3 text-sm font-semibold text-[var(--vurgu)] hover:bg-white/60">
          <Share2 className="size-4" aria-hidden />{durum ?? "Paylaş"}
        </button>
      </div>
      <div className="grid grid-cols-3 gap-2 text-center">
        {sayilar.map((s) => (
          <div key={s.et} className="rounded-2xl bg-white/60 px-2 py-3">
            <div className="text-2xl font-bold">{s.n}</div>
            <div className="text-xs leading-tight text-[var(--ikincil)]">{s.et}</div>
          </div>
        ))}
      </div>
    </section>
  );
}
