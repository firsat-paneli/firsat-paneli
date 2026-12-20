"use client";
import { useState } from "react";
import Link from "next/link";
import { NotebookPen } from "lucide-react";
import { toast } from "sonner";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { KartTarihRozeti } from "@/components/SonTarihRozeti";
import { TurEtiketi } from "@/components/tasarim/tur";
import { createClient } from "@/lib/supabase/client";
import { suresiGectiMi } from "@/lib/yardimcilar";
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
  async function durumDegistir(k: KayitliFirsat, durum: KayitDurumu) {
    const { error } = await createClient().from("kaydedilenler").update({ durum })
      .eq("ogrenci_id", k.ogrenci_id).eq("firsat_id", k.firsat_id);
    if (error) toast.error("Güncellenemedi: " + error.message);
    else toast.success("Durum güncellendi");
  }
  return (
    <ul className="cam divide-y divide-slate-900/5 overflow-hidden rounded-[20px]">
      {[...kayitlar].sort(sirala).map((k) => {
        const gecti = suresiGectiMi(k.firsatlar);
        return (
          <li key={k.firsat_id} className={cn("flex items-start gap-3 px-4 py-3.5", gecti && "opacity-55")}>
            <div className="min-w-0 flex-1">
              <TurEtiketi tur={k.firsatlar.tur} />
              <Link href={`/firsat/${k.firsat_id}`} className="my-1 block leading-snug font-semibold hover:text-[var(--vurgu)]">{k.firsatlar.baslik}</Link>
              {gecti ? <span className="kalan kalan-normal">Süresi geçti</span> : <KartTarihRozeti firsat={k.firsatlar} />}
              <NotAlani kayit={k} />
            </div>
            <div className="flex shrink-0 flex-col items-end gap-1.5">
            <Select defaultValue={k.durum} onValueChange={(v) => durumDegistir(k, v as KayitDurumu)}>
              <SelectTrigger aria-label={`Başvuru durumu: ${k.firsatlar.baslik}`} className="h-9 w-[150px] shrink-0 rounded-full border-white/80 bg-white/70 text-[13px] font-medium">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {DURUMLAR.map((d) => <SelectItem key={d.deger} value={d.deger}>{d.etiket}</SelectItem>)}
              </SelectContent>
            </Select>
            </div>
          </li>
        );
      })}
    </ul>
  );
}

/** Kayda kısa not: "transkript lazım", "referans mektubu iste" gibi. */
function NotAlani({ kayit }: { kayit: KayitliFirsat }) {
  const [acik, setAcik] = useState(!!kayit.notum);
  const [metin, setMetin] = useState(kayit.notum ?? "");
  const [kayitli, setKayitli] = useState(kayit.notum ?? "");

  async function kaydet() {
    const yeni = metin.trim();
    if (yeni === kayitli) return;
    const { error } = await createClient().from("kaydedilenler").update({ notum: yeni || null })
      .eq("ogrenci_id", kayit.ogrenci_id).eq("firsat_id", kayit.firsat_id);
    if (error) toast.error(/notum/.test(error.message) ? "Notlar henüz kaydedilemiyor (veritabanı güncellemesi bekleniyor)" : "Not kaydedilemedi: " + error.message);
    else { setKayitli(yeni); toast.success("Not kaydedildi"); }
  }

  if (!acik) {
    return (
      <button type="button" onClick={() => setAcik(true)} className="mt-1.5 inline-flex items-center gap-1 text-[13px] font-medium text-[var(--vurgu)]">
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
