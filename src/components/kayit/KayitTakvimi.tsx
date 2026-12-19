"use client";
import { useState } from "react";
import Link from "next/link";
import { tr } from "react-day-picker/locale";
import { Calendar } from "@/components/ui/calendar";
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

export function KayitTakvimi({ kayitlar }: { kayitlar: KayitliFirsat[] }) {
  const [secili, setSecili] = useState<Date | undefined>();
  const tarihli = kayitlar.filter((k) => k.firsatlar.son_basvuru_tarihi);
  const belirsiz = kayitlar.length - tarihli.length;

  const modifiers: Record<string, Date[]> = {};
  const modifiersClassNames: Record<string, string> = {};
  for (const k of tarihli) {
    const t = k.firsatlar.tur;
    (modifiers[t] ??= []).push(gun(k.firsatlar.son_basvuru_tarihi!));
    modifiersClassNames[t] = `relative after:absolute after:bottom-1 after:left-1/2 after:size-1.5 after:-translate-x-1/2 after:rounded-full ${NOKTA[t]}`;
  }
  const oGun = secili ? tarihli.filter((k) => ayniGun(gun(k.firsatlar.son_basvuru_tarihi!), secili)) : [];

  return (
    <div className="space-y-3">
      <div className="cam rounded-[20px] p-2 md:max-w-sm"><Calendar mode="single" selected={secili} onSelect={setSecili} locale={tr}
        modifiers={modifiers} modifiersClassNames={modifiersClassNames} className="mx-auto rounded-[16px] bg-transparent" /></div>
      {!secili ? (
        <p className="text-sm text-muted-foreground">Bir güne dokun, o günün son başvurularını gör</p>
      ) : oGun.length ? (
        <ul className="cam divide-y divide-slate-900/5 overflow-hidden rounded-[20px]">
          {oGun.map((k) => <li key={k.firsat_id}><Link href={`/firsat/${k.firsat_id}`} className="block px-4 py-3 font-semibold hover:bg-white/50">{k.firsatlar.baslik}</Link></li>)}
        </ul>
      ) : (
        <p className="text-sm text-muted-foreground">Bu gün son başvurusu olan kayıt yok</p>
      )}
      {belirsiz > 0 && <p className="text-xs text-muted-foreground">Son tarihi belirsiz {belirsiz} kayıt listede</p>}
    </div>
  );
}
