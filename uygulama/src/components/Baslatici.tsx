"use client";
import { useEffect } from "react";
import { usePathname, useRouter } from "next/navigation";
import { depoAbone, depoyuGeriYukle } from "@/lib/depo";
import { gezildi } from "@/lib/gezinti";
import { bildirimTiklamasi, geriTusu, hatirlatmalariEsitle, tarayicidaHatirlat } from "@/lib/hatirlatma";
import { uygulamaMi } from "@/lib/site";
import { ilanlariYenile } from "@/lib/veri";

/** Açılışta bir kez: kayıtları geri yükle, ilanları tazele, hatırlatmaları kur, çevrimdışı desteği aç. */
export function Baslatici() {
  const router = useRouter();
  const yol = usePathname();
  useEffect(() => { gezildi(location.pathname + location.search); }, [yol]);
  useEffect(() => {
    const git = (yol: string) => router.push(yol);
    let sayac: ReturnType<typeof setTimeout>;
    const sonra = () => { clearTimeout(sayac); sayac = setTimeout(() => void hatirlatmalariEsitle(), 500); };
    const birak = depoAbone(sonra);
    const tiklamaBirak = bildirimTiklamasi(git), geriBirak = geriTusu();
    const tazele = () => { if (document.visibilityState === "visible") void ilanlariYenile().then(() => { tarayicidaHatirlat(git); sonra(); }); };
    void depoyuGeriYukle().then(() => { sonra(); tazele(); });
    document.addEventListener("visibilitychange", tazele);
    if (!uygulamaMi() && process.env.NODE_ENV === "production" && "serviceWorker" in navigator) void navigator.serviceWorker.register("/sw.js").catch(() => {});
    return () => { birak(); tiklamaBirak(); geriBirak(); clearTimeout(sayac); document.removeEventListener("visibilitychange", tazele); };
  }, [router]);
  return null;
}
