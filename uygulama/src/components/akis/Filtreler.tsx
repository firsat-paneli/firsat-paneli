"use client";
import { useEffect, useRef } from "react";
import { X } from "lucide-react";
import { Switch } from "@/components/ui/switch";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { KURUM_TIPI_ETIKET, SEVIYE_ETIKET } from "@/lib/seviye";
import type { FirsatTuru, KurumTipi, OgrenimDurumu } from "@/lib/tipler";
import { TUR_NOKTA } from "@/components/tasarim/tur";

export interface FiltreDurumu {
  turler: FirsatTuru[];
  sehir: string | null;
  universite: string | null;
  bicim: "hepsi" | "online" | "yuz_yuze";
  yaklasanlar: boolean;
  seviyeler: OgrenimDurumu[];
  kurumlar: KurumTipi[];
  arsiv: boolean;
}

export const BOS_FILTRE: FiltreDurumu = { turler: [], sehir: null, universite: null, bicim: "hepsi", yaklasanlar: false, seviyeler: [], kurumlar: [], arsiv: false };

function degistirDizi<T>(dizi: T[], x: T) {
  return dizi.includes(x) ? dizi.filter((y) => y !== x) : [...dizi, x];
}

/** Panelde seçilen filtre sayısı (türler dahil). */
export function panelFiltreSayisi(f: FiltreDurumu) {
  return f.turler.length + (f.sehir ? 1 : 0) + (f.universite ? 1 : 0) + (f.bicim !== "hepsi" ? 1 : 0) + (f.yaklasanlar ? 1 : 0) + (f.arsiv ? 1 : 0) + f.seviyeler.length + f.kurumlar.length;
}

/** Telefonda alttan açılan, masaüstünde ortada duran filtre paneli. */
const TUMU = "__tumu";

/** Açılır liste: "Tümü" seçeneği filtreyi kaldırır. */
function AcilirListe({ id, etiket, bos, deger, secenekler, degistir }: {
  id: string; etiket: string; bos: string; deger: string | null; secenekler: { deger: string; etiket: string }[]; degistir: (v: string | null) => void;
}) {
  return (
    <div className="mt-5">
      <label htmlFor={id} className="kucuk-et mb-2 block">{etiket}</label>
      <Select value={deger ?? TUMU} onValueChange={(v) => degistir(v === TUMU ? null : v)}>
        <SelectTrigger id={id} className="h-11 w-full rounded-[12px] border-white/80 bg-white/70"><SelectValue /></SelectTrigger>
        <SelectContent className="max-h-72">
          <SelectItem value={TUMU}>{bos}</SelectItem>
          {secenekler.map((s) => <SelectItem key={s.deger} value={s.deger}>{s.etiket}</SelectItem>)}
        </SelectContent>
      </Select>
    </div>
  );
}

export function FiltrePaneli({ acik, kapat, deger, degistir, sehirler, turler = [], universiteler = [], seviyeler = [], kurumlar = [], sonucSayisi }: {
  acik: boolean; kapat: () => void; deger: FiltreDurumu; degistir: (d: FiltreDurumu) => void; sehirler: string[];
  turler?: { deger: FirsatTuru; etiket: string }[];
  universiteler?: { deger: string; etiket: string }[];
  seviyeler?: OgrenimDurumu[]; kurumlar?: KurumTipi[]; sonucSayisi: number;
}) {
  const panel = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!acik) return;
    const onceki = document.activeElement as HTMLElement | null;
    panel.current?.querySelector<HTMLElement>("button")?.focus();
    const tus = (e: KeyboardEvent) => { if (e.key === "Escape") kapat(); };
    document.addEventListener("keydown", tus);
    document.body.style.overflow = "hidden";
    return () => { document.removeEventListener("keydown", tus); document.body.style.overflow = ""; onceki?.focus(); };
  }, [acik, kapat]);
  if (!acik) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center md:items-center">
      <div className="solgun-gir absolute inset-0 bg-slate-900/30 backdrop-blur-[2px]" onClick={kapat} aria-hidden />
      <div ref={panel} role="dialog" aria-modal="true" aria-labelledby="filtre-baslik"
        className="alttan-gir relative max-h-[88dvh] w-full overflow-y-auto pencere rounded-t-[28px] border p-5 pb-[calc(20px+var(--safe-area-inset-bottom,env(safe-area-inset-bottom,0px)))] shadow-2xl backdrop-blur-xl md:max-w-md md:rounded-[24px]">
        <div className="mx-auto mb-3 h-1 w-10 rounded-full bg-slate-300 md:hidden" aria-hidden />
        <div className="flex items-center justify-between">
          <h2 id="filtre-baslik" className="text-xl font-bold tracking-tight">Filtrele</h2>
          <button type="button" onClick={kapat} aria-label="Kapat" className="flex size-10 items-center justify-center rounded-full hover:bg-slate-900/5"><X className="size-5" /></button>
        </div>

        {turler.length > 0 && (
          <>
            <p className="kucuk-et mt-5 mb-2">Tür</p>
            <div className="flex flex-wrap gap-2" role="group" aria-label="Türe göre süz">
              <button type="button" className="cip" aria-pressed={!deger.turler.length} onClick={() => degistir({ ...deger, turler: [] })}>Hepsi</button>
              {turler.map((t) => (
                <button key={t.deger} type="button" className="cip" aria-pressed={deger.turler.includes(t.deger)}
                  onClick={() => degistir({ ...deger, turler: degistirDizi(deger.turler, t.deger) })}>
                  <i className="size-1.5 rounded-full" style={{ background: TUR_NOKTA[t.deger] }} aria-hidden />{t.etiket}
                </button>
              ))}
            </div>
          </>
        )}

        {seviyeler.length > 0 && (
          <>
            <p className="kucuk-et mt-5 mb-2">Öğrenim seviyesi</p>
            <div className="flex flex-wrap gap-2">
              {seviyeler.map((s) => (
                <button key={s} type="button" className="cip" aria-pressed={deger.seviyeler.includes(s)} onClick={() => degistir({ ...deger, seviyeler: degistirDizi(deger.seviyeler, s) })}>{SEVIYE_ETIKET[s]}</button>
              ))}
            </div>
          </>
        )}
        {kurumlar.length > 0 && (
          <>
            <p className="kucuk-et mt-5 mb-2">Kurum tipi</p>
            <div className="flex flex-wrap gap-2">
              {kurumlar.map((k) => (
                <button key={k} type="button" className="cip" aria-pressed={deger.kurumlar.includes(k)} onClick={() => degistir({ ...deger, kurumlar: degistirDizi(deger.kurumlar, k) })}>{KURUM_TIPI_ETIKET[k]}</button>
              ))}
            </div>
          </>
        )}

        <AcilirListe id="filtre-universite" etiket="Üniversite" bos="Tüm üniversiteler" deger={deger.universite}
          secenekler={universiteler} degistir={(v) => degistir({ ...deger, universite: v })} />
        <AcilirListe id="filtre-sehir" etiket="Şehir" bos="Tüm şehirler" deger={deger.sehir}
          secenekler={sehirler.map((s) => ({ deger: s, etiket: s }))} degistir={(v) => degistir({ ...deger, sehir: v })} />

        <p className="kucuk-et mt-5 mb-2">Biçim</p>
        <div className="segment" role="tablist" aria-label="Biçim">
          {([["hepsi", "Hepsi"], ["online", "Online"], ["yuz_yuze", "Yüz yüze"]] as const).map(([d, e]) => (
            <button key={d} type="button" role="tab" aria-selected={deger.bicim === d} onClick={() => degistir({ ...deger, bicim: d })}>{e}</button>
          ))}
        </div>

        <div className="cam mt-5 flex items-center gap-3 rounded-[16px] p-4">
          <div className="flex-1">
            <label htmlFor="yaklasan" className="block text-[15px] font-semibold">14 gün içinde bitenler</label>
          </div>
          <Switch id="yaklasan" checked={deger.yaklasanlar} onCheckedChange={(v) => degistir({ ...deger, yaklasanlar: v })} />
        </div>

        <div className="cam mt-3 flex items-center gap-3 rounded-[16px] p-4">
          <div className="flex-1">
            <label htmlFor="arsiv" className="block text-[15px] font-semibold">Süresi geçenleri de göster</label>
            <p className="text-[13px] text-[var(--ikincil)]">Her yıl tekrarlanan burs ve programların geçen dönem tarihlerini görmek için</p>
          </div>
          <Switch id="arsiv" checked={deger.arsiv} onCheckedChange={(v) => degistir({ ...deger, arsiv: v })} />
        </div>

        <div className="mt-6 flex gap-3">
          <button type="button" onClick={() => degistir(BOS_FILTRE)} className="h-12 rounded-[14px] px-5 font-semibold text-[var(--ikincil)] hover:bg-slate-900/5">Temizle</button>
          <button type="button" onClick={kapat} className="btn-vurgu h-12 flex-1 rounded-[14px] font-semibold">{sonucSayisi} fırsatı göster</button>
        </div>
      </div>
    </div>
  );
}
