"use client";
import { useCallback, useMemo, useState } from "react";
import Link from "next/link";
import { ChevronLeft, ChevronRight, Search, SlidersHorizontal } from "lucide-react";
import { FirsatKarti } from "./FirsatKarti";
import { BOS_FILTRE, FiltrePaneli, panelFiltreSayisi, type FiltreDurumu } from "./Filtreler";
import { BosDurum } from "@/components/tasarim/Sayfa";
import { TURLER, UNIVERSITELER, universiteninMi } from "@/lib/secenekler";
import { kalanGun, sonGuncellemeYazisi, suresiGectiMi } from "@/lib/yardimcilar";
import { SEVIYE_SIRASI } from "@/lib/seviye";
import { ilgiAlaninaUyarMi, ozettenSanaUygunMu, profilDoluMu, seviyeKurali, uygunlukOzeti, type Ozet } from "@/lib/uygunluk";
import type { Firsat, FirsatTuru, KurumTipi, OgrenimDurumu, Profil } from "@/lib/tipler";

const YENI_TURLER: FirsatTuru[] = ["kadro", "yukseklisans"];
// "Yarışmalar" filtresi hackathon ve yarışma ilanlarını birlikte gösterir (filtrede ayrı "Yarışma" çipi yok)
const YARISMA_TURLERI: FirsatTuru[] = ["hackathon", "yarisma"];

function turEslesir(secili: FirsatTuru[], tur: FirsatTuru) {
  return secili.includes(tur) || (secili.includes("hackathon") && YARISMA_TURLERI.includes(tur));
}

/**
 * Öğrenim seviyesi filtresi "bu seviyede biri başvurabilir mi?" sorusunu yanıtlar:
 * seviye şartı olmayan ilanlar herkese açıktır; şart açıkça yazmasa da türünden anlaşılan
 * (akademik kadro, yüksek lisans programı) şart da hesaba katılır.
 */
function seviyeyeUyar(x: Firsat, secili: OgrenimDurumu[]) {
  const kural = seviyeKurali(x);
  return !kural || kural.seviyeler.some((s) => secili.includes(s));
}

function filtrele(liste: Firsat[], f: FiltreDurumu, q: string) {
  const ara = q.trim().toLocaleLowerCase("tr");
  return liste.filter((x) => {
    if (f.turler.length && !turEslesir(f.turler, x.tur)) return false;
    if (f.sehir && x.sehir !== f.sehir) return false;
    if (f.universite && !universiteninMi(x, f.universite)) return false;
    if (f.seviyeler.length && !seviyeyeUyar(x, f.seviyeler)) return false;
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

export type Siralama = "son_tarih" | "yeni" | "uygun";

const SAYFA_BOYU = 30;

/** Sayfa numaraları: az sayfada hepsi, çoksa ilk, son ve seçilinin çevresi ("…" ile). */
function sayfaNumaralari(toplam: number, secili: number): (number | "…")[] {
  if (toplam <= 7) return Array.from({ length: toplam }, (_, i) => i + 1);
  const set = new Set([1, toplam, secili - 1, secili, secili + 1].filter((n) => n >= 1 && n <= toplam));
  const sirali = [...set].sort((a, b) => a - b);
  const sonuc: (number | "…")[] = [];
  sirali.forEach((n, i) => { if (i && n - sirali[i - 1] > 1) sonuc.push("…"); sonuc.push(n); });
  return sonuc;
}

function tarihSirasi(a: Firsat, b: Firsat) {
  // Süresi geçenler (arşiv) en sona, kendi içinde en yeni biten önce
  const ga = suresiGectiMi(a), gb = suresiGectiMi(b);
  if (ga !== gb) return ga ? 1 : -1;
  if (ga && gb) return b.son_basvuru_tarihi!.localeCompare(a.son_basvuru_tarihi!);
  if (!a.son_basvuru_tarihi) return b.son_basvuru_tarihi ? 1 : 0;
  if (!b.son_basvuru_tarihi) return -1;
  return a.son_basvuru_tarihi.localeCompare(b.son_basvuru_tarihi);
}

const UYUM_SIRA: Record<Ozet, number> = { uygun: 0, kontrol: 1, uygun_degil: 2 };

/** Uygunluk her ilan için bir kez hesaplanır; sıralama, süzme ve kartlar bu sonucu kullanır. */
type Uyumlar = Map<string, Ozet | null>;

function sirala(liste: Firsat[], siralama: Siralama, uyumlar: Uyumlar) {
  return [...liste].sort((a, b) => {
    if (siralama === "yeni") {
      const fark = (b.eklenme_tarihi ?? "").localeCompare(a.eklenme_tarihi ?? "");
      if (fark) return fark;
    } else if (siralama === "uygun") {
      // Önceden karşılaştırma başına uygunluk yeniden hesaplanıyordu: 2.000 ilanda sıralama 1 saniyeyi aşıyordu
      const ua = uyumlar.get(a.id) ?? null, ub = uyumlar.get(b.id) ?? null;
      const fark = (ua ? UYUM_SIRA[ua] : 3) - (ub ? UYUM_SIRA[ub] : 3);
      if (fark) return fark;
    }
    return tarihSirasi(a, b);
  });
}

export function AkisIstemci({ firsatlar, profil, uye = true, kayitliIdler, ilkSiralama, ilkTur }: { firsatlar: Firsat[]; profil: Profil | null; uye?: boolean; kayitliIdler: string[]; ilkSiralama?: Siralama; ilkTur?: FirsatTuru }) {
  // Tanıtımdaki tür kutularından gelindiyse (?tur=burs) o tür seçili açılır
  const [filtre, setFiltre] = useState<FiltreDurumu>(ilkTur ? { ...BOS_FILTRE, turler: [ilkTur] } : BOS_FILTRE);
  const [sekme, setSekme] = useState<"uygun" | "tumu">(profilDoluMu(profil) && !ilkSiralama && !ilkTur ? "uygun" : "tumu");
  const [q, setQ] = useState("");
  const [panel, setPanel] = useState(false);
  const profilDolu = profilDoluMu(profil);
  const sonGuncelleme = useMemo(() => sonGuncellemeYazisi(firsatlar), [firsatlar]);
  const [siralama, setSiralama] = useState<Siralama>(ilkSiralama ?? "son_tarih");
  const kapat = useCallback(() => setPanel(false), []);
  const uyumlar = useMemo<Uyumlar>(() => new Map(firsatlar.map((f) => [f.id, uygunlukOzeti(f, profil)])), [firsatlar, profil]);
  const aktifler = useMemo(
    () => sirala(filtre.arsiv ? firsatlar : firsatlar.filter((f) => !suresiGectiMi(f)), siralama, uyumlar),
    [firsatlar, filtre.arsiv, siralama, uyumlar],
  );
  const sehirler = useMemo(() => [...new Set(firsatlar.map((f) => f.sehir).filter((s): s is string => !!s))].sort((a, b) => a.localeCompare(b, "tr")), [firsatlar]);
  // Yalnızca en az bir ilanı olan üniversiteler listelenir (boş sonuç veren seçenek olmasın)
  const universiteler = useMemo(() => UNIVERSITELER.filter((u) => u.deger !== "Diğer" && firsatlar.some((f) => universiteninMi(f, u.deger))), [firsatlar]);
  // Şartsız ilanlar her seviyeye açık olduğundan tüm seviyeler her zaman seçilebilir
  const seviyeler = SEVIYE_SIRASI;
  const kurumlar = useMemo(() => [...new Set(firsatlar.map((f) => f.kurum_tipi).filter((k): k is KurumTipi => !!k))], [firsatlar]);
  // Kadro ve Yüksek lisans çipleri yalnızca bu türde ilan varsa görünür
  const turSecenekleri = TURLER
    .filter((t) => t.deger !== "yarisma" && (!YENI_TURLER.includes(t.deger) || firsatlar.some((f) => f.tur === t.deger)))
    .map((t) => (t.deger === "hackathon" ? { ...t, etiket: "Yarışmalar" } : t));
  const kayitli = new Set(kayitliIdler);
  const kaynak = sekme === "uygun" ? aktifler.filter((f) => ozettenSanaUygunMu(f, uyumlar.get(f.id) ?? null) && ilgiAlaninaUyarMi(f, profil)) : aktifler;
  const sonuc = filtrele(kaynak, filtre, q);
  const panelSayi = panelFiltreSayisi(filtre);
  const kontrolSayisi = sekme === "uygun" ? sonuc.filter((f) => uyumlar.get(f.id) === "kontrol").length : 0;

  // Liste 30'arlık sayfalarla gösterilir; sekme, arama, filtre ya da sıralama değişince ilk sayfaya dönülür
  const listeAnahtari = JSON.stringify([sekme, q, filtre, siralama]);
  const [sayfaDurumu, setSayfaDurumu] = useState({ anahtar: listeAnahtari, no: 1 });
  const sayfaSayisi = Math.max(1, Math.ceil(sonuc.length / SAYFA_BOYU));
  const sayfa = sayfaDurumu.anahtar === listeAnahtari ? Math.min(sayfaDurumu.no, sayfaSayisi) : 1;
  const sayfadakiler = sonuc.slice((sayfa - 1) * SAYFA_BOYU, sayfa * SAYFA_BOYU);
  function sayfayaGit(no: number) {
    setSayfaDurumu({ anahtar: listeAnahtari, no });
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function temizle() { setFiltre(BOS_FILTRE); setQ(""); }

  let govde;
  if (sekme === "uygun" && !profilDolu) {
    govde = (
      uye ? (
        <BosDurum baslik="Sana uygun fırsatları gör" aciklama="Okul, bölüm ve sınıf bilgini ekle; şartlarına uyan ilanları öne çıkaralım.">
          <Link href="/baslangic" className="btn-vurgu inline-flex h-11 items-center rounded-[14px] px-5 font-semibold">Profilini doldur</Link>
        </BosDurum>
      ) : (
        <BosDurum baslik="Sana uygun fırsatları gör" aciklama="Okulunu, bölümünü ve sınıfını seç; şartlarına uyan ilanları hemen gösterelim. Hesap açman gerekmez.">
          <div className="flex flex-wrap justify-center gap-2">
            <Link href="/baslangic?sonra=/firsatlar" className="btn-vurgu inline-flex h-11 items-center rounded-[14px] px-5 font-semibold">Profilini doldur</Link>
            <Link href="/giris?sonra=/firsatlar" className="cip h-11">Oturum aç</Link>
          </div>
        </BosDurum>
      )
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
        <div className="mb-3 flex items-center justify-between gap-3">
          <p className="text-sm text-[var(--soluk)]" aria-live="polite">
            {sonuc.length} fırsat{kontrolSayisi > 0 && <> · <span className="text-[var(--turuncu)]">{kontrolSayisi} tanesinde kontrol gerekli</span></>}
            {sonGuncelleme && <> · <span className="whitespace-nowrap" title="Kaynaklar her gün otomatik taranır">Son güncelleme: {sonGuncelleme}</span></>}
          </p>
          <label className="flex shrink-0 items-center gap-1.5 text-sm text-[var(--ikincil)]">
            <span className="hidden sm:inline">Sırala:</span>
            <select value={siralama} onChange={(e) => setSiralama(e.target.value as Siralama)} aria-label="Sıralama"
              className="cam h-9 rounded-full px-3 text-[13px] font-medium text-[var(--metin)] outline-none">
              <option value="son_tarih">Son tarihe göre</option>
              <option value="yeni">En yeni eklenen</option>
              {profilDolu && <option value="uygun">Bana en uygun</option>}
            </select>
          </label>
        </div>
        <div key={sekme + filtre.turler.join() + sayfa} className="flex flex-col gap-2.5">
          {sayfadakiler.map((f, i) => <FirsatKarti key={f.id} firsat={f} sira={i} uyum={uyumlar.get(f.id) ?? null} soluk={suresiGectiMi(f)} kayitliMi={kayitli.has(f.id)} />)}
        </div>
        {sayfaSayisi > 1 && (
          <nav aria-label="Sayfalar" className="mt-5 flex flex-col items-center gap-2">
            <div className="flex flex-wrap items-center justify-center gap-1.5">
              <button type="button" className="cip h-9 disabled:opacity-40" disabled={sayfa === 1} onClick={() => sayfayaGit(sayfa - 1)} aria-label="Önceki sayfa">
                <ChevronLeft className="size-4" aria-hidden />
              </button>
              {sayfaNumaralari(sayfaSayisi, sayfa).map((n, i) => n === "…"
                ? <span key={`b${i}`} className="px-1 text-sm text-[var(--soluk)]" aria-hidden>…</span>
                : (
                  <button key={n} type="button" onClick={() => sayfayaGit(n)} aria-current={n === sayfa ? "page" : undefined}
                    className={n === sayfa ? "btn-vurgu h-9 min-w-9 rounded-full px-3 text-sm font-semibold" : "cip h-9 min-w-9 justify-center"}>
                    {n}
                  </button>
                ))}
              <button type="button" className="cip h-9 disabled:opacity-40" disabled={sayfa === sayfaSayisi} onClick={() => sayfayaGit(sayfa + 1)} aria-label="Sonraki sayfa">
                <ChevronRight className="size-4" aria-hidden />
              </button>
            </div>
            <p className="text-[13px] text-[var(--soluk)]">
              {sonuc.length} fırsattan {(sayfa - 1) * SAYFA_BOYU + 1}–{Math.min(sayfa * SAYFA_BOYU, sonuc.length)} arası
            </p>
          </nav>
        )}
      </>
    );
  }

  return (
    <div>
      <div className="mb-4 flex flex-col gap-3 md:flex-row md:items-center">
        <label className="cam flex h-12 shrink-0 items-center gap-2.5 rounded-[14px] border-[var(--cizgi)] md:flex-1 px-4 transition-shadow focus-within:border-[var(--vurgu)] focus-within:shadow-[0_0_0_4px_rgba(47,91,234,0.12)]">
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
      {govde}
      <FiltrePaneli acik={panel} kapat={kapat} deger={filtre} degistir={setFiltre} sehirler={sehirler} turler={turSecenekleri} universiteler={universiteler} seviyeler={seviyeler} kurumlar={kurumlar} sonucSayisi={sonuc.length} />
    </div>
  );
}
