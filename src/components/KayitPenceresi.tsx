"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Bookmark } from "lucide-react";
import { Pencere } from "@/components/tasarim/Pencere";

/** Giriş yapmamış biri kaydetmek gibi hesap gerektiren bir şey yaptığında açılır. */
export function KayitPenceresi() {
  const yol = usePathname();
  const [neden, setNeden] = useState<string | null>(null);

  useEffect(() => {
    const dinle = (e: Event) => setNeden((e as CustomEvent<{ neden?: string }>).detail?.neden ?? "Bu fırsatı kaydet");
    window.addEventListener("kayit-iste", dinle);
    return () => window.removeEventListener("kayit-iste", dinle);
  }, []);

  if (!neden) return null;
  const sonra = `?sonra=${encodeURIComponent(yol)}`;
  return (
    <Pencere baslik={neden} kapat={() => setNeden(null)}>
      <div className="flex flex-col items-center pb-1 text-center">
        <span className="mb-3 flex size-14 items-center justify-center rounded-[18px] bg-[#2F5BEA]/10 text-[var(--vurgu)]">
          <Bookmark className="size-6" strokeWidth={1.9} aria-hidden />
        </span>
        <p className="text-[15px] text-[var(--ikincil)]">
          Kaydetmek için hesabın olmalı. Ücretsiz kayıt ol; kaydettiklerin her cihazda seninle olsun, son tarih yaklaşınca hatırlatalım.
        </p>
        <Link href={`/kayit${sonra}`} onClick={() => setNeden(null)}
          className="btn-vurgu mt-5 inline-flex h-12 w-full items-center justify-center rounded-[14px] font-semibold">Kayıt ol</Link>
        <Link href={`/giris${sonra}`} onClick={() => setNeden(null)}
          className="mt-2 inline-flex h-12 w-full items-center justify-center rounded-[14px] font-semibold text-[var(--metin)] hover:bg-slate-900/5">Oturum aç</Link>
      </div>
    </Pencere>
  );
}
