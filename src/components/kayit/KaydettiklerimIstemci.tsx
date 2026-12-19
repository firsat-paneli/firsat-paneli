"use client";
import { useState } from "react";
import Link from "next/link";
import { KayitListesi } from "./KayitListesi";
import { KayitTakvimi } from "./KayitTakvimi";
import { BosDurum } from "@/components/tasarim/Sayfa";
import type { Firsat, Kayit } from "@/lib/tipler";

export type KayitliFirsat = Kayit & { firsatlar: Firsat };

export function KaydettiklerimIstemci({ kayitlar, ilkGorunum = "liste" }: { kayitlar: KayitliFirsat[]; ilkGorunum?: "liste" | "takvim" }) {
  const [gorunum, setGorunum] = useState<"liste" | "takvim">(ilkGorunum);
  if (!kayitlar.length) {
    return (
      <BosDurum baslik="Henüz fırsat kaydetmedin" aciklama="Kartlardaki yer imine dokun; son tarihleri burada takip et.">
        <Link href="/firsatlar" className="btn-vurgu inline-flex h-11 items-center rounded-[14px] px-5 font-semibold">Fırsatlara göz at</Link>
      </BosDurum>
    );
  }
  return (
    <div>
      <div className="segment mb-4 md:max-w-xs" role="tablist" aria-label="Görünüm">
        <button type="button" role="tab" aria-selected={gorunum === "liste"} onClick={() => setGorunum("liste")}>Liste</button>
        <button type="button" role="tab" aria-selected={gorunum === "takvim"} onClick={() => setGorunum("takvim")}>Takvim</button>
      </div>
      <div key={gorunum} className="sayfa-gir">
        {gorunum === "liste" ? <KayitListesi kayitlar={kayitlar} /> : <KayitTakvimi kayitlar={kayitlar} />}
      </div>
    </div>
  );
}
