"use client";
import Link from "next/link";
import { FirsatKarti } from "@/components/akis/FirsatKarti";
import { useDepo, useHazir } from "@/lib/depo";
import { uygunlukOzeti } from "@/lib/uygunluk";
import { suresiGectiMi, tarihYaz } from "@/lib/yardimcilar";
import type { Firsat } from "@/lib/tipler";

/** Hazır HTML'de sade liste (arama motorları okur); tarayıcıda kalan gün ve uygunluk eklenir. */
export function KonuListesi({ ilanlar }: { ilanlar: Firsat[] }) {
  const hazir = useHazir();
  const { profil } = useDepo();
  if (!hazir) {
    return (
      <ul className="flex flex-col gap-2.5">
        {ilanlar.map((f) => (
          <li key={f.id} className="cam kart-yatay min-h-[92px]">
            <div>
              <Link href={`/firsat/${f.id}/`} prefetch={false} className="font-semibold">{f.baslik}</Link>
              <p className="text-[13px] text-[var(--ikincil)]">{[f.kurum, f.son_basvuru_tarihi && `Son başvuru: ${tarihYaz(f.son_basvuru_tarihi)}`].filter(Boolean).join(" · ")}</p>
            </div>
          </li>
        ))}
      </ul>
    );
  }
  const acik = ilanlar.filter((f) => !suresiGectiMi(f));
  return <div className="flex flex-col gap-2.5">{acik.map((f, i) => <FirsatKarti key={f.id} firsat={f} sira={Math.min(i, 8)} uyum={uygunlukOzeti(f, profil)} />)}</div>;
}
