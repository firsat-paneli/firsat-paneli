import type { Firsat } from "./tipler";
import { TUR_ETIKET } from "./yardimcilar";

/** "Boğaziçi", "bogazici" ve "BOĞAZİÇİ" aynı sonucu versin: Türkçe küçük harf, aksansız, noktalamasız. */
export function sadelestir(s: string) {
  return s
    .toLocaleLowerCase("tr")
    .replace(/ı/g, "i")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9 ]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

// Metin ilan başına bir kez hazırlanır: her tuşta binlerce ilanı yeniden sadeleştirmek yavaştır
const metinler = new WeakMap<Firsat, string>();
function aramaMetni(f: Firsat) {
  let m = metinler.get(f);
  if (m === undefined) {
    m = " " + sadelestir([f.baslik, f.kurum, f.sehir, f.yer, TUR_ETIKET[f.tur], f.online ? "online çevrim içi" : "", ...f.uygun_bolumler, f.aciklama].filter(Boolean).join(" "));
    metinler.set(f, m);
  }
  return m;
}

/** Yazılan her sözcük ilanda bir sözcüğün başında geçmeli; sırası ve Türkçe harfleri önemli değildir. */
export function aramayaUyar(f: Firsat, arama: string) {
  const sozcukler = sadelestir(arama).split(" ").filter(Boolean);
  if (!sozcukler.length) return true;
  const m = aramaMetni(f);
  // "çift anadal" ile "çiftanadal", "iş kur" ile "işkur" bitişik ve ayrı yazılabilir
  return sozcukler.every((k) => m.includes(` ${k}`)) || (sozcukler.length > 1 && m.replace(/ /g, "").includes(sozcukler.join("")));
}
