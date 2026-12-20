"use client";
import { useActionState, useEffect, useMemo, useState, useTransition } from "react";
import { toast } from "sonner";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription,
  AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { cikisYap, ilanKaydet, ilanSil } from "@/app/yonetici/actions";
import { TUR_ETIKET, TUR_RENK } from "@/lib/yardimcilar";
import { sadelestir } from "@/components/profil/AranabilirSecim";
import type { KaynakSatiri, YoneticiIlani } from "@/lib/yonetici/ozet";
import type { FirsatTuru } from "@/lib/tipler";
import { cn } from "@/lib/utils";

const TURLER = Object.keys(TUR_ETIKET) as FirsatTuru[];
const kutu = "h-10 w-full rounded-[12px] border border-white/80 bg-white/70 px-3 text-sm";

export function YoneticiPaneli({ ilanlar, ozet }: { ilanlar: YoneticiIlani[]; ozet: KaynakSatiri[] }) {
  const [arama, setArama] = useState("");
  const [tur, setTur] = useState("");
  const [kaynak, setKaynak] = useState("");
  const [duzenlenen, setDuzenlenen] = useState<YoneticiIlani | "yeni" | null>(null);

  const liste = useMemo(() => {
    const k = sadelestir(arama);
    return ilanlar.filter((i) =>
      (!tur || i.tur === tur) &&
      (!kaynak || (kaynak === "elle" ? i.otomatik === false && !i.kaynak_id : i.kaynak_id === kaynak)) &&
      (!k || sadelestir(`${i.baslik} ${i.kurum ?? ""} ${i.universite}`).includes(k)));
  }, [ilanlar, arama, tur, kaynak]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-[var(--ikincil)]">Toplam {ilanlar.length} ilan</p>
        <div className="flex gap-2">
          <button type="button" onClick={() => setDuzenlenen("yeni")} className="btn-vurgu h-10 rounded-[12px] px-4 text-sm font-semibold">+ Yeni ilan</button>
          <form action={cikisYap}><button type="submit" className="h-10 rounded-[12px] px-4 text-sm font-semibold text-[var(--ikincil)] hover:bg-slate-900/5">Çıkış</button></form>
        </div>
      </div>

      {duzenlenen && <IlanFormu key={duzenlenen === "yeni" ? "yeni" : duzenlenen.id} ilan={duzenlenen === "yeni" ? null : duzenlenen} kapat={() => setDuzenlenen(null)} />}

      <section className="cam rounded-[20px] p-4">
        <h2 className="mb-3 font-semibold">Toplayıcı durumu</h2>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="text-left text-[var(--ikincil)]"><tr><th className="py-1 pr-4 font-medium">Kaynak</th><th className="py-1 pr-4 font-medium">İlan</th><th className="py-1 font-medium">Son kontrol</th></tr></thead>
            <tbody>
              {ozet.map((o) => (
                <tr key={o.kaynak} className="border-t border-slate-900/5">
                  <td className="py-1 pr-4"><button type="button" className="hover:underline" onClick={() => setKaynak(kaynak === o.kaynak ? "" : o.kaynak)}>{o.kaynak}</button></td>
                  <td className="py-1 pr-4 tabular-nums">{o.adet}</td>
                  <td className="py-1 tabular-nums">{o.son ?? "—"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="space-y-3">
        <div className="grid gap-2 sm:grid-cols-[1fr_auto_auto]">
          <Input value={arama} onChange={(e) => setArama(e.target.value)} placeholder="Başlık, kurum ya da üniversite ara" aria-label="İlan ara" className="h-10 rounded-[12px] border-white/80 bg-white/70" />
          <select value={tur} onChange={(e) => setTur(e.target.value)} aria-label="Tür" className={kutu}>
            <option value="">Tüm türler</option>
            {TURLER.map((t) => <option key={t} value={t}>{TUR_ETIKET[t]}</option>)}
          </select>
          <select value={kaynak} onChange={(e) => setKaynak(e.target.value)} aria-label="Kaynak" className={kutu}>
            <option value="">Tüm kaynaklar</option>
            {ozet.map((o) => <option key={o.kaynak} value={o.kaynak}>{o.kaynak} ({o.adet})</option>)}
          </select>
        </div>
        <p className="text-sm text-[var(--ikincil)]">{liste.length} ilan gösteriliyor</p>
        <ul className="space-y-2">
          {liste.slice(0, 300).map((i) => (
            <li key={i.id} className="cam flex flex-wrap items-center gap-3 rounded-[16px] p-3">
              <span className={cn("rounded-full px-2 py-0.5 text-xs font-medium", TUR_RENK[i.tur])}>{TUR_ETIKET[i.tur]}</span>
              <div className="min-w-0 flex-1">
                <a href={i.detay_linki} target="_blank" rel="noopener noreferrer" className="block truncate font-medium hover:underline">{i.baslik}</a>
                <p className="truncate text-xs text-[var(--ikincil)]">
                  {[i.kurum, i.universite !== "tumu" ? i.universite : null, i.son_basvuru_tarihi ? `son: ${i.son_basvuru_tarihi}` : null, i.otomatik === false ? "elle" : i.kaynak_id].filter(Boolean).join(" · ")}
                </p>
              </div>
              <button type="button" onClick={() => setDuzenlenen(i)} className="h-8 rounded-[10px] px-3 text-sm font-semibold hover:bg-slate-900/5">Düzenle</button>
              <SilDugmesi ilan={i} />
            </li>
          ))}
        </ul>
        {liste.length > 300 && <p className="text-sm text-[var(--ikincil)]">İlk 300 ilan gösteriliyor; aramayı daralt.</p>}
      </section>
    </div>
  );
}

function SilDugmesi({ ilan }: { ilan: YoneticiIlani }) {
  const [bekliyor, baslat] = useTransition();
  function sil() {
    baslat(async () => {
      const s = await ilanSil(ilan.id);
      if (s?.hata) toast.error(s.hata); else toast.success(s?.tamam ?? "Silindi");
    });
  }
  return (
    <AlertDialog>
      <AlertDialogTrigger asChild>
        <button type="button" disabled={bekliyor} className="h-8 rounded-[10px] px-3 text-sm font-semibold text-[var(--kirmizi)] hover:bg-red-50/60 disabled:opacity-60">Sil</button>
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>İlan silinsin mi?</AlertDialogTitle>
          <AlertDialogDescription>
            “{ilan.baslik}” kalıcı olarak silinecek; bu ilanı kaydeden öğrencilerin kayıtları da gidebilir.
            {ilan.otomatik !== false && " Toplayıcı aynı ilanı sitede yeniden görürse tekrar ekleyebilir."}
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Vazgeç</AlertDialogCancel>
          <AlertDialogAction onClick={sil} className="bg-[var(--kirmizi)] text-white hover:bg-[var(--kirmizi)]/90">Sil</AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}

function Alan({ ad, etiket, ilk, tip = "text", gerekli = false }: { ad: string; etiket: string; ilk?: string | null; tip?: string; gerekli?: boolean }) {
  return (
    <div className="space-y-1">
      <Label htmlFor={`f-${ad}`}>{etiket}{gerekli && " *"}</Label>
      <Input id={`f-${ad}`} name={ad} type={tip} defaultValue={ilk ?? ""} required={gerekli} className="h-10 rounded-[12px] border-white/80 bg-white/70" />
    </div>
  );
}

function IlanFormu({ ilan, kapat }: { ilan: YoneticiIlani | null; kapat: () => void }) {
  const [durum, gonder, bekliyor] = useActionState(ilanKaydet, null);
  useEffect(() => {
    if (durum?.tamam) { toast.success(durum.tamam); kapat(); }
  }, [durum, kapat]);

  return (
    <form action={gonder} className="cam space-y-4 rounded-[20px] p-5">
      <div className="flex items-center justify-between">
        <h2 className="font-semibold">{ilan ? "İlanı düzenle" : "Yeni ilan"}</h2>
        <button type="button" onClick={kapat} className="text-sm text-[var(--ikincil)] hover:underline">Kapat</button>
      </div>
      {ilan && <input type="hidden" name="id" value={ilan.id} />}
      {ilan?.otomatik !== false && ilan && <p className="text-xs text-[var(--ikincil)]">Kaydedince bu ilan “elle” olarak işaretlenir; toplayıcılar artık üzerine yazmaz.</p>}
      <div className="grid gap-3 sm:grid-cols-2">
        <div className="sm:col-span-2"><Alan ad="baslik" etiket="Başlık" ilk={ilan?.baslik} gerekli /></div>
        <div className="space-y-1">
          <Label htmlFor="f-tur">Tür *</Label>
          <select id="f-tur" name="tur" defaultValue={ilan?.tur ?? "burs"} required className={kutu}>
            {TURLER.map((t) => <option key={t} value={t}>{TUR_ETIKET[t]}</option>)}
          </select>
        </div>
        <Alan ad="kurum" etiket="Kurum" ilk={ilan?.kurum} />
        <Alan ad="detay_linki" etiket="Detay linki" ilk={ilan?.detay_linki} tip="url" gerekli />
        <Alan ad="basvuru_linki" etiket="Başvuru linki" ilk={ilan?.basvuru_linki} tip="url" />
        <Alan ad="basvuru_baslangic_tarihi" etiket="Başvuru başlangıcı" ilk={ilan?.basvuru_baslangic_tarihi} tip="date" />
        <Alan ad="son_basvuru_tarihi" etiket="Son başvuru" ilk={ilan?.son_basvuru_tarihi} tip="date" />
        <Alan ad="etkinlik_tarihi" etiket="Etkinlik / sınav günü" ilk={ilan?.etkinlik_tarihi} tip="date" />
        <Alan ad="sehir" etiket="Şehir" ilk={ilan?.sehir} />
        <Alan ad="universite" etiket="Üniversite (herkese açıksa boş bırak)" ilk={ilan?.universite === "tumu" ? "" : ilan?.universite} />
        <label className="flex items-center gap-2 self-end pb-2 text-sm">
          <input type="checkbox" name="online" defaultChecked={!!ilan?.online} className="size-4" /> Online
        </label>
        <div className="space-y-1 sm:col-span-2">
          <Label htmlFor="f-aciklama">Açıklama</Label>
          <textarea id="f-aciklama" name="aciklama" defaultValue={ilan?.aciklama ?? ""} rows={4} className="w-full rounded-[12px] border border-white/80 bg-white/70 p-3 text-sm" />
        </div>
      </div>
      {durum?.hata && <p role="alert" className="text-sm text-[var(--kirmizi)]">{durum.hata}</p>}
      <button type="submit" disabled={bekliyor} className="btn-vurgu h-11 w-full rounded-[14px] font-semibold disabled:opacity-60">
        {bekliyor ? "Kaydediliyor…" : "Kaydet"}
      </button>
    </form>
  );
}
