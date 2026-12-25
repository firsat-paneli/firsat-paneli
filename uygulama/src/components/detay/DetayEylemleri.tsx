"use client";
import { useState } from "react";
import { CalendarPlus, EyeOff, Eye, Share2 } from "lucide-react";
import { Pencere } from "@/components/tasarim/Pencere";
import { toast } from "sonner";
import { depo, useDepo } from "@/lib/depo";
import { paylas } from "@/lib/cihaz";
import { paylasimAdresi } from "@/lib/site";
import { googleTakvimLinki, icsIndir, takvimeEklenebilirMi } from "@/lib/takvim";
import { sonTarihYazisi } from "@/lib/yardimcilar";
import type { Firsat } from "@/lib/tipler";

/** Paylaş ve takvime ekle düğmeleri. */
export function DetayEylemleri({ firsat }: { firsat: Firsat }) {
  const gizli = useDepo().gizli.includes(firsat.id);
  const [takvim, setTakvim] = useState(false);

  async function gonder() {
    const text = `${firsat.baslik}${firsat.son_basvuru_tarihi ? ` (${sonTarihYazisi(firsat.son_basvuru_tarihi)})` : ""}`;
    if (await paylas({ title: firsat.baslik, text, url: paylasimAdresi(firsat.id) }) === "kopyalandi") toast.success("Bağlantı kopyalandı");
  }

  function gizle() {
    if (gizli) { depo.goster(firsat.id); toast("İlan yeniden listelerde"); return; }
    if (!depo.gizle(firsat.id)) { toast.error("Cihazda yer açılamadığı için gizlenemedi"); return; }
    toast("Bu ilanı listelerde göstermeyeceğiz", { action: { label: "Geri al", onClick: () => depo.goster(firsat.id) } });
  }

  return (
    <div className="mt-5 flex flex-wrap gap-2">
      <button type="button" className="cip" onClick={gonder}><Share2 className="size-4" aria-hidden />Paylaş</button>
      {takvimeEklenebilirMi(firsat) && (
        <button type="button" className="cip" onClick={() => setTakvim(true)} aria-haspopup="dialog"><CalendarPlus className="size-4" aria-hidden />Takvime ekle</button>
      )}
      <button type="button" className="cip" onClick={gizle}>{gizli ? <><Eye className="size-4" aria-hidden />Yeniden göster</> : <><EyeOff className="size-4" aria-hidden />İlgilenmiyorum</>}</button>

      {takvim && (
        <Pencere baslik="Takvime ekle" kapat={() => setTakvim(false)}>
          <p className="text-sm text-[var(--ikincil)]">Son başvuru{firsat.etkinlik_tarihi ? " ve sınav/etkinlik günü" : ""} takvimine eklenir. Telefon bildirimi takvim uygulamandan gelir; 7 gün ve 1 gün önce hatırlatılır.</p>
          <div className="mt-4 grid gap-2">
            <a href={googleTakvimLinki(firsat) ?? "#"} target="_blank" rel="noopener noreferrer"
              className="btn-vurgu flex h-12 items-center justify-center rounded-[14px] font-semibold" onClick={() => setTakvim(false)}>Google Takvim</a>
            <button type="button" className="cam h-12 rounded-[14px] font-semibold"
              onClick={() => { icsIndir([firsat], "firsat.ics"); setTakvim(false); }}>Apple / Outlook (.ics dosyası)</button>
          </div>
        </Pencere>
      )}
    </div>
  );
}

