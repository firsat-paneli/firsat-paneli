"use client";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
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

  const kutu = "cam mb-4 rounded-[16px] p-4 text-sm text-[var(--ikincil)]";
  if (izin === "desteklenmiyor") return <p className={kutu}>Bu tarayıcı bildirimleri desteklemiyor.</p>;
  if (izin === "denied") return <p className={kutu}>Bildirimler engellenmiş. Tarayıcı ayarlarından bu site için izni açabilirsin.</p>;
  if (izin === "granted") {
    return (
      <div className={`${kutu} !border-emerald-200 !bg-emerald-50/70`}>
        <p>Tarayıcı bildirimleri açık. Son tarihten 7 gün ve 1 gün önce hatırlatırız.</p>
        <button type="button" onClick={testBildirimi} className="mt-1 text-xs font-semibold text-[var(--vurgu)]">Test bildirimi gönder</button>
      </div>
    );
  }
  return (
    <div className={`${kutu} flex flex-wrap items-center justify-between gap-3`}>
      <p>Hatırlatma almak için bildirimlere izin ver</p>
      <button type="button" onClick={izinVer} className="btn-vurgu h-9 rounded-[12px] px-4 text-sm font-semibold">Bildirimlere izin ver</button>
    </div>
  );
}
