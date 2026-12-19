import { SonTarihRozeti } from "@/components/SonTarihRozeti";
import { basvuruAcilisYazisi, kalanGun, tarihYaz } from "@/lib/yardimcilar";
import type { Firsat } from "@/lib/tipler";

function Hucre({ et, tarih, rozet, bos }: { et: string; tarih: string | null; rozet?: React.ReactNode; bos: string }) {
  return (
    <div className="p-4 md:p-5">
      <div className="text-[13px] text-[var(--soluk)]">{et}</div>
      {tarih ? <div className="mt-0.5 text-[17px] font-bold tracking-tight md:text-lg">{tarihYaz(tarih)}</div>
        : <div className="belirsiz mt-1 text-sm">{bos}</div>}
      {rozet && <div className="mt-2">{rozet}</div>}
    </div>
  );
}

/** Son başvuru + (sınav/etkinlik günü ya da başvuru başlangıcı) yan yana. */
export function SonTarihKutusu({ firsat }: { firsat: Firsat }) {
  const etk = firsat.etkinlik_tarihi;
  const k = kalanGun(etk);
  const acilis = basvuruAcilisYazisi(firsat);
  return (
    <div className="cam mt-5 grid grid-cols-2 divide-x divide-slate-900/5 rounded-[20px]">
      <Hucre et="Son başvuru" tarih={firsat.son_basvuru_tarihi} bos="Son tarih: Belirsiz"
        rozet={firsat.son_basvuru_tarihi ? <SonTarihRozeti tarih={firsat.son_basvuru_tarihi} /> : undefined} />
      {etk ? (
        <Hucre et={{ sinav: "Sınav günü", kadro: "Giriş sınavı", yukseklisans: "Sınav / mülakat" }[firsat.tur as string] ?? "Etkinlik günü"} tarih={etk} bos=""
          rozet={k !== null && k >= 0 ? <span className="kalan kalan-normal">{k === 0 ? "Bugün" : `${k} gün sonra`}</span> : undefined} />
      ) : (
        <Hucre et="Başvuru başlangıcı" tarih={firsat.basvuru_baslangic_tarihi} bos="Başvuru başlangıcı: Belirsiz"
          rozet={acilis ? <span className="kalan kalan-normal">{acilis}</span> : undefined} />
      )}
    </div>
  );
}
