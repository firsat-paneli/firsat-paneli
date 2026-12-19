"use client";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { createClient } from "@/lib/supabase/client";
import { profilSatiriGarantile } from "@/lib/kullanici";
import { hatirlatmalariKontrolEt, testBildirimi } from "@/lib/hatirlatma";
import { bildirimIzniIste, useBildirimIzni } from "@/lib/useBildirimIzni";

export function BildirimDurumu() {
  const izin = useBildirimIzni();
  const router = useRouter();

  async function izinVer() {
    const sonuc = await bildirimIzniIste();
    if (sonuc !== "granted") return;
    try {
      const id = await profilSatiriGarantile();
      await createClient().from("profiller").update({ hatirlatma_tercihi: "tarayici" }).eq("id", id);
      await hatirlatmalariKontrolEt(router.push);
    } catch (e) {
      toast.error("Ayar kaydedilemedi: " + (e instanceof Error ? e.message : String(e)));
    }
  }

  const kutu = "rounded-lg border p-3 text-sm";
  if (izin === "desteklenmiyor") return <p className={kutu}>Bu tarayıcı bildirimleri desteklemiyor.</p>;
  if (izin === "denied") return <p className={kutu}>Bildirimler engellenmiş. Tarayıcı ayarlarından bu site için izni açabilirsin.</p>;
  if (izin === "granted") {
    return (
      <div className={`${kutu} border-green-300 bg-green-50`}>
        <p>Tarayıcı bildirimleri açık. Son tarihten 7 gün ve 1 gün önce hatırlatırız.</p>
        <button type="button" onClick={testBildirimi} className="mt-1 text-xs underline">Test bildirimi gönder</button>
      </div>
    );
  }
  return (
    <div className={`${kutu} space-y-2`}>
      <p>Hatırlatma almak için bildirimlere izin ver</p>
      <Button size="sm" onClick={izinVer}>Bildirimlere izin ver</Button>
    </div>
  );
}
