"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { depo } from "@/lib/depo";
import { ALANLAR, DILLER, SEHIRLER, SEVIYELER, SINIFLAR, TURLER, UNIVERSITELER, universiteSehri } from "@/lib/secenekler";
import type { CefrSeviye, FirsatTuru, OgrenimDurumu, Profil } from "@/lib/tipler";
import { SEVIYE_ETIKET, SEVIYE_SIRASI } from "@/lib/seviye";
import { AranabilirSecim } from "./AranabilirSecim";

const ILGI_TURLERI = TURLER;

const YOK = "yok";

export function ProfilFormu({ baslangic, mod, sonra }: { baslangic: Profil | null; mod: "olustur" | "duzenle"; sonra?: string }) {
  const router = useRouter();
  const donus = sonra ?? "/";
  const [ad, setAd] = useState(baslangic?.ad ?? "");
  const [universite, setUniversite] = useState(baslangic?.universite ?? "");
  const [bolum, setBolum] = useState(baslangic?.bolum ?? "");
  const [ogrenim, setOgrenim] = useState<string>(baslangic?.ogrenim_durumu ?? "lisans");
  const [sinif, setSinif] = useState(baslangic?.sinif == null ? "" : String(baslangic.sinif));
  const [sehir, setSehir] = useState(baslangic?.sehir ?? "");
  const [ilgi, setIlgi] = useState<FirsatTuru[]>(baslangic?.ilgi_alanlari ?? []);
  const [dil, setDil] = useState(baslangic?.dil ?? YOK);
  const [seviye, setSeviye] = useState<string>(baslangic?.dil_seviyesi ?? "");
  const [bolumAdi, setBolumAdi] = useState(baslangic?.bolum_adi ?? "");
  const [gano, setGano] = useState(baslangic?.gano != null ? String(baslangic.gano) : "");
  const ogrenciMi = ogrenim === "lisans" || ogrenim === "onlisans";

  function ilgiDegistir(t: FirsatTuru) {
    setIlgi((x) => (x.includes(t) ? x.filter((y) => y !== t) : [...x, t]));
  }

  function kaydet(e: React.FormEvent) {
    e.preventDefault();
    const ganoSayi = gano.trim() ? Number(gano.replace(",", ".")) : null;
    if (ganoSayi !== null && (Number.isNaN(ganoSayi) || ganoSayi < 0 || ganoSayi > 4)) {
      toast.error("Not ortalamasını 4'lük sistemde yaz (ör. 3,12)");
      return;
    }
    if (!universite) { toast.error("Üniversiteni seç"); return; }
    const oldu = depo.profilYaz({
      id: "bu-cihaz",
      ad: ad.trim() || null,
      universite,
      bolum: bolum || null,
      bolum_adi: bolumAdi.trim() || null,
      ogrenim_durumu: ogrenim as OgrenimDurumu,
      sinif: !ogrenciMi || !sinif ? null : Number(sinif),
      sehir: sehir || null,
      ilgi_alanlari: ilgi,
      dil: dil === YOK ? null : dil,
      dil_seviyesi: dil === YOK || !seviye ? null : (seviye as CefrSeviye),
      gano: ganoSayi,
      hatirlatma_tercihi: "tarayici",
    });
    if (!oldu) { toast.error("Tarayıcı bu cihazda saklamaya izin vermiyor"); return; }
    toast.success("Profil kaydedildi");
    if (mod === "olustur") router.push(donus);
  }

  /** Şehir, elle başka bir yer seçilmediyse üniversitenin şehriyle dolar. */
  function universiteSec(yeni: string) {
    if (!sehir || sehir === universiteSehri(universite)) setSehir(universiteSehri(yeni) ?? "");
    setUniversite(yeni);
  }

  function atla() {
    depo.guncelle((d) => ({ ...d, profilAtlandi: true }));
    router.push("/firsatlar/");
  }

  return (
    <form onSubmit={kaydet} className="space-y-4">
      <div className="cam space-y-4 rounded-[20px] p-5 md:p-6">
      <div className="space-y-1">
        <Label htmlFor="ad">Ad</Label>
        <Input id="ad" value={ad} onChange={(e) => setAd(e.target.value)} placeholder="Örn. Ayşe" autoComplete="given-name" className="h-11 rounded-[12px] border-[var(--cizgi)] bg-white/70" />
      </div>
      <AranabilirSecim etiket="Üniversite" deger={universite} degistir={universiteSec} secenekler={UNIVERSITELER} aramaIpucu="Üniversite ara (örn. bogazici)" />
      <Secim etiket="Öğrenim durumu" deger={ogrenim} degistir={setOgrenim} secenekler={SEVIYE_SIRASI.map((s) => ({ deger: s, etiket: SEVIYE_ETIKET[s] }))} />
      <div className="grid gap-4 sm:grid-cols-2">
      <div className="space-y-1">
        <Label htmlFor="bolum-adi">Bölüm</Label>
        <Input id="bolum-adi" value={bolumAdi} onChange={(e) => setBolumAdi(e.target.value)} placeholder="Örn. Yazılım Mühendisliği" className="h-11 rounded-[12px] border-[var(--cizgi)] bg-white/70" />
      </div>
      <Secim etiket="Bölümünün alanı" deger={bolum} degistir={setBolum} secenekler={ALANLAR.map((a) => ({ deger: a, etiket: a }))} />
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
      {ogrenciMi && <Secim etiket="Sınıf" deger={sinif} degistir={setSinif} secenekler={SINIFLAR.map((s) => ({ deger: String(s.deger), etiket: s.etiket }))} />}
      <Secim etiket="Şehir" deger={sehir} degistir={setSehir} secenekler={SEHIRLER.map((s) => ({ deger: s, etiket: s }))} />
      <div className="space-y-1">
        <Label htmlFor="gano">Not ortalaması (4&apos;lük, isteğe bağlı)</Label>
        <Input id="gano" value={gano} onChange={(e) => setGano(e.target.value)} inputMode="decimal" placeholder="Örn. 3,12" className="h-11 rounded-[12px] border-[var(--cizgi)] bg-white/70" />
        <p className="text-xs text-[var(--soluk)]">Burslardaki ortalama şartını kontrol etmek için. Bu cihazdan çıkmaz.</p>
      </div>
      </div>
      <div className="space-y-1">
        <Label>İlgi alanların</Label>
        <div className="flex flex-wrap gap-2">
          {ILGI_TURLERI.map((t) => (
            <button key={t.deger} type="button" onClick={() => ilgiDegistir(t.deger)}
              aria-pressed={ilgi.includes(t.deger)} className="cip">
              {t.etiket}
            </button>
          ))}
        </div>
      </div>
      <Secim etiket="Dil" deger={dil} degistir={setDil} secenekler={[{ deger: YOK, etiket: "Yok" }, ...DILLER.map((d) => ({ deger: d, etiket: d }))]} />
      {dil !== YOK && (
        <Secim etiket="Dil seviyesi" deger={seviye} degistir={setSeviye} secenekler={SEVIYELER.map((s) => ({ deger: s, etiket: s }))} />
      )}
      </div>
      <button type="submit" className="btn-vurgu h-12 w-full rounded-[14px] font-semibold">
        {mod === "olustur" ? "Başla" : "Kaydet"}
      </button>
      {mod === "olustur" && (
        <button type="button" onClick={atla} className="block h-11 w-full rounded-[14px] text-center text-sm font-semibold text-[var(--ikincil)] hover:bg-slate-900/5">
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
        <SelectTrigger aria-label={etiket} className="h-11 w-full rounded-[12px] border-[var(--cizgi)] bg-white/70"><SelectValue placeholder="Seç" /></SelectTrigger>
        <SelectContent>
          {secenekler.map((s) => <SelectItem key={s.deger} value={s.deger}>{s.etiket}</SelectItem>)}
        </SelectContent>
      </Select>
    </div>
  );
}
