"use client";
import { useSearchParams } from "next/navigation";
import { AkisIstemci } from "@/components/akis/AkisIstemci";
import { KartIskeleti } from "@/components/tasarim/Sayfa";
import { useDepo } from "@/lib/depo";
import { TURLER } from "@/lib/secenekler";
import { useGorunenIlanlar } from "@/lib/veri";
import { IlanHatasi } from "./AnaSayfa";

export function FirsatlarSayfasi() {
  const p = useSearchParams();
  const { profil } = useDepo();
  const veri = useGorunenIlanlar();
  if (veri.durum === "yukleniyor") return <KartIskeleti />;
  if (veri.durum === "hata") return <IlanHatasi />;
  return <AkisIstemci firsatlar={veri.ilanlar} profil={profil} ilkSiralama={p.get("siralama") === "yeni" ? "yeni" : undefined} ilkTur={TURLER.find((t) => t.deger === p.get("tur"))?.deger} />;
}
