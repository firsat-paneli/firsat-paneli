import Link from "next/link";
import { TurRozeti } from "@/components/TurRozeti";
import { SonTarihRozeti } from "@/components/SonTarihRozeti";
import { KaydetButonu } from "@/components/KaydetButonu";
import { basvuruAcilisYazisi, konumYazisi } from "@/lib/yardimcilar";
import type { Firsat } from "@/lib/tipler";

export function FirsatKarti({ firsat, sanaUygun, kayitliMi }: { firsat: Firsat; sanaUygun: boolean; kayitliMi: boolean }) {
  const acilis = basvuruAcilisYazisi(firsat);
  return (
    <div className="relative rounded-lg border p-4">
      <Link href={`/firsat/${firsat.id}`} className="block space-y-1 pr-8">
        <div className="flex flex-wrap items-center gap-2">
          <TurRozeti tur={firsat.tur} />
          {sanaUygun && <span className="rounded-full bg-green-600 px-2 py-0.5 text-xs text-white">Sana uygun</span>}
          {acilis && (
            <span className={acilis === "Başvurular açıldı" ? "rounded-full bg-emerald-100 px-2 py-0.5 text-xs text-emerald-800" : "rounded-full bg-amber-100 px-2 py-0.5 text-xs text-amber-800"}>
              {acilis}
            </span>
          )}
        </div>
        <p className="line-clamp-2 font-semibold">{firsat.baslik}</p>
        {firsat.kurum && <p className="text-sm text-muted-foreground">{firsat.kurum}</p>}
        <div className="flex flex-wrap gap-x-3 text-sm">
          <SonTarihRozeti tarih={firsat.son_basvuru_tarihi} />
          <span className="text-muted-foreground">{konumYazisi(firsat)}</span>
        </div>
      </Link>
      <div className="absolute top-3 right-3">
        <KaydetButonu firsatId={firsat.id} kayitliMi={kayitliMi} />
      </div>
    </div>
  );
}
