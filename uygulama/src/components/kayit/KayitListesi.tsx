"use client";
import { useState } from "react";
import Link from "next/link";
import { ListChecks, NotebookPen, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { KartTarihRozeti } from "@/components/SonTarihRozeti";
import { TurEtiketi } from "@/components/tasarim/tur";
import { depo } from "@/lib/depo";
import { ilanYolu } from "@/lib/site";
import { suresiGectiMi, tarihYaz } from "@/lib/yardimcilar";
import type { KayitDurumu } from "@/lib/tipler";
import type { KayitliFirsat } from "./KaydettiklerimIstemci";
import { cn } from "@/lib/utils";

const DURUMLAR: { deger: KayitDurumu; etiket: string }[] = [
  { deger: "kaydedildi", etiket: "Kaydedildi" },
  { deger: "basvurdum", etiket: "Başvurdum" },
  { deger: "sonuc_bekliyor", etiket: "Sonuç bekliyor" },
];

function sirala(a: KayitliFirsat, b: KayitliFirsat) {
  const ga = suresiGectiMi(a.firsatlar), gb = suresiGectiMi(b.firsatlar);
  if (ga !== gb) return ga ? 1 : -1;
  const ta = a.firsatlar.son_basvuru_tarihi, tb = b.firsatlar.son_basvuru_tarihi;
  if (!ta) return tb ? 1 : 0;
  if (!tb) return -1;
  return ta.localeCompare(tb);
}

export function KayitListesi({ kayitlar }: { kayitlar: KayitliFirsat[] }) {
  function durumDegistir(k: KayitliFirsat, durum: KayitDurumu) {
    if (depo.kayitDegistir(k.firsat_id, { durum })) toast.success("Durum güncellendi");
    else toast.error("Cihazda yer açılamadığı için kaydedilemedi");
  }
  function cikar(idler: string[]) {
    const silinen = depo.kayitlariCikar(idler);
    toast(idler.length > 1 ? `${idler.length} kayıt çıkarıldı` : "Kaydedilenlerden çıkarıldı", { action: { label: "Geri al", onClick: () => depo.kayitlariGeriKoy(silinen) } });
  }
  // Başvurduklarının sonucunu bekliyor olabilir: onlar toplu temizliğe girmez
  const eskiler = kayitlar.filter((k) => k.durum === "kaydedildi" && suresiGectiMi(k.firsatlar)).map((k) => k.firsat_id);
  return (
    <>
    <ul className="cam divide-y divide-slate-900/5 overflow-hidden rounded-[20px]">
      {[...kayitlar].sort(sirala).map((k) => {
        const gecti = suresiGectiMi(k.firsatlar);
        return (
          <li key={k.firsat_id} className="flex flex-col gap-2 px-4 py-3.5 sm:flex-row sm:items-start sm:gap-3">
            <div className="min-w-0 flex-1">
              <TurEtiketi tur={k.firsatlar.tur} />
              <Link href={ilanYolu(k.firsat_id)} className={cn("my-1 block leading-snug font-semibold hover:text-[var(--vurgu)]", gecti && "text-[var(--ikincil)]")}>{k.firsatlar.baslik}</Link>
              {gecti ? <span className="kalan kalan-normal">Süresi geçti</span> : <KartTarihRozeti firsat={k.firsatlar} />}
              {k.eskiTarih && k.firsatlar.son_basvuru_tarihi && (
                <p className="mt-1.5 flex flex-wrap items-center gap-x-2 text-[13px] font-medium text-[var(--turuncu)]">
                  Son tarih değişti: {tarihYaz(k.firsatlar.son_basvuru_tarihi)} (önceki {tarihYaz(k.eskiTarih)})
                  <button type="button" className="min-h-6 underline underline-offset-2" onClick={() => depo.kayitDegistir(k.firsat_id, { eskiTarih: undefined })}>Tamam</button>
                </p>
              )}
              {!!k.hazirlik?.length && (
                <Link href={ilanYolu(k.firsat_id)} className="mt-1.5 flex min-h-6 items-center gap-1 text-[13px] text-[var(--ikincil)]">
                  <ListChecks className="size-3.5" aria-hidden />{k.hazirlik.filter((x) => x.tamam).length} / {k.hazirlik.length} hazır
                </Link>
              )}
              <NotAlani kayit={k} />
            </div>
            <div className="flex shrink-0 items-center gap-1.5">
            <Select value={k.durum} onValueChange={(v) => durumDegistir(k, v as KayitDurumu)}>
              <SelectTrigger aria-label={`Başvuru durumu: ${k.firsatlar.baslik}`} className="h-9 w-[150px] shrink-0 rounded-full border-white/80 bg-white/70 text-[13px] font-medium">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {DURUMLAR.map((d) => <SelectItem key={d.deger} value={d.deger}>{d.etiket}</SelectItem>)}
              </SelectContent>
            </Select>
            <button type="button" aria-label={`Kaydedilenlerden çıkar: ${k.firsatlar.baslik}`} onClick={() => cikar([k.firsat_id])}
              className="flex size-11 items-center justify-center rounded-full text-[var(--ikincil)] hover:bg-slate-900/5"><Trash2 className="size-4" aria-hidden /></button>
            </div>
          </li>
        );
      })}
    </ul>
    {eskiler.length > 0 && (
      <button type="button" className="cip mt-4" onClick={() => cikar(eskiler)}><Trash2 className="size-4" aria-hidden />Süresi geçenleri temizle ({eskiler.length})</button>
    )}
    </>
  );
}

/** Kayda kısa not: "transkript lazım", "referans mektubu iste" gibi. */
function NotAlani({ kayit }: { kayit: KayitliFirsat }) {
  const [acik, setAcik] = useState(!!kayit.notum);
  const [metin, setMetin] = useState(kayit.notum ?? "");

  function kaydet() {
    const yeni = metin.trim();
    if (yeni === (kayit.notum ?? "")) return;
    if (depo.kayitDegistir(kayit.firsat_id, { notum: yeni || null })) toast.success("Not kaydedildi");
    else toast.error("Cihazda yer açılamadığı için kaydedilemedi");
  }

  if (!acik) {
    return (
      <button type="button" onClick={() => setAcik(true)} className="mt-1.5 flex min-h-6 items-center gap-1 text-[13px] font-medium text-[var(--vurgu)]">
        <NotebookPen className="size-3.5" aria-hidden />Not ekle
      </button>
    );
  }
  return (
    <textarea value={metin} onChange={(e) => setMetin(e.target.value)} onBlur={kaydet} rows={2} maxLength={500}
      aria-label={`Not: ${kayit.firsatlar.baslik}`} placeholder="Örn. transkript ve referans mektubu gerekiyor"
      className="mt-2 w-full rounded-[12px] border border-[var(--cizgi)] bg-white/60 p-2.5 text-[14px] outline-none focus:border-[var(--vurgu)]" />
  );
}
