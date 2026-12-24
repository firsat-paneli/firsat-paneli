"use client";
import { useSearchParams } from "next/navigation";
import { KaydettiklerimIstemci } from "@/components/kayit/KaydettiklerimIstemci";
import { useDepo } from "@/lib/depo";

export function KayitlarSayfasi() {
  const takvim = useSearchParams().get("gorunum") === "takvim";
  const { kayitlar } = useDepo();
  return <KaydettiklerimIstemci kayitlar={Object.values(kayitlar).map((k) => ({ ...k, firsatlar: k.firsat }))} ilkGorunum={takvim ? "takvim" : "liste"} />;
}
