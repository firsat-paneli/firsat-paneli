"use client";
import { useSyncExternalStore } from "react";
import { Preferences } from "@capacitor/preferences";
import { firsatTamamla } from "./firsat";
import { uygulamaMi } from "./site";
import { EN_COK_HAZIRLIK, EN_UZUN_HAZIRLIK, type Hazirlik } from "./hazirlik";
import type { Firsat, KayitDurumu, Profil } from "./tipler";

/**
 * Kişisel bilgilerin tek yeri: bu cihaz. Hiçbiri sunucuya gönderilmez.
 * Tarayıcıda localStorage; uygulamada ayrıca telefonun kendi deposunda (Preferences) durur, çünkü
 * telefon yer açarken web deposunu silebilir.
 */
export interface YerelKayit { firsat_id: string; kaydetme_tarihi: string; durum: KayitDurumu; notum: string | null; firsat: Firsat; bildirilen?: number; hazirlik?: Hazirlik[]; /** Son tarih değiştiyse önceki hâli; öğrenci görünce silinir. */ eskiTarih?: string }
export interface Depo { surum: 1; profil: Profil | null; kayitlar: Record<string, YerelKayit>; hatirlatma: boolean; haftalik: boolean; profilAtlandi: boolean; gizli: string[] }

const ANAHTAR = "firsat-radari";
export const BOS: Depo = { surum: 1, profil: null, kayitlar: {}, hatirlatma: true, haftalik: false, profilAtlandi: false, gizli: [] };

let durum: Depo = BOS;
let okundu = false;
const dinleyiciler = new Set<() => void>();
const haberVer = () => dinleyiciler.forEach((d) => d());

const nesneMi = (x: unknown): x is Record<string, unknown> => !!x && typeof x === "object" && !Array.isArray(x);
const DURUMLAR: KayitDurumu[] = ["kaydedildi", "basvurdum", "sonuc_bekliyor"];
const adresMi = (u: unknown) => typeof u === "string" && /^https?:\/\//i.test(u);

function hazirlikCoz(x: unknown): Hazirlik[] | undefined {
  if (!Array.isArray(x)) return undefined;
  const liste = x.filter((y): y is Hazirlik => nesneMi(y) && typeof y.ad === "string" && !!y.ad.trim())
    .slice(0, EN_COK_HAZIRLIK).map((y) => ({ ad: y.ad.slice(0, EN_UZUN_HAZIRLIK), tamam: y.tamam === true }));
  return liste.length ? liste : undefined;
}

/** Dosyadan ya da depodan gelen metni doğrular; bozuk kayıtları atar. Tanınmıyorsa null. */
export function coz(metin: string | null): Depo | null {
  if (!metin) return null;
  let g: unknown;
  try { g = JSON.parse(metin); } catch { return null; }
  if (!nesneMi(g) || g.surum !== 1 || !nesneMi(g.kayitlar)) return null;
  const kayitlar: Depo["kayitlar"] = {};
  for (const [id, k] of Object.entries(g.kayitlar)) {
    if (!nesneMi(k) || !nesneMi(k.firsat) || k.firsat.id !== id || typeof k.firsat.baslik !== "string" || !adresMi(k.firsat.detay_linki)) continue;
    if (k.firsat.basvuru_linki != null && !adresMi(k.firsat.basvuru_linki)) continue;
    kayitlar[id] = {
      firsat_id: id, firsat: firsatTamamla(k.firsat as Partial<Firsat>),
      kaydetme_tarihi: typeof k.kaydetme_tarihi === "string" ? k.kaydetme_tarihi : new Date().toISOString(),
      durum: DURUMLAR.includes(k.durum as KayitDurumu) ? (k.durum as KayitDurumu) : "kaydedildi",
      notum: typeof k.notum === "string" ? k.notum.slice(0, 500) : null,
      bildirilen: typeof k.bildirilen === "number" ? k.bildirilen : undefined,
      hazirlik: hazirlikCoz(k.hazirlik),
      eskiTarih: typeof k.eskiTarih === "string" && /^\d{4}-\d{2}-\d{2}$/.test(k.eskiTarih) ? k.eskiTarih : undefined,
    };
  }
  const p = nesneMi(g.profil) ? g.profil : null;
  const profil = p ? ({ ...p, ilgi_alanlari: Array.isArray(p.ilgi_alanlari) ? p.ilgi_alanlari : [] } as unknown as Profil) : null;
  return { surum: 1, profil, kayitlar, hatirlatma: g.hatirlatma !== false, haftalik: g.haftalik === true, profilAtlandi: g.profilAtlandi === true, gizli: Array.isArray(g.gizli) ? g.gizli.filter((x): x is string => typeof x === "string").slice(-2000) : [] };
}

function oku() {
  if (okundu || typeof window === "undefined") return;
  okundu = true;
  try { durum = coz(localStorage.getItem(ANAHTAR)) ?? BOS; } catch { /* depo kapalı */ }
  window.addEventListener("storage", (e) => { if (e.key === ANAHTAR) { durum = coz(e.newValue) ?? BOS; haberVer(); } });
}

function yaz(yeni: Depo) {
  durum = yeni;
  const metin = JSON.stringify(yeni);
  let oldu = true;
  try { localStorage.setItem(ANAHTAR, metin); } catch { oldu = false; }
  if (uygulamaMi()) { void Preferences.set({ key: ANAHTAR, value: metin }); oldu = true; }
  haberVer();
  return oldu;
}

/** Uygulama açılışında: web deposu silinmişse telefonun deposundan geri yükler. */
export async function depoyuGeriYukle() {
  oku();
  if (!uygulamaMi()) return;
  let webVar = false;
  try { webVar = localStorage.getItem(ANAHTAR) !== null; } catch { /* depo kapalı */ }
  if (webVar) return;
  const yedek = coz((await Preferences.get({ key: ANAHTAR })).value);
  if (yedek) yaz(yedek);
}

export const depo = {
  al() { oku(); return durum; },
  guncelle(f: (d: Depo) => Depo) { oku(); return yaz(f(durum)); },
  profilYaz(profil: Profil) { return depo.guncelle((d) => ({ ...d, profil })); },
  kaydet(f: Firsat) {
    return depo.guncelle((d) => ({ ...d, kayitlar: { ...d.kayitlar, [f.id]: { firsat_id: f.id, kaydetme_tarihi: new Date().toISOString(), durum: "kaydedildi", notum: null, firsat: f } } }));
  },
  /** Verilen kayıtları siler; geri almak için silinenleri döndürür. */
  kayitlariCikar(idler: string[]) {
    oku();
    const silinen = Object.fromEntries(Object.entries(durum.kayitlar).filter(([id]) => idler.includes(id)));
    yaz({ ...durum, kayitlar: Object.fromEntries(Object.entries(durum.kayitlar).filter(([id]) => !idler.includes(id))) });
    return silinen;
  },
  kayitlariGeriKoy(silinen: Depo["kayitlar"]) { return depo.guncelle((d) => ({ ...d, kayitlar: { ...d.kayitlar, ...silinen } })); },
  cikar(id: string) { return depo.guncelle((d) => { const k = { ...d.kayitlar }; delete k[id]; return { ...d, kayitlar: k }; }); },
  kayitDegistir(id: string, degisen: Partial<YerelKayit>) {
    return depo.guncelle((d) => (d.kayitlar[id] ? { ...d, kayitlar: { ...d.kayitlar, [id]: { ...d.kayitlar[id], ...degisen } } } : d));
  },
  /** "İlgilenmiyorum": ilan listelerde görünmez, bağlantısıyla açılabilir. */
  gizle(id: string) { return depo.guncelle((d) => ({ ...d, gizli: [...d.gizli.filter((x) => x !== id), id].slice(-2000) })); },
  goster(id?: string) { return depo.guncelle((d) => ({ ...d, gizli: id ? d.gizli.filter((x) => x !== id) : [] })); },
  /** Yayındaki ilan değiştiyse (ör. süre uzadı) kayıttaki kopyayı tazeler. */
  ilanlariTazele(ilanlar: Firsat[]) {
    oku();
    const harita = new Map(ilanlar.map((f) => [f.id, f]));
    let degisti = false;
    const kayitlar = Object.fromEntries(Object.entries(durum.kayitlar).map(([id, k]) => {
      const yeni = harita.get(id);
      if (!yeni || JSON.stringify(yeni) === JSON.stringify(k.firsat)) return [id, k];
      degisti = true;
      const tarihDegisti = yeni.son_basvuru_tarihi !== k.firsat.son_basvuru_tarihi;
      // Belli bir tarih başka bir tarihe kaydıysa öğrenciye gösterilir; ilk kez belli olan ya da kaybolan tarih değişiklik sayılmaz
      const onceki = k.eskiTarih ?? k.firsat.son_basvuru_tarihi;
      const eskiTarih = !tarihDegisti ? k.eskiTarih : onceki && yeni.son_basvuru_tarihi && onceki !== yeni.son_basvuru_tarihi ? onceki : undefined;
      return [id, { ...k, firsat: yeni, bildirilen: tarihDegisti ? undefined : k.bildirilen, eskiTarih }];
    }));
    if (degisti) yaz({ ...durum, kayitlar });
  },
  /** Dosyadan ekleme: eldeki kayıtlar silinmez, dosyadakiler üstüne eklenir. Eklenen kayıt sayısını döndürür. */
  iceAktar(metin: string): number | null {
    const gelen = coz(metin);
    if (!gelen) return null;
    depo.guncelle((d) => ({ ...d, profil: gelen.profil ?? d.profil, kayitlar: { ...d.kayitlar, ...gelen.kayitlar }, gizli: [...new Set([...d.gizli, ...gelen.gizli])] }));
    return Object.keys(gelen.kayitlar).length;
  },
  disaAktar() { return JSON.stringify(depo.al()); },
  async sil() {
    durum = BOS;
    try { localStorage.removeItem(ANAHTAR); localStorage.removeItem("son_ziyaret"); } catch { /* depo kapalı */ }
    if (uygulamaMi()) await Preferences.remove({ key: ANAHTAR });
    haberVer();
  },
};

function abone(d: () => void) { dinleyiciler.add(d); return () => { dinleyiciler.delete(d); }; }
export const depoAbone = abone;
export function useDepo(): Depo { return useSyncExternalStore(abone, depo.al, () => BOS); }
const hicbir = () => () => {};
/** Sayfa tarayıcıda canlandı mı? Hazır HTML'de tarihe ya da kişiye bağlı kısım gösterilmez. */
export function useHazir() { return useSyncExternalStore(hicbir, () => true, () => false); }
