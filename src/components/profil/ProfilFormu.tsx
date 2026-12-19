"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { createClient } from "@/lib/supabase/client";
import { kullaniciGarantile } from "@/lib/kullanici";
import { ALANLAR, DILLER, SEHIRLER, SEVIYELER, SINIFLAR, TURLER, UNIVERSITELER } from "@/lib/secenekler";
import type { CefrSeviye, FirsatTuru, Profil } from "@/lib/tipler";
import { cn } from "@/lib/utils";

const YOK = "yok";

export function ProfilFormu({ baslangic, mod }: { baslangic: Profil | null; mod: "olustur" | "duzenle" }) {
  const router = useRouter();
  const [ad, setAd] = useState(baslangic?.ad ?? "");
  const [universite, setUniversite] = useState(baslangic?.universite ?? "BANÜ");
  const [bolum, setBolum] = useState(baslangic?.bolum ?? "");
  const [sinif, setSinif] = useState(baslangic?.sinif == null ? "hazirlik" : String(baslangic.sinif));
  const [sehir, setSehir] = useState(baslangic?.sehir ?? "Bandırma");
  const [ilgi, setIlgi] = useState<FirsatTuru[]>(baslangic?.ilgi_alanlari ?? []);
  const [dil, setDil] = useState(baslangic?.dil ?? YOK);
  const [seviye, setSeviye] = useState<string>(baslangic?.dil_seviyesi ?? "");
  const [kaydediliyor, setKaydediliyor] = useState(false);

  function ilgiDegistir(t: FirsatTuru) {
    setIlgi((x) => (x.includes(t) ? x.filter((y) => y !== t) : [...x, t]));
  }

  async function kaydet(e: React.FormEvent) {
    e.preventDefault();
    setKaydediliyor(true);
    try {
      const user = await kullaniciGarantile();
      const supabase = createClient();
      const { error } = await supabase.from("profiller").upsert(
        {
          id: user.id,
          ad: ad || null,
          universite,
          bolum: bolum || null,
          sinif: sinif === "hazirlik" ? null : Number(sinif),
          sehir,
          ilgi_alanlari: ilgi,
          dil: dil === YOK ? null : dil,
          dil_seviyesi: dil === YOK || !seviye ? null : (seviye as CefrSeviye),
        },
        { onConflict: "id" }
      );
      if (error) throw error;
      toast.success("Profil kaydedildi");
      if (mod === "olustur") router.push("/");
      router.refresh();
    } catch (err) {
      toast.error("Kaydedilemedi: " + (err instanceof Error ? err.message : String(err)));
    } finally {
      setKaydediliyor(false);
    }
  }

  function atla() {
    document.cookie = "profil_atlandi=1; path=/; max-age=31536000";
    router.push("/");
  }

  return (
    <form onSubmit={kaydet} className="space-y-4">
      <div className="space-y-1">
        <Label htmlFor="ad">Ad</Label>
        <Input id="ad" value={ad} onChange={(e) => setAd(e.target.value)} />
      </div>
      <Secim etiket="Üniversite" deger={universite} degistir={setUniversite} secenekler={UNIVERSITELER} />
      <Secim etiket="Bölümünün alanı" deger={bolum} degistir={setBolum} secenekler={ALANLAR.map((a) => ({ deger: a, etiket: a }))} />
      <Secim etiket="Sınıf" deger={sinif} degistir={setSinif} secenekler={SINIFLAR.map((s) => ({ deger: s.deger == null ? "hazirlik" : String(s.deger), etiket: s.etiket }))} />
      <Secim etiket="Şehir" deger={sehir} degistir={setSehir} secenekler={SEHIRLER.map((s) => ({ deger: s, etiket: s }))} />
      <div className="space-y-1">
        <Label>İlgi alanları</Label>
        <div className="flex flex-wrap gap-2">
          {TURLER.map((t) => (
            <button key={t.deger} type="button" onClick={() => ilgiDegistir(t.deger)}
              className={cn("rounded-full border px-3 py-1 text-sm", ilgi.includes(t.deger) && "bg-primary text-primary-foreground")}>
              {t.etiket}
            </button>
          ))}
        </div>
      </div>
      <Secim etiket="Dil" deger={dil} degistir={setDil} secenekler={[{ deger: YOK, etiket: "Yok" }, ...DILLER.map((d) => ({ deger: d, etiket: d }))]} />
      {dil !== YOK && (
        <Secim etiket="Dil seviyesi" deger={seviye} degistir={setSeviye} secenekler={SEVIYELER.map((s) => ({ deger: s, etiket: s }))} />
      )}
      <Button type="submit" className="w-full" disabled={kaydediliyor}>
        {kaydediliyor ? "Kaydediliyor…" : mod === "olustur" ? "Başla" : "Kaydet"}
      </Button>
      {mod === "olustur" && (
        <button type="button" onClick={atla} className="block w-full text-center text-sm text-muted-foreground underline">
          Şimdilik atla
        </button>
      )}
    </form>
  );
}

function Secim({ etiket, deger, degistir, secenekler }: {
  etiket: string; deger: string; degistir: (v: string) => void; secenekler: { deger: string; etiket: string }[];
}) {
  return (
    <div className="space-y-1">
      <Label>{etiket}</Label>
      <Select value={deger || undefined} onValueChange={degistir}>
        <SelectTrigger className="w-full"><SelectValue placeholder="Seç" /></SelectTrigger>
        <SelectContent>
          {secenekler.map((s) => <SelectItem key={s.deger} value={s.deger}>{s.etiket}</SelectItem>)}
        </SelectContent>
      </Select>
    </div>
  );
}
