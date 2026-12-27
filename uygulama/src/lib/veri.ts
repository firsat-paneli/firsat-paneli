"use client";
import { useEffect, useMemo, useSyncExternalStore } from "react";
import { depo, useDepo } from "./depo";
import { firsatTamamla } from "./firsat";
import { SITE, uygulamaMi } from "./site";
import type { Firsat } from "./tipler";

type Veri = { ilanlar: Firsat[]; uretim: string | null; durum: "yukleniyor" | "hazir" | "hata" };
const YOL = "/veri/ilanlar.json", ARALIK = 30 * 60_000;
const BAS: Veri = { ilanlar: [], uretim: null, durum: "yukleniyor" };
let veri = BAS, sonDeneme = 0, suren: Promise<void> | null = null;
const dinleyiciler = new Set<() => void>();

function isle(g: unknown) {
  const x = g as { surum?: number; uretim?: string; ilanlar?: Partial<Firsat>[] } | null;
  if (x?.surum !== 1 || !x.uretim || !Array.isArray(x.ilanlar)) return false;
  if (veri.uretim && x.uretim <= veri.uretim) return true; // eldeki daha yeni
  veri = { ilanlar: x.ilanlar.map(firsatTamamla), uretim: x.uretim, durum: "hazir" };
  dinleyiciler.forEach((d) => d());
  depo.ilanlariTazele(veri.ilanlar);
  return true;
}

async function indir(adres: string, sakla = false) {
  const y = await fetch(adres, { signal: AbortSignal.timeout(20_000) });
  if (!y.ok) throw new Error(`HTTP ${y.status}`);
  const kopya = sakla ? y.clone() : null;
  const oldu = isle(await y.json());
  // Anahtar https adresidir: iPhone uygulaması kendi "capacitor://" adresiyle önbelleğe yazamaz
  if (oldu && kopya && "caches" in window) try { await (await caches.open("veri")).put(adres, kopya); } catch { /* yer yok */ }
  return oldu;
}

async function yukle() {
  let oldu = false;
  if (uygulamaMi()) {
    // Önce son indirilen, yoksa uygulamayla gelen liste; ardından internetten güncel hâli
    if (SITE) try { const c = await caches.match(SITE + YOL); if (c) oldu = isle(await c.json()); } catch { /* önbellek yok */ }
    try { oldu = (await indir(YOL)) || oldu; } catch { /* paketli liste yok */ }
    if (SITE) try { oldu = (await indir(SITE + YOL, true)) || oldu; } catch { /* çevrimdışı */ }
  } else {
    try { oldu = await indir(YOL); } catch { /* aşağıda ele alınır */ }
  }
  if (!oldu && veri.durum !== "hazir") { veri = { ...veri, durum: "hata" }; dinleyiciler.forEach((d) => d()); }
}

export function ilanlariYenile(zorla = false) {
  if (suren) return suren;
  if (!zorla && veri.durum === "hazir" && Date.now() - sonDeneme < ARALIK) return Promise.resolve();
  sonDeneme = Date.now();
  suren = yukle().finally(() => { suren = null; });
  return suren;
}

export const eldekiIlanlar = () => veri.ilanlar;

function abone(d: () => void) { dinleyiciler.add(d); return () => { dinleyiciler.delete(d); }; }
export function useIlanlar(): Veri {
  const v = useSyncExternalStore(abone, () => veri, () => BAS);
  useEffect(() => { void ilanlariYenile(); }, []);
  return v;
}
/** Listelerde kullanılır: "İlgilenmiyorum" denen ilanlar çıkarılmış hâli. */
export function useGorunenIlanlar(): Veri {
  const v = useIlanlar();
  const { gizli } = useDepo();
  return useMemo(() => {
    if (!gizli.length) return v;
    const kume = new Set(gizli);
    return { ...v, ilanlar: v.ilanlar.filter((f) => !kume.has(f.id)) };
  }, [v, gizli]);
}
