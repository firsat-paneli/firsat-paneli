import type { Firsat } from "./tipler";
import { suresiGectiMi } from "./yardimcilar";

/** Aynı türden, tercihen aynı okuldan ya da şehirden, süresi geçmemiş en çok 3 ilan. Ortak yönü yalnızca türü olanlardan son tarihi belli olan önce gelir. */
export function benzerIlanlar(f: Firsat, hepsi: Firsat[], adet = 3): Firsat[] {
  const puan = (x: Firsat) =>
    (x.tur === f.tur ? 4 : 0) + (f.kurum && x.kurum === f.kurum ? 3 : 0) + (f.sehir && x.sehir === f.sehir ? 2 : 0) + (x.son_basvuru_tarihi ? 1 : 0);
  return hepsi
    .filter((x) => x.id !== f.id && x.baslik !== f.baslik && !suresiGectiMi(x)
      && (x.universite === "tumu" || x.universite === f.universite || f.universite !== "tumu"))
    .map((x) => ({ x, p: puan(x) }))
    .filter(({ p }) => p >= 4)
    .sort((a, b) => b.p - a.p || (a.x.son_basvuru_tarihi ?? "9").localeCompare(b.x.son_basvuru_tarihi ?? "9"))
    .slice(0, adet).map(({ x }) => x);
}
