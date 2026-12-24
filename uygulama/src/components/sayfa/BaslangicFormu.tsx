"use client";
import { useSearchParams } from "next/navigation";
import { ProfilFormu } from "@/components/profil/ProfilFormu";
import { useDepo, useHazir } from "@/lib/depo";

export function BaslangicFormu() {
  const s = useSearchParams().get("sonra");
  const { profil } = useDepo();
  const hazir = useHazir();
  if (!hazir) return <div className="cam h-96 animate-pulse rounded-[20px]" aria-label="Yükleniyor" />;
  return <ProfilFormu baslangic={profil} mod="olustur" sonra={s && /^\/[a-z]/.test(s) ? s : undefined} />;
}
