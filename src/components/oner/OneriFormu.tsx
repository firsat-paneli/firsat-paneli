"use client";
import { useState } from "react";
import Link from "next/link";
import { Sparkles } from "lucide-react";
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
  // "YZ ile doldur": yapıştırılan ilan metninden boş alanlar doldurulur, kullanıcı kontrol edip gönderir
  const [kaynak, setKaynak] = useState("");
  const [okunuyor, setOkunuyor] = useState(false);
  const [yzNot, setYzNot] = useState<string | null>(null);
  const [turElle, setTurElle] = useState(false);
  const yaz = (k: keyof typeof d) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => setD({ ...d, [k]: e.target.value });

  async function yzDoldur() {
    if (kaynak.trim().length < 40) { toast.error("Duyurunun tamamını yapıştır (en az birkaç cümle)"); return; }
    setOkunuyor(true);
    setYzNot(null);
    try {
      const yanit = await fetch("/api/yz-oner", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ metin: kaynak, link: d.link }),
      });
      const j = await yanit.json();
      if (!yanit.ok) { toast.error(j.hata ?? "Yapay zekâ yanıt vermedi"); return; }
      const yeni = {
        ...d,
        baslik: d.baslik || j.baslik || "",
        tur: !turElle && j.tur ? (j.tur as FirsatTuru) : d.tur,
        son: d.son || j.son_basvuru_tarihi || "",
        gun: d.gun || j.etkinlik_tarihi || "",
        yer: d.yer || j.yer || (j.online === true ? "Online" : j.sehir) || "",
        aciklama: d.aciklama || j.aciklama || "",
      };
      const doldurulan = (["baslik", "tur", "son", "gun", "yer", "aciklama"] as const).filter((k) => yeni[k] !== d[k]).length;
      setD(yeni);
      if (j.ilgili === false) toast.info("Bu metin bir öğrenci fırsatına benzemiyor; yine de gönderebilirsin.");
      setYzNot(!doldurulan ? "Doldurulacak boş alan kalmadı."
        : j.guven === "dusuk" ? `${doldurulan} alan dolduruldu ama metin belirsiz; göndermeden mutlaka kontrol et.`
        : `${doldurulan} alan yapay zekâyla dolduruldu; göndermeden kontrol et.`);
    } catch {
      toast.error("Yapay zekâya ulaşılamadı; formu elle doldurabilirsin.");
    } finally {
      setOkunuyor(false);
    }
  }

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
          <button type="button" className="cip" onClick={() => { setBitti(false); setD({ ...d, baslik: "", link: "", son: "", gun: "", aciklama: "" }); setKaynak(""); setYzNot(null); setTurElle(false); }}>Bir tane daha öner</button>
          <Link href="/firsatlar" className="btn-vurgu inline-flex h-10 items-center rounded-[12px] px-4 font-semibold">Fırsatlara dön</Link>
        </div>
      </div>
    );
  }

  return (
    <form onSubmit={gonder} className="cam space-y-4 rounded-[20px] p-5 md:p-6">
      <div className="space-y-1">
        <Label htmlFor="o-metin">İlan metni (isteğe bağlı)</Label>
        <textarea id="o-metin" rows={4} maxLength={8000} value={kaynak} onChange={(e) => setKaynak(e.target.value)}
          placeholder="Duyuruyu buraya yapıştır; başlık, tür, tarihler ve yer yapay zekâyla dolsun."
          className="w-full rounded-[12px] border border-[var(--cizgi)] bg-white/70 p-3 text-[15px] outline-none focus:border-[var(--vurgu)]" />
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 pt-1">
          <button type="button" onClick={yzDoldur} disabled={okunuyor} className="cip disabled:opacity-60">
            <Sparkles className="size-4" aria-hidden />{okunuyor ? "Okunuyor…" : "YZ ile doldur"}
          </button>
          {yzNot && <p className="text-[13px] text-[var(--soluk)]" aria-live="polite">{yzNot}</p>}
        </div>
      </div>
      <div className="space-y-1">
        <Label htmlFor="o-baslik">Başlık *</Label>
        <Input id="o-baslik" required minLength={5} maxLength={140} value={d.baslik} onChange={yaz("baslik")} placeholder="Örn. IEEE BANÜ Yapay Zekâ Atölyesi" className={alan} />
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-1">
          <Label htmlFor="o-tur">Tür *</Label>
          <select id="o-tur" value={d.tur} onChange={(e) => { setTurElle(true); yaz("tur")(e); }} className={`${alan} w-full border px-3 text-[15px]`}>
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
