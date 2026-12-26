"use client";
import { useState } from "react";
import { toast } from "sonner";
import { Switch } from "@/components/ui/switch";
import { depo, useDepo } from "@/lib/depo";
import { izinIste } from "@/lib/hatirlatma";
import { uygulamaMi } from "@/lib/site";

export function HatirlatmaAyari() {
  const { hatirlatma, haftalik } = useDepo();
  const [bekliyor, setBekliyor] = useState(false);

  async function degistir(acik: boolean, ne: "hatirlatma" | "haftalik" = "hatirlatma") {
    if (acik) {
      setBekliyor(true);
      const izin = await izinIste().catch(() => false);
      setBekliyor(false);
      if (!izin) { toast.error(uygulamaMi() ? "Telefon ayarlarından bildirim iznini aç" : "Tarayıcı bildirime izin vermedi"); return; }
    }
    depo.guncelle((d) => ({ ...d, [ne]: acik }));
  }

  return (
    <div>
      <label className="flex items-center justify-between gap-4">
        <span>
          <span className="block text-[15px] font-semibold">Hatırlatmalar</span>
          <span className="block text-[13px] text-[var(--ikincil)]">Kaydettiğin ilanlar için: son tarihten 7 gün ve 1 gün önce{uygulamaMi() && ", başvurunun açıldığı gün, sınav ya da etkinlikten 1 gün önce"}.</span>
        </span>
        <Switch checked={hatirlatma} disabled={bekliyor} onCheckedChange={(v) => void degistir(v)} aria-label="Hatırlatmalar" />
      </label>
      {uygulamaMi() && (
        <label className="mt-4 flex items-center justify-between gap-4 border-t border-slate-900/5 pt-4">
          <span>
            <span className="block text-[15px] font-semibold">Haftalık özet</span>
            <span className="block text-[13px] text-[var(--ikincil)]">Pazartesi sabahı, o hafta sana uyan kaç başvurunun biteceği.</span>
          </span>
          <Switch checked={haftalik} disabled={bekliyor} onCheckedChange={(v) => void degistir(v, "haftalik")} aria-label="Haftalık özet" />
        </label>
      )}
      {!uygulamaMi() && <p className="mt-3 text-[13px] text-[var(--ikincil)]">Tarayıcıda hatırlatma yalnızca site açıkken görünür. Her zaman bildirim almak için kaydettiklerini takvimine aktar.</p>}
    </div>
  );
}
