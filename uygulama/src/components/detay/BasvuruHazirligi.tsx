"use client";
import { useState } from "react";
import { Plus, X } from "lucide-react";
import { toast } from "sonner";
import { Checkbox } from "@/components/ui/checkbox";
import { depo, useDepo } from "@/lib/depo";
import { EN_COK_HAZIRLIK, EN_UZUN_HAZIRLIK, hazirlikEkle, onerilenler, type Hazirlik } from "@/lib/hazirlik";
import type { Firsat } from "@/lib/tipler";

/** Kaydedilen ilan için kişinin kendi hazırlık listesi. Yalnızca bu cihazda durur. */
export function BasvuruHazirligi({ firsat }: { firsat: Firsat }) {
  const kayit = useDepo().kayitlar[firsat.id];
  const [yeni, setYeni] = useState("");
  if (!kayit) return null;
  const liste = kayit.hazirlik ?? [];
  const oneri = onerilenler(firsat.tur, liste);
  const biten = liste.filter((x) => x.tamam).length;

  function yaz(hazirlik: Hazirlik[]) {
    if (!depo.kayitDegistir(firsat.id, { hazirlik })) toast.error("Cihazda yer açılamadığı için kaydedilemedi");
  }
  function ekle(e: React.FormEvent) {
    e.preventDefault();
    const sonuc = hazirlikEkle(liste, yeni);
    if (sonuc === liste) { if (yeni.trim()) toast(liste.length >= EN_COK_HAZIRLIK ? `En çok ${EN_COK_HAZIRLIK} madde eklenebilir` : "Bu zaten listede"); return; }
    yaz(sonuc);
    setYeni("");
  }

  return (
    <section className="mt-7" aria-label="Başvuru hazırlığın">
      <div className="mb-3 flex items-baseline justify-between gap-3">
        <h2 className="text-lg font-semibold tracking-tight">Başvuru hazırlığın</h2>
        {liste.length > 0 && <span className="text-sm text-[var(--ikincil)]" aria-live="polite">{biten === liste.length ? "Hepsi hazır" : `${biten} / ${liste.length} hazır`}</span>}
      </div>
      <div className="cam rounded-[20px] p-4">
        {liste.length > 0 && (
          <ul className="mb-3">
            {liste.map((x, i) => (
              <li key={x.ad} className="flex items-center gap-2">
                <label className="flex min-h-11 min-w-0 flex-1 cursor-pointer items-center gap-3 text-[15px]">
                  <Checkbox className="size-5" checked={x.tamam} onCheckedChange={(v) => yaz(liste.map((y, j) => (j === i ? { ...y, tamam: v === true } : y)))} />
                  <span className={x.tamam ? "min-w-0 break-words text-[var(--ikincil)] line-through" : "min-w-0 break-words"}>{x.ad}</span>
                </label>
                <button type="button" aria-label={`Listeden çıkar: ${x.ad}`} onClick={() => yaz(liste.filter((_, j) => j !== i))}
                  className="flex size-11 shrink-0 items-center justify-center rounded-full text-[var(--ikincil)] hover:bg-slate-900/5"><X className="size-4" aria-hidden /></button>
              </li>
            ))}
          </ul>
        )}
        {oneri.length > 0 && liste.length < EN_COK_HAZIRLIK && (
          <>
            <p className="mb-2 text-[13px] text-[var(--ikincil)]">Bu tür başvurularda sık istenenler. İstenen belgeleri ilandan kontrol et.</p>
            <div className="mb-3 flex flex-wrap gap-2">
              {oneri.map((ad) => <button key={ad} type="button" className="cip" onClick={() => yaz(hazirlikEkle(liste, ad))}><Plus className="size-4" aria-hidden />{ad}</button>)}
            </div>
          </>
        )}
        <form onSubmit={ekle} className="flex gap-2">
          <input value={yeni} onChange={(e) => setYeni(e.target.value)} maxLength={EN_UZUN_HAZIRLIK} aria-label="Listeye madde ekle" placeholder="Kendi maddeni ekle" enterKeyHint="done"
            className="h-11 min-w-0 flex-1 rounded-[12px] border border-[var(--cizgi)] bg-white/60 px-3 text-base outline-none focus:border-[var(--vurgu)]" />
          <button type="submit" className="cam h-11 rounded-[12px] px-4 font-semibold">Ekle</button>
        </form>
      </div>
    </section>
  );
}
