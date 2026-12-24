"use client";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { FirsatDetayi } from "@/components/detay/FirsatDetayi";
import { BosDurum, KartIskeleti } from "@/components/tasarim/Sayfa";
import { useDepo } from "@/lib/depo";
import { useIlanlar } from "@/lib/veri";

export function IlanSayfasi() {
  const id = useSearchParams().get("id") ?? "";
  const veri = useIlanlar();
  const kayit = useDepo().kayitlar[id];
  // Yayından kalkmış ama kaydedilmiş ilan, cihazdaki kopyasından açılır
  const f = veri.ilanlar.find((x) => x.id === id) ?? kayit?.firsat;
  if (f) return <FirsatDetayi key={f.id} firsat={f} />;
  if (veri.durum === "yukleniyor") return <KartIskeleti adet={2} />;
  return <BosDurum baslik="Bu ilan artık yayında değil" aciklama="Süresi dolmuş ya da kaynaktan kaldırılmış olabilir."><Link href="/firsatlar/" className="btn-vurgu inline-flex h-11 items-center rounded-[14px] px-5 font-semibold">Açık fırsatlara bak</Link></BosDurum>;
}
