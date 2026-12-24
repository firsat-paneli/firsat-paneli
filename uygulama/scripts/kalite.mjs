// Yayın öncesi ilan kalitesi. Otomatik toplanan başlıklar ve etiketler kusurlu gelebilir; burada düzeltilir ya da gizlenir.
// Veritabanına dokunmaz: yalnızca siteye giden kopya değişir. Elle girilen ilanlara hiç karışmaz.
import { readFileSync } from "node:fs";
import { KAYNAKLAR } from "../../scripts/topla/kaynaklar.mjs";

const kucuk = (s) => (s ?? "").toLocaleLowerCase("tr").replace(/\s+/g, " ").trim();
/** Türkçe harfleri de sayan sözcük sınırı: "burs" bulunur, "bursa" bulunmaz. */
const soz = (...desenler) => new RegExp(`(?<![\\p{L}\\d])(?:${desenler.join("|")})(?![\\p{L}\\d])`, "u");

// Öğrenciye açık bir fırsat olmayan duyurular: personel işleri, sonuçlar, haberler, idari işlemler
const GIZLE = [
  soz("akademik teşvik.*", "yayın teşvik.*", "öğretim üyesi.*", "kurum içi öğretim.*", "sözleşmeli.*", "personel alım.*"),
  soz("sonu[cç](?:u|ları|lar)(?:-?\\d{4})?", "katılımcı listeler?i", "asil ve yedek.*"),
  soz("gerçekleştirildi", "düzenlendi", "tamamlandı", "sona erdi", "imzalandı", "sunuldu", "yetişiyor", "ödül aldı", "ödül kazandı", "(?:bir|iki|üç|dört|beş) ödül", "önemli artış.*"),
  soz("(?:personel|eğitim alma|ders verme) hareketlili.*"),
  soz("ikamet izni.*", "pre-college.*", "lise (?:öğrencileri|kış okulu|yaz okulu).*"),
  soz("tübitak (?:1001|1002|3005|3501|4004|4005|4007|4008).*"),
];

// Sıra önemlidir: ilk eşleşen kazanır. Yalnızca başlığa bakılır, çünkü sayfa metnindeki menüler yanıltıyor.
const TURLER = [
  ["sinav", soz("erasmus.*(?:sınav\\p{L}*|exam)")],
  ["erasmus", soz("erasmus\\+?", "mevlana", "farabi")],
  ["hackathon", soz("hackathon\\p{L}*", "hackaton\\p{L}*", "ideathon\\p{L}*", "datathon\\p{L}*")],
  ["yarisma", soz("yarışma\\p{L}*", "teknofest", "challenge")],
  ["yukseklisans", soz("lisansüstü", "(?:yüksek lisans|doktora).*(?:başvuru|kontenjan|alım|geçiş|program).*")],
  ["staj", soz("staj\\p{L}*", "işletmede mesleki eğitim.*")],
  ["burs", soz("burs", "bursu", "bursları", "burslar", "bursları?n\\p{L}*")],
  ["etkinlik", soz("kongre\\p{L}*", "konferans\\p{L}*", "panel\\p{L}*", "seminer\\p{L}*", "söyleşi\\p{L}*", "bildiri çağrısı", "zirve\\p{L}*", "webinar\\p{L}*", "buluşma\\p{L}*", "fuar\\p{L}*")],
  ["sinav", soz("kpss.*", "ales.*", "e-?yds.*", "yds.*", "yökdil.*", "sınav\\p{L}*")],
];
// Başlıkta karşılığı yoksa güvenilmeyen türler (sayfadaki tek bir sözcük bu etiketi veriyor)
const DELIL_ISTER = new Set(["kadro", "yukseklisans", "burs"]);

// Üniversitenin yalnızca kendi öğrencisine açık işlemleri
const OKULA_OZEL = soz("kurum ?içi yatay geçiş.*", "yemek bursu.*", "kısmi zamanlı.*", "çift ?anadal.*", "yandal.*", "sosyal transkript.*", ".*yüksekokulumuz.*", ".*fakültemiz.*", ".*öğrencilerimiz.*");
const HERKESE_ACIK_ERASMUS = soz("ka152", "gençlik değişimi", "mundus", "ka154");

const okullar = JSON.parse(readFileSync(new URL("../src/lib/universiteler.json", import.meta.url), "utf8")).map((u) => u.ad);
const kaynakOkulu = new Map(KAYNAKLAR.filter((k) => k.universite).map((k) => [k.id, k.universite]));
const okulu = (s) => kaynakOkulu.get(s.kaynak_id) ?? okullar.find((o) => o === s.kurum) ?? null;

const AYLAR = "Ocak|Şubat|Mart|Nisan|Mayıs|Haziran|Temmuz|Ağustos|Eylül|Ekim|Kasım|Aralık";
const EN_UZUN = 110;

/** Listeden bulaşan tarih, site adı ve özet parçalarını başlıktan ayıklar. */
export function baslikDuzelt(baslik, aciklama) {
  let b = baslik.replace(/[\u200b-\u200d\ufeff]/g, "").replace(/\s+/g, " ").trim();
  b = b.replace(/\s+\d+\s+(?:dakika|saat|gün|hafta|ay)\s+önce(?:\s+\d+)?$/i, "");
  b = b.replace(/\s+\d{1,2}[./-]\d{1,2}[./-]\d{4}(?:\s+\d{1,2}[:.]\d{2})?(?:\s+\S+\.(?:edu|gov|org|com)(?:\.tr)?)?$/i, "");
  b = b.replace(new RegExp(`^(?:${AYLAR})\\s+\\d{1,2}\\s+(?=\\S)`), "");
  // Liste kartında harf ortasında kesilmiş başlık, açıklama aynı cümleyle başlıyorsa tamamlanır
  const a = (aciklama ?? "").replace(/\s+/g, " ");
  if (b.length > 40 && a.startsWith(b) && /^\p{L}/u.test(a.slice(b.length))) b += a.slice(b.length).match(/^[^.!?¶]{0,60}(?=[\s.!?¶]|$)/u)?.[0] ?? "";
  if (b.length > EN_UZUN) {
    // Özet genellikle cümle sonundan ya da üniversite adından sonra başlar
    const yerler = [...[...b.matchAll(/[.!?](?=["”’]?\s)/g)].map((m) => m.index + 1), ...["Üniversitemiz", ...okullar].map((o) => b.indexOf(` ${o}`))];
    const yer = Math.min(...yerler.filter((i) => i > 25 && i <= EN_UZUN));
    b = Number.isFinite(yer) ? b.slice(0, yer).trim() : `${b.slice(0, EN_UZUN).replace(/\s+\S*$/, "")}…`;
  }
  if (/”/.test(b) && !/“/.test(b)) b = b.includes('"') ? b.replace(/”/g, '"') : `“${b}`;
  // "TÜrkiye cumhuriyet merkez bankası": büyük harfli başlığın bozuk küçültülmüş hâli
  if (/^\p{Lu}{2}\p{Ll}/u.test(b)) b = b.toLocaleLowerCase("tr").replace(/(?<!\p{L})\p{L}(?=\p{L}{2})/gu, (h, i, t) => (/^(?:ile|için)(?!\p{L})/u.test(t.slice(i)) ? h : h.toLocaleUpperCase("tr")));
  return b.replace(/[\s,;:–-]+$/, "") || baslik;
}

/** Tek ilanı düzeltir. Öğrenciye açık bir fırsat değilse null döner. */
export function kaliteDuzelt(s, bugun) {
  if (s.otomatik !== true) return s;
  const b = kucuk(s.baslik);
  if (GIZLE.some((d) => d.test(b))) return null;
  const y = { ...s, baslik: baslikDuzelt(s.baslik, s.aciklama) };
  if (!s.yz_islendi && !/tubitak/.test(s.kaynak_id ?? "")) { // yapay zekânın verdiği tür başlık kuralından iyidir
    const bulunan = TURLER.find(([, d]) => d.test(b))?.[0];
    if (bulunan) y.tur = bulunan;
    else if (DELIL_ISTER.has(s.tur) && !(s.tur === "kadro" && /araştırma görevlisi|öğretim (?:elemanı|görevlisi)/.test(b))) y.tur = "duyuru";
  }
  // Bir yıldan uzak "son başvuru" neredeyse her zaman projenin bitiş tarihidir
  if (s.son_basvuru_tarihi && Date.parse(s.son_basvuru_tarihi) - Date.parse(bugun) > 400 * 86_400_000) y.son_basvuru_tarihi = null;
  if (y.universite === "tumu" || !y.universite) {
    const okul = okulu(s);
    if (okul && (OKULA_OZEL.test(b) || (/erasmus/.test(b) && !HERKESE_ACIK_ERASMUS.test(b)))) y.universite = okul;
  }
  return y;
}
