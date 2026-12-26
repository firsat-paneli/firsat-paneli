"use client";
import { useEffect, useMemo } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { ArrowUpRight, ChevronLeft } from "lucide-react";
import { FirsatKarti } from "@/components/akis/FirsatKarti";
import { KaydetButonu } from "@/components/KaydetButonu";
import { YzOzetKutusu } from "@/components/YzRozeti";
import { SonTarihKutusu } from "@/components/detay/SonTarihKutusu";
import { UygunlukKutusu } from "@/components/detay/UygunlukKutusu";
import { DetayEylemleri } from "@/components/detay/DetayEylemleri";
import { BasvuruHazirligi } from "@/components/detay/BasvuruHazirligi";
import { Bolum } from "@/components/tasarim/Sayfa";
import { TurEtiketi } from "@/components/tasarim/tur";
import { hataBildirAdresi } from "@/lib/bildirim";
import { benzerIlanlar } from "@/lib/benzer";
import { depo, useDepo, useHazir } from "@/lib/depo";
import { geriVarMi, gezildi } from "@/lib/gezinti";
import { uygunlukOzeti } from "@/lib/uygunluk";
import { useGorunenIlanlar } from "@/lib/veri";
import { kaynakSitesi, konumYazisi, tarihYaz } from "@/lib/yardimcilar";
import { KURUM_TIPI_ETIKET, SEVIYE_ETIKET } from "@/lib/seviye";
import type { Firsat } from "@/lib/tipler";

/** Bilgisi olmayan satır gösterilmez (sayfada "Belirsiz" kalabalığı olmasın). */
function Bilgi({ ad, deger }: { ad: string; deger: string | null }) {
  if (!deger) return null;
  return (
    <li className="flex justify-between gap-4 px-4 py-3 text-[15px]">
      <span className="shrink-0 text-[var(--ikincil)]">{ad}</span>
      <span className="text-right font-medium">{deger}</span>
    </li>
  );
}

export function FirsatDetayi({ firsat: f }: { firsat: Firsat }) {
  const hazir = useHazir(); // kalan gün ve uygunluk bugüne ve kişiye bağlı: hazır HTML'de yer almaz
  const { profil } = useDepo();
  const router = useRouter();
  useEffect(() => { gezildi(location.pathname + location.search); }, [f.id]);
  const { ilanlar } = useGorunenIlanlar();
  const benzer = useMemo(() => benzerIlanlar(f, ilanlar), [f, ilanlar]);
  const herkes = f.otomatik ? null : "Herkes"; // otomatik okunan ilanda bulunamayan şart satırı gösterilmez
  const siniflar = f.uygun_siniflar.length ? f.uygun_siniflar.map((n) => `${n}.`).join(", ").replace(/, ([^,]*)$/, " ve $1") + " sınıf" : herkes;
  const dil = !f.dil_sarti_dil ? herkes && "Yok" : `${f.dil_sarti_dil} (seviye: ${f.dil_sarti_seviye ?? "Belirsiz"})`;
  const konum = konumYazisi(f);
  // Başvuru sitesine giden öğrenci döndüğünde kaydın durumunu tek dokunuşla güncelleyebilsin
  function basvuruyaGidildi() {
    if (depo.al().kayitlar[f.id]?.durum !== "kaydedildi") return;
    toast("Başvurunu tamamladın mı?", { id: "basvurdun-mu", duration: 60_000, action: { label: "Başvurdum", onClick: () => { depo.kayitDegistir(f.id, { durum: "basvurdum" }); toast.success("Başvurdum olarak işaretlendi"); } } });
  }
  const hataAdresi = hataBildirAdresi(f);
  return (
    <>
      <div className="flex items-center justify-between">
        <Link href="/firsatlar/" aria-label="Geri" onClick={(e) => { if (geriVarMi()) { e.preventDefault(); router.back(); } }} className="cam flex size-11 items-center justify-center rounded-full transition-transform active:scale-90"><ChevronLeft className="size-[22px]" /></Link>
        <KaydetButonu firsat={f} gorunum="cam" />
      </div>
      <div className="mt-5">
        <TurEtiketi tur={f.tur} />
        <h1 className="mt-1.5 text-[26px] leading-tight font-bold tracking-tight md:text-[34px]">{f.baslik}</h1>
        {f.kurum && <p className="mt-1 text-[15px] text-[var(--ikincil)]">{f.kurum}</p>}
      </div>
      {hazir && <><DetayEylemleri firsat={f} /><SonTarihKutusu firsat={f} /><UygunlukKutusu firsat={f} profil={profil} /><BasvuruHazirligi firsat={f} /></>}
      <YzOzetKutusu firsat={f} />
      {f.aciklama && (
        <section className="mt-7">
          <h2 className="mb-2 text-lg font-semibold tracking-tight">Açıklama</h2>
          <p className="leading-relaxed text-slate-700">{f.aciklama}</p>
        </section>
      )}
      <section className="mt-7">
        <h2 className="mb-3 text-lg font-semibold tracking-tight">Bilgiler</h2>
        <ul className="cam divide-y divide-slate-900/5 overflow-hidden rounded-[20px]">
          <Bilgi ad="Son başvuru" deger={f.son_basvuru_tarihi ? tarihYaz(f.son_basvuru_tarihi) : null} />
          <Bilgi ad="Konum" deger={konum.includes("elirsiz") ? null : konum} />
          <Bilgi ad="Yer" deger={f.yer} />
          {!!f.seviyeler?.length && <Bilgi ad="Öğrenim seviyesi" deger={f.seviyeler.map((s) => SEVIYE_ETIKET[s]).join(", ")} />}
          <Bilgi ad="Sınav şartı" deger={f.sinav_sarti ?? null} />
          {f.kurum_tipi && <Bilgi ad="Kurum tipi" deger={KURUM_TIPI_ETIKET[f.kurum_tipi]} />}
          <Bilgi ad="Uygun bölümler" deger={f.uygun_bolumler.length ? f.uygun_bolumler.join(", ") : herkes} />
          <Bilgi ad="Uygun sınıflar" deger={siniflar} />
          <Bilgi ad="Okul" deger={f.universite === "tumu" ? herkes && "Tüm üniversiteler" : f.universite} />
          <Bilgi ad="Dil şartı" deger={dil} />
        </ul>
      </section>
      <p className="mt-5 text-xs text-[var(--soluk)]">
        {[`Kaynak: ${kaynakSitesi(f.detay_linki)}`, f.son_kontrol_tarihi && `Son kontrol: ${tarihYaz(f.son_kontrol_tarihi)}`].filter(Boolean).join(" · ")}
        <span className="mt-1 block">Bilgiler kaynaktan otomatik alınır. Başvurmadan önce resmî sayfadan doğrula.
          {hataAdresi && <> <a href={hataAdresi} target="_blank" rel="noopener noreferrer" className="font-medium text-[var(--vurgu)] underline-offset-2 hover:underline">Hata bildir</a></>}
        </span>
      </p>
      {hazir && benzer.length > 0 && (
        <Bolum baslik="Benzer fırsatlar">
          <div className="flex flex-col gap-2.5">{benzer.map((x, i) => <FirsatKarti key={x.id} firsat={x} sira={i} uyum={uygunlukOzeti(x, profil)} />)}</div>
        </Bolum>
      )}
      <div className="cam-bar fixed inset-x-0 bottom-0 z-30 border-t border-white/70 px-4 pt-3 pb-[calc(12px+var(--safe-area-inset-bottom,env(safe-area-inset-bottom,0px)))] md:static md:mt-8 md:rounded-[20px] md:border md:p-3 md:shadow-[0_10px_30px_-14px_rgba(15,23,42,0.3)]">
        <div className="mx-auto flex max-w-[760px] gap-3">
          {f.basvuru_linki ? (<>
            <a href={f.detay_linki} target="_blank" rel="noopener noreferrer" className="cam flex h-12 flex-1 items-center justify-center rounded-[14px] font-semibold transition-transform active:scale-[0.98]">Detaylar</a>
            <a href={f.basvuru_linki} onClick={basvuruyaGidildi} target="_blank" rel="noopener noreferrer" className="btn-vurgu flex h-12 flex-[1.6] items-center justify-center gap-1.5 rounded-[14px] font-semibold">Başvuruya git<ArrowUpRight className="size-4" aria-hidden /></a>
          </>) : (
            <a href={f.detay_linki} target="_blank" rel="noopener noreferrer" className="btn-vurgu flex h-12 flex-1 items-center justify-center gap-1.5 rounded-[14px] font-semibold">İlan sayfasına git<ArrowUpRight className="size-4" aria-hidden /></a>
          )}
        </div>
      </div>
    </>
  );
}
