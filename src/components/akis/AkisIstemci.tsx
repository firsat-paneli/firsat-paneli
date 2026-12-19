"use client";
import { useCallback, useMemo, useState } from "react";
import Link from "next/link";
import { Search, SlidersHorizontal } from "lucide-react";
import { FirsatKarti } from "./FirsatKarti";
import { BOS_FILTRE, FiltrePaneli, panelFiltreSayisi, type FiltreDurumu } from "./Filtreler";
import { BosDurum } from "@/components/tasarim/Sayfa";
import { TUR_NOKTA } from "@/components/tasarim/tur";
import { TURLER, UNIVERSITELER, universiteninMi } from "@/lib/secenekler";
import { kalanGun, suresiGectiMi } from "@/lib/yardimcilar";
import { SEVIYE_SIRASI, sanaUygunMuSeviyeli as sanaUygunMu } from "@/lib/seviye";
import type { Firsat, FirsatTuru, KurumTipi, Profil } from "@/lib/tipler";

const YENI_TURLER: FirsatTuru[] = ["kadro", "yukseklisans"];

function filtrele(liste: Firsat[], f: FiltreDurumu, q: string) {
  const ara = q.trim().toLocaleLowerCase("tr");
  return liste.filter((x) => {
    if (f.turler.length && !f.turler.includes(x.tur)) return false;
    if (f.sehir && x.sehir !== f.sehir) return false;
    if (f.universite && !universiteninMi(x, f.universite)) return false;
    if (f.seviyeler.length && !(x.seviyeler ?? []).some((s) => f.seviyeler.includes(s))) return false;
    if (f.kurumlar.length && (!x.kurum_tipi || !f.kurumlar.includes(x.kurum_tipi))) return false;
    if (f.bicim === "online" && x.online !== true) return false;
    if (f.bicim === "yuz_yuze" && x.online !== false) return false;
    if (f.yaklasanlar) {
      const k = kalanGun(x.son_basvuru_tarihi);
      if (k === null || k < 0 || k > 14) return false;
    }
    if (ara && ![x.baslik, x.kurum, x.aciklama, ...x.uygun_bolumler].some((m) => m?.toLocaleLowerCase("tr").includes(ara))) return false;
    return true;
  });
}

function sirala(liste: Firsat[]) {
  return [...liste].sort((a, b) => {
    if (!a.son_basvuru_tarihi) return b.son_basvuru_tarihi ? 1 : 0;
    if (!b.son_basvuru_tarihi) return -1;
    return a.son_basvuru_tarihi.localeCompare(b.son_basvuru_tarihi);
  });
}

export function AkisIstemci({ firsatlar, profil, kayitliIdler }: { firsatlar: Firsat[]; profil: Profil | null; kayitliIdler: string[] }) {
  const [filtre, setFiltre] = useState<FiltreDurumu>(BOS_FILTRE);
  const [sekme, setSekme] = useState<"uygun" | "tumu">(profil ? "uygun" : "tumu");
  const [q, setQ] = useState("");
  const [panel, setPanel] = useState(false);
  const kapat = useCallback(() => setPanel(false), []);
  const aktifler = useMemo(() => sirala(firsatlar.filter((f) => !suresiGectiMi(f))), [firsatlar]);
  const sehirler = useMemo(() => [...new Set(firsatlar.map((f) => f.sehir).filter((s): s is string => !!s))].sort((a, b) => a.localeCompare(b, "tr")), [firsatlar]);
  // Yalnızca en az bir ilanı olan üniversiteler listelenir (boş sonuç veren seçenek olmasın)
  const universiteler = useMemo(() => UNIVERSITELER.filter((u) => u.deger !== "Diğer" && firsatlar.some((f) => universiteninMi(f, u.deger))), [firsatlar]);
  const seviyeler = useMemo(() => SEVIYE_SIRASI.filter((s) => firsatlar.some((f) => f.seviyeler?.includes(s))), [firsatlar]);
  const kurumlar = useMemo(() => [...new Set(firsatlar.map((f) => f.kurum_tipi).filter((k): k is KurumTipi => !!k))], [firsatlar]);
  // Kadro ve Yüksek lisans çipleri yalnızca bu türde ilan varsa görünür
  const turSecenekleri = TURLER.filter((t) => !YENI_TURLER.includes(t.deger) || firsatlar.some((f) => f.tur === t.deger));
  const kayitli = new Set(kayitliIdler);
  const kaynak = sekme === "uygun" ? aktifler.filter((f) => sanaUygunMu(f, profil)) : aktifler;
  const sonuc = filtrele(kaynak, filtre, q);
  const panelSayi = panelFiltreSayisi(filtre);

  function temizle() { setFiltre(BOS_FILTRE); setQ(""); }

  let govde;
  if (sekme === "uygun" && !profil) {
    govde = (
      <BosDurum baslik="Sana uygun fırsatları gör" aciklama="Okul, bölüm ve sınıf bilgini ekle; şartlarına uyan ilanları öne çıkaralım.">
        <Link href="/baslangic" className="btn-vurgu inline-flex h-11 items-center rounded-[14px] px-5 font-semibold">Profilini doldur</Link>
      </BosDurum>
    );
  } else if (!aktifler.length) {
    govde = <BosDurum baslik="Henüz fırsat yok" aciklama="Kaynaklar eklendikçe ilanlar burada görünecek." />;
  } else if (!sonuc.length) {
    govde = (
      <BosDurum baslik="Bu filtrelerle fırsat bulunamadı" aciklama="Filtrelerden birini kaldırmayı ya da Tümü sekmesine geçmeyi dene.">
        <button type="button" onClick={temizle} className="cip">Filtreleri temizle</button>
      </BosDurum>
    );
  } else {
    govde = (
      <>
        <p className="mb-3 text-sm text-[var(--soluk)]" aria-live="polite">{sonuc.length} fırsat</p>
        <div key={sekme + filtre.turler.join()} className="grid grid-cols-2 gap-3 md:grid-cols-3 md:gap-4">
          {sonuc.map((f, i) => <FirsatKarti key={f.id} firsat={f} sira={i} sanaUygun={sanaUygunMu(f, profil)} kayitliMi={kayitli.has(f.id)} />)}
        </div>
      </>
    );
  }

  return (
    <div>
      <div className="flex flex-col gap-3 md:flex-row md:items-center">
        <label className="cam flex h-12 flex-1 items-center gap-2.5 rounded-[14px] px-4 transition-shadow focus-within:shadow-[0_0_0_4px_rgba(47,91,234,0.12)]">
          <Search className="size-[18px] text-[var(--soluk)]" aria-hidden />
          <span className="sr-only">Ara</span>
          <input type="search" value={q} onChange={(e) => setQ(e.target.value)} enterKeyHint="search"
            placeholder="Fırsat, kurum veya bölüm ara" className="h-full flex-1 bg-transparent text-[15px] outline-none placeholder:text-[var(--soluk)]" />
        </label>
        <div className="flex gap-2">
          <div className="segment flex-1 md:w-64" role="tablist" aria-label="Görünüm">
            <button type="button" role="tab" aria-selected={sekme === "uygun"} onClick={() => setSekme("uygun")}>Sana uygun</button>
            <button type="button" role="tab" aria-selected={sekme === "tumu"} onClick={() => setSekme("tumu")}>Tümü</button>
          </div>
          <button type="button" className="cip h-[42px]" onClick={() => setPanel(true)} aria-haspopup="dialog">
            <SlidersHorizontal className="size-4" aria-hidden />Filtre
            {panelSayi > 0 && <span className="flex size-5 items-center justify-center rounded-full bg-[var(--vurgu)] text-[11px] text-white">{panelSayi}</span>}
          </button>
        </div>
      </div>
      <div className="kaydir-gizli -mx-4 mt-3 mb-4 flex gap-2 overflow-x-auto px-4 pb-1 md:mx-0 md:flex-wrap md:px-0" role="group" aria-label="Türe göre süz">
        <button type="button" className="cip" aria-pressed={!filtre.turler.length} onClick={() => setFiltre({ ...filtre, turler: [] })}>Hepsi</button>
        {turSecenekleri.map((t) => (
          <button key={t.deger} type="button" className="cip" aria-pressed={filtre.turler.includes(t.deger)}
            onClick={() => setFiltre({ ...filtre, turler: filtre.turler.includes(t.deger) ? filtre.turler.filter((x) => x !== t.deger) : [...filtre.turler, t.deger] })}>
            <i className="size-1.5 rounded-full" style={{ background: TUR_NOKTA[t.deger] }} aria-hidden />{t.etiket}
          </button>
        ))}
      </div>
      {govde}
      <FiltrePaneli acik={panel} kapat={kapat} deger={filtre} degistir={setFiltre} sehirler={sehirler} universiteler={universiteler} seviyeler={seviyeler} kurumlar={kurumlar} sonucSayisi={sonuc.length} />
    </div>
  );
}
