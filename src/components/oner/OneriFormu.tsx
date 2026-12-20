"use client";
import { useState } from "react";
import Link from "next/link";
import { toast } from "sonner";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { createClient } from "@/lib/supabase/client";
import { profilSatiriGarantile } from "@/lib/kullanici";
import { TURLER } from "@/lib/secenekler";
import type { FirsatTuru } from "@/lib/tipler";

const alan = "h-11 rounded-[12px] border-[var(--cizgi)] bg-white/70";

export function OneriFormu() {
  const [d, setD] = useState({ baslik: "", tur: "etkinlik" as FirsatTuru, kurum: "", link: "", son: "", gun: "", yer: "", aciklama: "", iletisim: "" });
  const [gonderiliyor, setGonderiliyor] = useState(false);
  const [bitti, setBitti] = useState(false);
  const yaz = (k: keyof typeof d) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => setD({ ...d, [k]: e.target.value });

  async function gonder(e: React.FormEvent) {
    e.preventDefault();
    if (!/^https?:\/\/\S+\.\S+/.test(d.link.trim())) { toast.error("Bağlantı https:// ile başlamalı"); return; }
    setGonderiliyor(true);
    try {
      await profilSatiriGarantile();
      const { error } = await createClient().from("ilan_onerileri").insert({
        baslik: d.baslik.trim(), tur: d.tur, kurum: d.kurum.trim() || null, link: d.link.trim(),
        son_basvuru_tarihi: d.son || null, etkinlik_tarihi: d.gun || null, yer: d.yer.trim() || null,
        aciklama: d.aciklama.trim() || null, iletisim: d.iletisim.trim() || null,
      });
      if (error) throw error;
      setBitti(true);
    } catch (err) {
      const m = err instanceof Error ? err.message : String(err);
      toast.error(/ilan_onerileri/.test(m) ? "Öneriler şu an alınamıyor" : "Gönderilemedi: " + m);
    } finally {
      setGonderiliyor(false);
    }
  }

  if (bitti) {
    return (
      <div className="cam rounded-[20px] p-6 text-center">
        <h2 className="text-lg font-semibold">Teşekkürler!</h2>
        <p className="mt-1 text-[15px] text-[var(--ikincil)]">Önerin kontrol edildikten sonra Fırsatlar sayfasında görünecek.</p>
        <div className="mt-4 flex justify-center gap-2">
          <button type="button" className="cip" onClick={() => { setBitti(false); setD({ ...d, baslik: "", link: "", son: "", gun: "", aciklama: "" }); }}>Bir tane daha öner</button>
          <Link href="/firsatlar" className="btn-vurgu inline-flex h-10 items-center rounded-[12px] px-4 font-semibold">Fırsatlara dön</Link>
        </div>
      </div>
    );
  }

  return (
    <form onSubmit={gonder} className="cam space-y-4 rounded-[20px] p-5 md:p-6">
      <div className="space-y-1">
        <Label htmlFor="o-baslik">Başlık *</Label>
        <Input id="o-baslik" required minLength={5} maxLength={140} value={d.baslik} onChange={yaz("baslik")} placeholder="Örn. IEEE BANÜ Yapay Zekâ Atölyesi" className={alan} />
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-1">
          <Label htmlFor="o-tur">Tür *</Label>
          <select id="o-tur" value={d.tur} onChange={yaz("tur")} className={`${alan} w-full border px-3 text-[15px]`}>
            {TURLER.map((t) => <option key={t.deger} value={t.deger}>{t.etiket}</option>)}
          </select>
        </div>
        <div className="space-y-1">
          <Label htmlFor="o-kurum">Kulüp / kurum</Label>
          <Input id="o-kurum" maxLength={140} value={d.kurum} onChange={yaz("kurum")} placeholder="Örn. BANÜ Bilişim Kulübü" className={alan} />
        </div>
      </div>
      <div className="space-y-1">
        <Label htmlFor="o-link">İlan ya da başvuru bağlantısı *</Label>
        <Input id="o-link" type="url" required value={d.link} onChange={yaz("link")} placeholder="https://" className={alan} />
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-1">
          <Label htmlFor="o-son">Son başvuru</Label>
          <Input id="o-son" type="date" value={d.son} onChange={yaz("son")} className={alan} />
        </div>
        <div className="space-y-1">
          <Label htmlFor="o-gun">Etkinlik / sınav günü</Label>
          <Input id="o-gun" type="date" value={d.gun} onChange={yaz("gun")} className={alan} />
        </div>
      </div>
      <div className="space-y-1">
        <Label htmlFor="o-yer">Yer</Label>
        <Input id="o-yer" maxLength={140} value={d.yer} onChange={yaz("yer")} placeholder="Örn. Mühendislik Fakültesi Konferans Salonu ya da Online" className={alan} />
      </div>
      <div className="space-y-1">
        <Label htmlFor="o-aciklama">Kısa açıklama</Label>
        <textarea id="o-aciklama" rows={3} maxLength={1000} value={d.aciklama} onChange={yaz("aciklama")} placeholder="Kimler katılabilir, şartlar neler?"
          className="w-full rounded-[12px] border border-[var(--cizgi)] bg-white/70 p-3 text-[15px] outline-none focus:border-[var(--vurgu)]" />
      </div>
      <div className="space-y-1">
        <Label htmlFor="o-iletisim">İletişim (isteğe bağlı)</Label>
        <Input id="o-iletisim" maxLength={140} value={d.iletisim} onChange={yaz("iletisim")} placeholder="Soru olursa sana nasıl ulaşalım? (Instagram, e-posta)" className={alan} />
      </div>
      <button type="submit" disabled={gonderiliyor} className="btn-vurgu h-12 w-full rounded-[14px] font-semibold disabled:opacity-60">
        {gonderiliyor ? "Gönderiliyor…" : "Öneriyi gönder"}
      </button>
    </form>
  );
}
