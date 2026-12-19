// Burs sitelerini tarar: estk.org liste sayfası (tek istek) ve bursoo.com profilleri (yalnızca yeni olanlar).
// estk.org sık isteklere karşı IP engelliyor: detay sayfalarına hiç gitmiyoruz, liste sayfasını tek seferde okuyoruz.
import { BURSOO, ESTK, bursooAdresleri, bursooAyristir, estkAlakasiz, estkAyristir, lisansaUygun, type BursSatiri } from "./ayristir";

const TARAYICI = "FirsatRadari-BursToplayici/1.0 (+https://github.com/firsat-paneli/firsat-paneli)";
const bekle = (ms: number) => new Promise((r) => setTimeout(r, ms));

export async function sayfaGetir(url: string): Promise<string> {
  const yanit = await fetch(url, { headers: { "user-agent": TARAYICI, "accept-language": "tr" }, signal: AbortSignal.timeout(20_000), cache: "no-store" });
  if (!yanit.ok) throw new Error(`${url}: HTTP ${yanit.status}`);
  return yanit.text();
}

export interface KaynakOzeti { kaynak: string; bulunan: number; alinan: number; hata?: string }

export interface ToplaSecenekleri {
  bugun: string;
  /** veritabanında zaten olan bursoo adresleri (bunlar tekrar okunmaz) */
  mevcutBursoo?: Set<string>;
  getir?: (url: string) => Promise<string>;
  bursooSinir?: number;
  bursooBekleme?: number;
  log?: (s: string) => void;
}

export async function burslariTopla({ bugun, mevcutBursoo = new Set(), getir = sayfaGetir, bursooSinir = 40, bursooBekleme = 2000, log = console.log }: ToplaSecenekleri) {
  const satirlar: BursSatiri[] = [];
  const ozet: KaynakOzeti[] = [];

  // estk.org
  try {
    const hepsi = estkAyristir(await getir(ESTK.liste), bugun);
    const uygun = hepsi.filter((s) => !estkAlakasiz(s.baslik) && !(s.son_basvuru_tarihi && s.son_basvuru_tarihi < bugun));
    satirlar.push(...uygun);
    ozet.push({ kaynak: ESTK.ad, bulunan: hepsi.length, alinan: uygun.length, ...(hepsi.length ? {} : { hata: "liste boş (sayfa yapısı değişmiş olabilir)" }) });
  } catch (e) {
    ozet.push({ kaynak: ESTK.ad, bulunan: 0, alinan: 0, hata: (e as Error).message });
  }

  // bursoo.com
  try {
    const adresler = bursooAdresleri(await getir(BURSOO.sitemap));
    const yeni = adresler.filter((u) => !mevcutBursoo.has(u)).slice(0, bursooSinir);
    let alinan = 0;
    for (const [i, url] of yeni.entries()) {
      if (i > 0) await bekle(bursooBekleme);
      try {
        const satir = bursooAyristir(await getir(url), url, bugun);
        if (satir && lisansaUygun(satir.seviyeler)) { satirlar.push(satir); alinan++; }
      } catch (e) {
        log(`bursoo ${url}: ${(e as Error).message}`);
      }
    }
    ozet.push({ kaynak: BURSOO.ad, bulunan: adresler.length, alinan, ...(adresler.length ? {} : { hata: "sitemap'te burs yok" }) });
  } catch (e) {
    ozet.push({ kaynak: BURSOO.ad, bulunan: 0, alinan: 0, hata: (e as Error).message });
  }

  return { satirlar, ozet };
}
