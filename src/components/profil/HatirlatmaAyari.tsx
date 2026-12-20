"use client";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { createClient } from "@/lib/supabase/client";
import { profilSatiriGarantile } from "@/lib/kullanici";
import { bildirimIzniIste, useBildirimIzni } from "@/lib/useBildirimIzni";
import { pushAboneligiSil, pushAboneOl, pushKullanilabilir } from "@/lib/push";

type Tercih = "eposta" | "tarayici" | "kapali";

export function HatirlatmaAyari({ tercih }: { tercih: Tercih }) {
  const izin = useBildirimIzni();
  const [secim, setSecim] = useState<Tercih>(tercih);
  const [epostaVar, setEpostaVar] = useState(false);
  const [push, setPush] = useState(false);

  useEffect(() => {
    createClient().auth.getUser().then(({ data }) => setEpostaVar(data.user?.is_anonymous === false && !!data.user.email));
    // eslint-disable-next-line react-hooks/set-state-in-effect -- tarayıcı özelliği yalnızca istemcide bilinir
    setPush(pushKullanilabilir());
    // Tercih tarayıcıysa aboneliği tazele (yeni cihaz ya da süresi dolmuş abonelik)
    if (tercih === "tarayici" && pushKullanilabilir() && Notification.permission === "granted") pushAboneOl();
  }, [tercih]);

  async function yaz(deger: Tercih) {
    if (deger === "tarayici" && izin !== "granted") {
      if ((await bildirimIzniIste()) !== "granted") { toast.error("Tarayıcı bildirim iznini vermedi"); return; }
    }
    const onceki = secim;
    setSecim(deger);
    const id = await profilSatiriGarantile();
    const { error } = await createClient().from("profiller").update({ hatirlatma_tercihi: deger }).eq("id", id);
    if (error) { setSecim(onceki); toast.error("Kaydedilemedi: " + error.message); return; }
    if (deger === "tarayici") await pushAboneOl();
    else await pushAboneligiSil();
  }

  const secenekler: { deger: Tercih; etiket: string; aciklama: string; kapali?: boolean }[] = [
    { deger: "eposta", etiket: "E-posta", aciklama: epostaVar ? "Telefonda da çalışır, uygulama kapalıyken bile gelir." : "Önce yukarıdan hesabını e-postana bağla.", kapali: !epostaVar },
    { deger: "tarayici", etiket: "Tarayıcı bildirimi", aciklama: izin === "desteklenmiyor" ? "Bu tarayıcı bildirimleri desteklemiyor." : push ? "Site kapalıyken de gelir. iPhone'da önce siteyi ana ekrana ekle." : "Yalnızca site açıkken çalışır.", kapali: izin === "desteklenmiyor" },
    { deger: "kapali", etiket: "Kapalı", aciklama: "Hatırlatma gönderilmez." },
  ];

  return (
    <div className="space-y-2">
      <fieldset className="space-y-2">
        <legend className="mb-1 text-sm text-[var(--ikincil)]">Kaydettiğin ilanların son tarihinden 7 gün ve 1 gün önce hatırlatılır.</legend>
        {secenekler.map((s) => (
          <label key={s.deger} className={`cam flex items-start gap-3 rounded-[14px] px-4 py-3 ${s.kapali ? "opacity-55" : "cursor-pointer"}`}>
            <input type="radio" name="hatirlatma" className="mt-1 accent-[var(--vurgu)]" checked={secim === s.deger} disabled={s.kapali} onChange={() => yaz(s.deger)} />
            <span>
              <span className="block text-[15px] font-semibold">{s.etiket}</span>
              <span className="block text-[13px] text-[var(--ikincil)]">{s.aciklama}</span>
            </span>
          </label>
        ))}
      </fieldset>
      {izin === "denied" && secim === "tarayici" && <p className="text-sm text-orange-600">Tarayıcı ayarlarından bildirim iznini açman gerekiyor.</p>}
      <p className="text-[13px] text-[var(--ikincil)]">İstersen kaydettiklerini takvim uygulamana da ekleyebilirsin (Kaydettiklerim → Takvime aktar).</p>
    </div>
  );
}
