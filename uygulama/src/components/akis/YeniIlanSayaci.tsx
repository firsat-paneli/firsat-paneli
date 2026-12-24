"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { Sparkles } from "lucide-react";

const ANAHTAR = "son_ziyaret";

/** Son ziyaretten beri eklenen ilan sayısı. Ziyaret zamanı bu tarayıcıda tutulur. */
export function YeniIlanSayaci({ ilanlar }: { ilanlar: { id: string; eklenme: string | null }[] }) {
  const [sayi, setSayi] = useState(0);
  useEffect(() => {
    let onceki: string | null = null;
    try {
      onceki = localStorage.getItem(ANAHTAR);
      localStorage.setItem(ANAHTAR, new Date().toISOString());
    } catch { /* gizli sekme vb. */ }
    if (!onceki) return;
    const n = ilanlar.filter((i) => i.eklenme && i.eklenme > onceki!).length;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- localStorage yalnızca tarayıcıda okunabilir
    setSayi(n);
    // Sayfa açıkken yeniden hesaplanmasın: ilk ziyaret değerine göre gösterilir
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  if (!sayi) return null;
  return (
    <Link href="/firsatlar?siralama=yeni" className="cam mb-3 flex items-center gap-3 rounded-[16px] px-4 py-3 text-[15px] font-medium">
      <Sparkles className="size-[18px] text-[var(--vurgu)]" aria-hidden />
      <span className="flex-1">Son ziyaretinden beri <b>{sayi} yeni ilan</b> eklendi</span>
      <span className="text-sm font-semibold text-[var(--vurgu)]">Gör</span>
    </Link>
  );
}
