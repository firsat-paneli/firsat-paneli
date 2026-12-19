"use client";
import { useState } from "react";
import { toast } from "sonner";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { createClient } from "@/lib/supabase/client";
import { profilSatiriGarantile } from "@/lib/kullanici";
import { bildirimIzniIste, useBildirimIzni } from "@/lib/useBildirimIzni";

export function HatirlatmaAyari({ tercih }: { tercih: "eposta" | "tarayici" | "kapali" }) {
  const izin = useBildirimIzni();
  const [secim, setSecim] = useState(tercih);
  const acik = secim === "tarayici" && izin === "granted";

  async function yaz(deger: "tarayici" | "kapali") {
    setSecim(deger);
    const id = await profilSatiriGarantile();
    const { error } = await createClient().from("profiller").update({ hatirlatma_tercihi: deger }).eq("id", id);
    if (error) toast.error("Kaydedilemedi: " + error.message);
  }

  async function degistir(yeni: boolean) {
    if (!yeni) return yaz("kapali");
    const sonuc = await bildirimIzniIste();
    if (sonuc === "granted") await yaz("tarayici");
  }

  if (izin === "desteklenmiyor") return <p className="text-sm text-muted-foreground">Bu tarayıcı bildirimleri desteklemiyor.</p>;

  return (
    <div className="space-y-2">
      <div className="flex items-center gap-3">
        <Switch id="bildirim" checked={acik} onCheckedChange={degistir} />
        <Label htmlFor="bildirim">Tarayıcı bildirimi</Label>
      </div>
      {izin === "denied" && <p className="text-sm text-orange-600">Tarayıcı ayarlarından bildirim iznini açman gerekiyor.</p>}
      <p className="text-sm text-muted-foreground">Son başvuru tarihinden 7 gün ve 1 gün önce hatırlatılır. Hatırlatmalar uygulamayı açtığında gösterilir.</p>
    </div>
  );
}
