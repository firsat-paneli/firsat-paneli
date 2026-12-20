"use client";
import { useState } from "react";
import Link from "next/link";
import { toast } from "sonner";
import { Bolum, BosDurum } from "@/components/tasarim/Sayfa";
import { createClient } from "@/lib/supabase/client";
import { TUR_ETIKET, tarihYaz } from "@/lib/yardimcilar";
import type { FirsatTuru } from "@/lib/tipler";

export type Oneri = {
  id: string; baslik: string; tur: FirsatTuru; kurum: string | null; universite: string | null; link: string;
  son_basvuru_tarihi: string | null; etkinlik_tarihi: string | null; yer: string | null; aciklama: string | null; iletisim: string | null; olusturma: string;
};
export type Bildirim = {
  id: string; firsat_id: string; neden: string; aciklama: string | null; olusturma: string;
  firsatlar: { id: string; baslik: string; son_basvuru_tarihi: string | null } | null;
};

const NEDEN: Record<string, string> = {
  suresi_gecmis: "Süresi geçmiş", yanlis_bilgi: "Bilgi yanlış", link_calismiyor: "Bağlantı çalışmıyor", uygunsuz: "Fırsat değil", diger: "Diğer",
};

const bugun = () => new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Istanbul" }).format(new Date());
const dun = () => { const d = new Date(`${bugun()}T12:00:00Z`); d.setUTCDate(d.getUTCDate() - 1); return d.toISOString().slice(0, 10); };

export function YonetimIstemci({ oneriler: ilkOneriler, bildirimler: ilkBildirimler }: { oneriler: Oneri[]; bildirimler: Bildirim[] }) {
  const [oneriler, setOneriler] = useState(ilkOneriler);
  const [bildirimler, setBildirimler] = useState(ilkBildirimler);
  const [mesgul, setMesgul] = useState<string | null>(null);
  const sb = createClient();

  async function onayla(o: Oneri) {
    setMesgul(o.id);
    const satir = {
      baslik: o.baslik, tur: o.tur, kurum: o.kurum, aciklama: o.aciklama, detay_linki: o.link, basvuru_linki: o.link,
      son_basvuru_tarihi: o.son_basvuru_tarihi, etkinlik_tarihi: o.etkinlik_tarihi, yer: o.yer, universite: o.universite || "tumu",
      uygun_bolumler: [], uygun_siniflar: [], kaynak_id: "oneri", son_kontrol_tarihi: bugun(), kaynak_url: o.link, otomatik: false,
    };
    let { error } = await sb.from("firsatlar").insert(satir);
    if (error && /kaynak_id|foreign key/.test(error.message)) ({ error } = await sb.from("firsatlar").insert({ ...satir, kaynak_id: null }));
    if (!error) ({ error } = await sb.from("ilan_onerileri").update({ durum: "onaylandi" }).eq("id", o.id));
    setMesgul(null);
    if (error) { toast.error(/duplicate|tekil|unique/.test(error.message) ? "Bu bağlantıyla bir ilan zaten var" : "Yayınlanamadı: " + error.message); return; }
    toast.success("Yayınlandı");
    setOneriler((l) => l.filter((x) => x.id !== o.id));
  }

  async function reddet(o: Oneri) {
    setMesgul(o.id);
    const { error } = await sb.from("ilan_onerileri").update({ durum: "reddedildi" }).eq("id", o.id);
    setMesgul(null);
    if (error) { toast.error(error.message); return; }
    setOneriler((l) => l.filter((x) => x.id !== o.id));
  }

  async function bildirimiKapat(b: Bildirim, durum: "incelendi" | "duzeltildi", suresiGecti = false) {
    setMesgul(b.id);
    let error = null;
    if (suresiGecti) ({ error } = await sb.from("firsatlar").update({ son_basvuru_tarihi: dun(), otomatik: false }).eq("id", b.firsat_id));
    if (!error) ({ error } = await sb.from("ilan_bildirimleri").update({ durum }).eq("id", b.id));
    setMesgul(null);
    if (error) { toast.error(error.message); return; }
    toast.success(suresiGecti ? "İlan süresi geçmiş olarak işaretlendi" : "Kaydedildi");
    setBildirimler((l) => l.filter((x) => x.id !== b.id));
  }

  return (
    <>
      <Bolum baslik={`Bekleyen öneriler (${oneriler.length})`} className="mt-0">
        {oneriler.length ? (
          <ul className="space-y-3">
            {oneriler.map((o) => (
              <li key={o.id} className="cam rounded-[20px] p-4">
                <div className="text-xs font-medium text-[var(--ikincil)]">{TUR_ETIKET[o.tur]}{o.kurum && ` · ${o.kurum}`}</div>
                <div className="mt-0.5 font-semibold">{o.baslik}</div>
                <div className="mt-1 text-sm text-[var(--ikincil)]">
                  {[o.son_basvuru_tarihi && `Son başvuru: ${tarihYaz(o.son_basvuru_tarihi)}`, o.etkinlik_tarihi && `Gün: ${tarihYaz(o.etkinlik_tarihi)}`, o.yer].filter(Boolean).join(" · ")}
                </div>
                {o.aciklama && <p className="mt-2 text-sm">{o.aciklama}</p>}
                <a href={o.link} target="_blank" rel="noopener noreferrer" className="mt-2 block truncate text-sm font-medium text-[var(--vurgu)]">{o.link}</a>
                {o.iletisim && <p className="mt-1 text-xs text-[var(--soluk)]">İletişim: {o.iletisim}</p>}
                <div className="mt-3 flex gap-2">
                  <button type="button" disabled={mesgul === o.id} onClick={() => onayla(o)} className="btn-vurgu h-10 rounded-[12px] px-4 text-sm font-semibold disabled:opacity-60">Yayınla</button>
                  <button type="button" disabled={mesgul === o.id} onClick={() => reddet(o)} className="cip h-10">Reddet</button>
                </div>
              </li>
            ))}
          </ul>
        ) : <BosDurum baslik="Bekleyen öneri yok" />}
      </Bolum>

      <Bolum baslik={`Hata bildirimleri (${bildirimler.length})`}>
        {bildirimler.length ? (
          <ul className="space-y-3">
            {bildirimler.map((b) => (
              <li key={b.id} className="cam rounded-[20px] p-4">
                <div className="text-xs font-semibold text-[var(--turuncu)]">{NEDEN[b.neden] ?? b.neden}</div>
                {b.firsatlar
                  ? <Link href={`/firsat/${b.firsat_id}`} className="mt-0.5 block font-semibold hover:text-[var(--vurgu)]">{b.firsatlar.baslik}</Link>
                  : <div className="mt-0.5 font-semibold">Silinmiş ilan</div>}
                {b.aciklama && <p className="mt-1 text-sm">{b.aciklama}</p>}
                <div className="mt-3 flex flex-wrap gap-2">
                  {b.neden === "suresi_gecmis" && b.firsatlar && (
                    <button type="button" disabled={mesgul === b.id} onClick={() => bildirimiKapat(b, "duzeltildi", true)} className="btn-vurgu h-10 rounded-[12px] px-4 text-sm font-semibold disabled:opacity-60">Süresi geçti olarak işaretle</button>
                  )}
                  <button type="button" disabled={mesgul === b.id} onClick={() => bildirimiKapat(b, "duzeltildi")} className="cip h-10">Düzeltildi</button>
                  <button type="button" disabled={mesgul === b.id} onClick={() => bildirimiKapat(b, "incelendi")} className="cip h-10">Sorun yok</button>
                </div>
              </li>
            ))}
          </ul>
        ) : <BosDurum baslik="Açık bildirim yok" />}
      </Bolum>
    </>
  );
}
