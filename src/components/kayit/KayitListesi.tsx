"use client";
import Link from "next/link";
import { toast } from "sonner";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { TurRozeti } from "@/components/TurRozeti";
import { SonTarihRozeti } from "@/components/SonTarihRozeti";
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
    <ul className="space-y-3">
      {[...kayitlar].sort(sirala).map((k) => (
        <li key={k.firsat_id} className={cn("space-y-2 rounded-lg border p-3", suresiGectiMi(k.firsatlar) && "opacity-50")}>
          <div className="flex items-center gap-2"><TurRozeti tur={k.firsatlar.tur} /><SonTarihRozeti tarih={k.firsatlar.son_basvuru_tarihi} /></div>
          <Link href={`/firsat/${k.firsat_id}`} className="block font-semibold">{k.firsatlar.baslik}</Link>
          <Select defaultValue={k.durum} onValueChange={(v) => durumDegistir(k, v as KayitDurumu)}>
            <SelectTrigger className="w-44"><SelectValue /></SelectTrigger>
            <SelectContent>
              {DURUMLAR.map((d) => <SelectItem key={d.deger} value={d.deger}>{d.etiket}</SelectItem>)}
            </SelectContent>
          </Select>
        </li>
      ))}
    </ul>
  );
}
