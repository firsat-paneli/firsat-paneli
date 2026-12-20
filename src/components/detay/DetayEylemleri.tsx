"use client";
import { useState } from "react";
import { CalendarPlus, Flag, Share2 } from "lucide-react";
import { Pencere } from "@/components/tasarim/Pencere";
import { toast } from "sonner";
import { createClient } from "@/lib/supabase/client";
import { profilSatiriGarantile } from "@/lib/kullanici";
import { googleTakvimLinki, icsIndir, takvimeEklenebilirMi } from "@/lib/takvim";
import { sonTarihYazisi } from "@/lib/yardimcilar";
import type { Firsat } from "@/lib/tipler";

/** Paylaş, takvime ekle ve hata bildir düğmeleri. */
export function DetayEylemleri({ firsat }: { firsat: Firsat }) {
  const [takvim, setTakvim] = useState(false);
  const [bildir, setBildir] = useState(false);

  async function paylas() {
    const url = `${window.location.origin}/firsat/${firsat.id}`;
    const metin = `${firsat.baslik}${firsat.son_basvuru_tarihi ? ` (${sonTarihYazisi(firsat.son_basvuru_tarihi)})` : ""}`;
    if (navigator.share) {
      try { await navigator.share({ title: firsat.baslik, text: metin, url }); } catch { /* vazgeçildi */ }
      return;
    }
    window.open(`https://wa.me/?text=${encodeURIComponent(`${metin}\n${url}`)}`, "_blank", "noopener");
  }

  async function linkiKopyala() {
    await navigator.clipboard.writeText(`${window.location.origin}/firsat/${firsat.id}`);
    toast.success("Bağlantı kopyalandı");
  }

  return (
    <div className="mt-5 flex flex-wrap gap-2">
      <button type="button" className="cip" onClick={paylas}><Share2 className="size-4" aria-hidden />Paylaş</button>
      <button type="button" className="cip" onClick={linkiKopyala}>Bağlantıyı kopyala</button>
      {takvimeEklenebilirMi(firsat) && (
        <button type="button" className="cip" onClick={() => setTakvim(true)} aria-haspopup="dialog"><CalendarPlus className="size-4" aria-hidden />Takvime ekle</button>
      )}
      <button type="button" className="cip" onClick={() => setBildir(true)} aria-haspopup="dialog"><Flag className="size-4" aria-hidden />Hata bildir</button>

      {takvim && (
        <Pencere baslik="Takvime ekle" kapat={() => setTakvim(false)}>
          <p className="text-sm text-[var(--ikincil)]">Son başvuru{firsat.etkinlik_tarihi ? " ve sınav/etkinlik günü" : ""} takvimine eklenir. Telefon bildirimi takvim uygulamandan gelir; 7 gün ve 1 gün önce hatırlatılır.</p>
          <div className="mt-4 grid gap-2">
            <a href={googleTakvimLinki(firsat, window.location.origin) ?? "#"} target="_blank" rel="noopener noreferrer"
              className="btn-vurgu flex h-12 items-center justify-center rounded-[14px] font-semibold" onClick={() => setTakvim(false)}>Google Takvim</a>
            <button type="button" className="cam h-12 rounded-[14px] font-semibold"
              onClick={() => { icsIndir([firsat], "firsat.ics"); setTakvim(false); }}>Apple / Outlook (.ics dosyası)</button>
          </div>
        </Pencere>
      )}
      {bildir && <BildirimFormu firsatId={firsat.id} kapat={() => setBildir(false)} />}
    </div>
  );
}

const NEDENLER = [
  { deger: "suresi_gecmis", etiket: "Süresi geçmiş / başvurular kapanmış" },
  { deger: "yanlis_bilgi", etiket: "Tarih, şart ya da bilgi yanlış" },
  { deger: "link_calismiyor", etiket: "Bağlantı çalışmıyor" },
  { deger: "uygunsuz", etiket: "Öğrenciler için bir fırsat değil" },
  { deger: "diger", etiket: "Diğer" },
];

function BildirimFormu({ firsatId, kapat }: { firsatId: string; kapat: () => void }) {
  const [neden, setNeden] = useState("yanlis_bilgi");
  const [aciklama, setAciklama] = useState("");
  const [gonderiliyor, setGonderiliyor] = useState(false);

  async function gonder(e: React.FormEvent) {
    e.preventDefault();
    setGonderiliyor(true);
    try {
      await profilSatiriGarantile();
      const { error } = await createClient().from("ilan_bildirimleri").insert({ firsat_id: firsatId, neden, aciklama: aciklama.trim() || null });
      if (error) throw error;
      toast.success("Teşekkürler, ilanı kontrol edeceğiz");
      kapat();
    } catch (err) {
      const m = err instanceof Error ? err.message : String(err);
      toast.error(/ilan_bildirimleri/.test(m) ? "Bildirim şu an alınamıyor" : "Gönderilemedi: " + m);
    } finally {
      setGonderiliyor(false);
    }
  }

  return (
    <Pencere baslik="Bu ilanda hata mı var?" kapat={kapat}>
      <form onSubmit={gonder}>
        <fieldset className="space-y-2">
          <legend className="sr-only">Neden</legend>
          {NEDENLER.map((n) => (
            <label key={n.deger} className="cam flex cursor-pointer items-center gap-3 rounded-[12px] px-3 py-2.5 text-[15px]">
              <input type="radio" name="neden" value={n.deger} checked={neden === n.deger} onChange={() => setNeden(n.deger)} className="accent-[var(--vurgu)]" />
              {n.etiket}
            </label>
          ))}
        </fieldset>
        <label htmlFor="bildirim-aciklama" className="mt-4 block text-sm font-medium">Açıklama (isteğe bağlı)</label>
        <textarea id="bildirim-aciklama" value={aciklama} onChange={(e) => setAciklama(e.target.value)} maxLength={1000} rows={3}
          placeholder="Örn. son başvuru 15 Ocak'a uzatıldı" className="mt-1 w-full rounded-[12px] border border-[var(--cizgi)] bg-white/70 p-3 text-[15px] outline-none focus:border-[var(--vurgu)]" />
        <button type="submit" disabled={gonderiliyor} className="btn-vurgu mt-4 h-12 w-full rounded-[14px] font-semibold disabled:opacity-60">
          {gonderiliyor ? "Gönderiliyor…" : "Gönder"}
        </button>
      </form>
    </Pencere>
  );
}
