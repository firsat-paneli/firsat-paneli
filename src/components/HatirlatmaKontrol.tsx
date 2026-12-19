"use client";
import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { hatirlatmalariKontrolEt } from "@/lib/hatirlatma";

const SAAT = 60 * 60 * 1000;
const ON_DAKIKA = 10 * 60 * 1000;

export function HatirlatmaKontrol() {
  const router = useRouter();
  useEffect(() => {
    let son = 0;
    const calistir = () => {
      son = Date.now();
      hatirlatmalariKontrolEt(router.push).catch((e) => console.warn("Hatırlatma kontrolü başarısız", e));
    };
    const ilk = setTimeout(calistir, 3000);
    const aralik = setInterval(calistir, SAAT);
    const gorunur = () => {
      if (document.visibilityState === "visible" && Date.now() - son > ON_DAKIKA) calistir();
    };
    document.addEventListener("visibilitychange", gorunur);
    return () => {
      clearTimeout(ilk);
      clearInterval(aralik);
      document.removeEventListener("visibilitychange", gorunur);
    };
  }, [router]);
  return null;
}
