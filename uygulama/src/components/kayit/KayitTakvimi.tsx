"use client";
import { useState } from "react";
import Link from "next/link";
import { tr } from "react-day-picker/locale";
import { Calendar } from "@/components/ui/calendar";
import { ilanYolu } from "@/lib/site";
import type { FirsatTuru } from "@/lib/tipler";
import type { KayitliFirsat } from "./KaydettiklerimIstemci";

const NOKTA: Record<FirsatTuru, string> = {
  erasmus: "after:bg-blue-500", staj: "after:bg-green-500", hackathon: "after:bg-purple-500",
  burs: "after:bg-yellow-500", yarisma: "after:bg-pink-500", etkinlik: "after:bg-teal-500",
  sinav: "after:bg-red-500", duyuru: "after:bg-gray-500",
  kadro: "after:bg-violet-500", yukseklisans: "after:bg-sky-500",
};

function gun(tarih: string) {
  const [y, a, g] = tarih.split("-").map(Number);
  return new Date(y, a - 1, g);
}

function ayniGun(a: Date, b: Date) {
  return a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();
}

type Olay = { kayit: KayitliFirsat; tarih: string; ne: string };

export function KayitTakvimi({ kayitlar }: { kayitlar: KayitliFirsat[] }) {
  const [secili, setSecili] = useState<Date | undefined>();
  // Son başvuru günleri ve sınav/etkinlik günleri birlikte
  const olaylar: Olay[] = kayitlar.flatMap((k) => {
    const f = k.firsatlar;
    const l: Olay[] = [];
    if (f.son_basvuru_tarihi) l.push({ kayit: k, tarih: f.son_basvuru_tarihi, ne: "Son başvuru" });
    if (f.etkinlik_tarihi) l.push({ kayit: k, tarih: f.etkinlik_tarihi, ne: f.tur === "sinav" || f.tur === "kadro" || f.tur === "yukseklisans" ? "Sınav günü" : "Etkinlik günü" });
    return l;
  });
  const belirsiz = kayitlar.filter((k) => !k.firsatlar.son_basvuru_tarihi && !k.firsatlar.etkinlik_tarihi).length;

  const modifiers: Record<string, Date[]> = {};
  const modifiersClassNames: Record<string, string> = {};
  for (const o of olaylar) {
    const t = o.kayit.firsatlar.tur;
    (modifiers[t] ??= []).push(gun(o.tarih));
    modifiersClassNames[t] = `relative after:absolute after:bottom-1 after:left-1/2 after:size-1.5 after:-translate-x-1/2 after:rounded-full ${NOKTA[t]}`;
  }
  const oGun = secili ? olaylar.filter((o) => ayniGun(gun(o.tarih), secili)) : [];

  return (
    <div className="mx-auto w-full max-w-[560px] space-y-3">
      {/* Takvim büyük ve sayfanın ortasında: hücre boyu telefonda 40px, tablette 48px, masaüstünde 64px */}
      <div className="cam mx-auto w-fit rounded-[20px] p-2 md:p-4"><Calendar mode="single" selected={secili} onSelect={setSecili} locale={tr}
        modifiers={modifiers} modifiersClassNames={modifiersClassNames}
        className="mx-auto rounded-[16px] bg-transparent [--cell-size:--spacing(10)] sm:[--cell-size:--spacing(12)] md:[--cell-size:--spacing(16)] md:text-base" /></div>
      {!secili ? (
        <p className="text-center text-sm text-muted-foreground">Bir güne dokun, o günün son başvurularını ve sınav/etkinliklerini gör</p>
      ) : oGun.length ? (
        <ul className="cam divide-y divide-slate-900/5 overflow-hidden rounded-[20px]">
          {oGun.map((o) => (
            <li key={o.kayit.firsat_id + o.ne}>
              <Link href={ilanYolu(o.kayit.firsat_id)} className="block px-4 py-3 hover:bg-white/50">
                <span className="block text-xs font-medium text-[var(--ikincil)]">{o.ne}</span>
                <span className="font-semibold">{o.kayit.firsatlar.baslik}</span>
              </Link>
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-center text-sm text-muted-foreground">Bu gün kayıtlı bir tarih yok</p>
      )}
      {belirsiz > 0 && <p className="text-center text-xs text-muted-foreground">Tarihi belli olmayan {belirsiz} kayıt yalnızca listede görünür</p>}
    </div>
  );
}
