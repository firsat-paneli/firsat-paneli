"use client";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { TURLER } from "@/lib/secenekler";
import type { FirsatTuru } from "@/lib/tipler";
import { cn } from "@/lib/utils";

export interface FiltreDurumu {
  turler: FirsatTuru[];
  sehir: string | null;
  bicim: "hepsi" | "online" | "yuz_yuze";
  yaklasanlar: boolean;
}

export const BOS_FILTRE: FiltreDurumu = { turler: [], sehir: null, bicim: "hepsi", yaklasanlar: false };

export function Filtreler({ deger, degistir, sehirler }: { deger: FiltreDurumu; degistir: (d: FiltreDurumu) => void; sehirler: string[] }) {
  function tur(t: FirsatTuru) {
    degistir({ ...deger, turler: deger.turler.includes(t) ? deger.turler.filter((x) => x !== t) : [...deger.turler, t] });
  }
  return (
    <div className="space-y-3">
      <div className="flex gap-2 overflow-x-auto pb-1">
        {TURLER.map((t) => (
          <button key={t.deger} type="button" onClick={() => tur(t.deger)}
            className={cn("shrink-0 rounded-full border px-3 py-1 text-sm", deger.turler.includes(t.deger) && "bg-primary text-primary-foreground")}>
            {t.etiket}
          </button>
        ))}
      </div>
      <div className="flex flex-wrap items-center gap-3">
        <Select value={deger.sehir ?? "hepsi"} onValueChange={(v) => degistir({ ...deger, sehir: v === "hepsi" ? null : v })}>
          <SelectTrigger className="w-40"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="hepsi">Tüm şehirler</SelectItem>
            {sehirler.map((s) => <SelectItem key={s} value={s}>{s}</SelectItem>)}
          </SelectContent>
        </Select>
        <Select value={deger.bicim} onValueChange={(v) => degistir({ ...deger, bicim: v as FiltreDurumu["bicim"] })}>
          <SelectTrigger className="w-36"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="hepsi">Hepsi</SelectItem>
            <SelectItem value="online">Online</SelectItem>
            <SelectItem value="yuz_yuze">Yüz yüze</SelectItem>
          </SelectContent>
        </Select>
        <div className="flex items-center gap-2">
          <Switch id="yaklasan" checked={deger.yaklasanlar} onCheckedChange={(v) => degistir({ ...deger, yaklasanlar: v })} />
          <Label htmlFor="yaklasan">Son tarihi yaklaşanlar</Label>
        </div>
      </div>
    </div>
  );
}
