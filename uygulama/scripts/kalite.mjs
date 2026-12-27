// Yayın öncesi ilan kalitesi. Otomatik toplanan başlıklar ve etiketler kusurlu gelebilir; burada düzeltilir ya da gizlenir.
// Veritabanına dokunmaz: yalnızca siteye giden kopya değişir. Elle girilen ilanlara hiç karışmaz.
import { readFileSync } from "node:fs";
import { KAYNAKLAR } from "../../scripts/topla/kaynaklar.mjs";

const kucuk = (s) => (s ?? "").toLocaleLowerCase("tr").replace(/\s+/g, " ").trim();
/** Türkçe harfleri de sayan sözcük sınırı: "burs" bulunur, "bursa" bulunmaz. */
const soz = (...desenler) => new RegExp(`(?<![\\p{L}\\d])(?:${desenler.join("|")})(?![\\p{L}\\d])`, "u");

// Öğrenciye açık bir fırsat olmayan duyurular: personel işleri, sonuçlar, haberler, idari işlemler
const GIZLE = [
  /(?:tez|doktora|lisans) savunma|savunma sınav|tez izleme|tik (?:rapor|sunum|toplant)|seminer sunu/, // enstitülerin iç duyuruları; öğrenci adı da içerebiliyor
  soz("akademik teşvik.*", "yayın teşvik.*", "öğretim üyesi.*", "kurum içi öğretim.*", "sözleşmeli.*", "personel alım.*"),
  soz("sonu[cç](?:u|ları|lar)(?:-?\\d{4})?", "katılımcı listeler?i", "asil ve yedek.*", "değerlendirme tablosu.*", "ön değerlendirme.*"),
  soz("gerçekleştirildi", "düzenlendi", "tamamlandı", "sona erdi", "imzalandı", "sunuldu", "yetişiyor", "ödül aldı", "ödül kazandı", "buluşturdu", "tamamladı", "paylaşıldı", "başarısı", "konuk editör.*", "iş birliği adımları", "program daha eklendi", "madalya", "ödülle döndü", "ödül$", "ödül töreni.*", "ele alındı", "(?:bir|iki|üç|dört|beş) ödül", "önemli artış.*"),
  soz("(?:personel|eğitim alma|ders verme) hareketlili.*"),
  soz("ikamet izni.*", "pre-college.*", "lise (?:öğrencileri|kış okulu|yaz okulu).*"),
  soz("(?:kamu |sıra tahsisli )konut.*", "konut başvuru.*", "yönetmeliğ.*", "patent başvurularında.*", "dikkat çeken yükseliş", "azami (?:öğrenim )?süre.*", "azami öğrenim.*", "dönem sonu proje sergisi", "öğrenciler(?:in)?den .* girişimi"),
  // Akademisyen ve şirketlere yönelik araştırma çağrıları
  soz("era4health.*", "[iı]ra-sme.*", "ikili [iİi]̇?ş ?birliği.*", "adep", "uluslararası ortak çağrı.*", "ortak uluslararası çağrı.*", "22(?:32|47)(?:-[abd])?(?: ve 2232-b)? program.*", "uluslararası araştırmacı.*"),
  soz("üniversitemiz$", "bir ilk", "için uluslararası proje$", "öğrencilerimiz (?:\\p{L}+[’'](?:de|da|te|ta) )?düzenlenen.*", "banka hesap.*"),
  // Birim sitelerindeki haberler ve kayıtlı öğrencinin iç işleri
  soz("yer aldı", "yerimizi aldık", "bilgilendirdik.*", "a road to.*", "program açma.*", "geliştirecek$", "öğrenci temsilcili.*", "[ıi]pard.*", "tez ödülleri.*", "mezuniyeti?miz", "girişimi$", "bir araya geldi", "katıldı", "dayanışması", "whatsapp.*", "hibe durum.*", "hak kazanan.*", "mezuniyeti hakkında", "tez(?:/proje)? (?:konu|savunma).*", "yeterlik sınav.*"),
  soz("sınav (?:program|bilgi|yer).*", "bilim sınavı ve mülakat.*", "değerlendirme liste.*", "önemli tarihler.*", "firma başvuruları.*", "e-posta adresi.*", "başvuru sistemi (?:hakkında|değişikliği).*", "online başvuru(?:ları|lar)? hakkında", "başvuru bağlantısı"),
  // Başvurusu bitmiş işlerin duyuruları, İngilizce haber başlıkları ve yalnızca bölüm tanıtan sayfalar
  soz("başvuran adaylar.*mülakat.*", "başvuru yapan öğrenci.*", "sonuç belge.*", "sınıf listeler?i", "nihai liste.*", "sınav[ıi]na girecek.*", "sınav[ıi] yer.*", "yeterlili?k sınav.*", "program[ıi] öğrencilerinin dikkatine", "gerçekleşti", "süreç izleme.*", "(?:meeting|event|seminar) held", "discussed"),
  soz("bap .*çağrı.*", "1007 program.*", "teklif çağrısı proje toplantı.*", "yüzme havuzu", "üniversite tanıtım gün.*", "güz dönemi sosyal transkript.*", "araştırma merkezi hk\\.?$"),
  soz("güz dönemi (?:başvuruları )?(?:fen|sosyal|sağlık|eğitim) bilimleri enstitüsü"),
  /^[\p{L}\s,]+ (?:tezli |tezsiz )?yüksek lisans$/u,
  /^https?:/,
  soz("tübitak (?:1001|1002|3005|3501|4004|4005|4007|4008).*"),
];

// Sıra önemlidir: ilk eşleşen kazanır. Yalnızca başlığa bakılır, çünkü sayfa metnindeki menüler yanıltıyor.
const TURLER = [
  ["sinav", soz("erasmus.*(?:sınav\\p{L}*|exam)")],
  ["erasmus", soz("erasmus\\+?", "ka ?1[37]1(?:-.*)?", "(?:staj|öğrenim) hareketlili.*", "mevlana", "farabi")],
  ["hackathon", soz("hackathon\\p{L}*", "hackaton\\p{L}*", "ideathon\\p{L}*", "datathon\\p{L}*")],
  ["yarisma", soz("yarışma\\p{L}*", "teknofest", "challenge")],
  ["yukseklisans", soz("lisansüstü", "enstitüsü .*(?:başvuru|öğrenci alım|kontenjan|yatay geçiş).*", "tezs?li.*(?:başvuru|öğrenci alım).*", "bahar (?:yarıyılı|dönemi) .*öğrenci alım.*", "bahar başvuru dönemi", "(?:yüksek lisans|doktora).*(?:başvuru|kontenjan|alım|geçiş|program|kabul|ilan).*")],
  ["staj", soz("staj\\p{L}*", "[iı]ntern(?:ship)?", "işletmede mesleki eğitim.*")],
  ["burs", soz("burs", "bursu", "bursları", "burslar", "bursları?n\\p{L}*")],
  ["etkinlik", soz("kongre\\p{L}*", "konferans\\p{L}*", "panel\\p{L}*", "seminer\\p{L}*", "söyleşi\\p{L}*", "bildiri çağrısı", "zirve\\p{L}*", "webinar\\p{L}*", "buluşma\\p{L}*", "fuar\\p{L}*")],
  ["sinav", soz("kpss.*", "ales.*", "e-?yds.*", "yds.*", "yökdil.*", "sınav\\p{L}*")],
];
// Başlıkta karşılığı yoksa güvenilmeyen türler (sayfadaki tek bir sözcük bu etiketi veriyor)
const DELIL_ISTER = new Set(["kadro", "yukseklisans", "burs", "sinav"]);
// Enstitü duyurularından yalnızca başvuruya çağıranlar ilandır; seminer, toplantı, takvim duyuruları değildir
const BASVURUYA_CAGRI = /başvur|geçiş|alım|kontenjan|kabul|ilan|burs|çağrı|program(?:ı|ları)?$|…$/;

// Üniversitenin yalnızca kendi öğrencisine açık işlemleri
const OKULA_OZEL = soz("kurum ?içi yatay geçiş.*", "iş ?kur gençlik programı.*", "yemek bursu.*", "kısmi zamanlı.*", "tez döneminde.*", "çift ?anadal.*", "yandal.*", "sosyal transkript.*", ".*yüksekokulumuz.*", ".*fakültemiz.*", ".*öğrencilerimiz.*", "akran kariyer.*", "kariyerini planlayalım.*", "topluluğu .*yarışma.*", "yılbaşı temalı.*");
const HERKESE_ACIK_ERASMUS = soz("ka152", "gençlik değişimi", "mundus", "ka154");

const okullar = JSON.parse(readFileSync(new URL("../src/lib/universiteler.json", import.meta.url), "utf8")).map((u) => u.ad);
const kaynakOkulu = new Map(KAYNAKLAR.filter((k) => k.universite).map((k) => [k.id, k.universite]));
const okulu = (s) => kaynakOkulu.get(s.kaynak_id) ?? okullar.find((o) => o === s.kurum) ?? null;

const AYLAR = "Ocak|Şubat|Mart|Nisan|Mayıs|Haziran|Temmuz|Ağustos|Eylül|Ekim|Kasım|Aralık";
const EN_UZUN = 110;

/** Listeden bulaşan tarih, site adı ve özet parçalarını başlıktan ayıklar. */
export function baslikDuzelt(baslik, aciklama) {
  let b = baslik.replace(/[\u200b-\u200d\ufeff]/g, "").replace(/\s+/g, " ").trim();
  b = b.replace(/20\d{2}-\d-tr\d{2}-ka\d+-\p{L}+-\d+\s*(?:(?:no.?lu|numaralı)\s+)?(?:projesi|projeden|proje)?\s*/iu, "Erasmus+ ").replace(/^Erasmus\+ (?=.*erasmus)/i, ""); // proje numarası okura bir şey söylemez
  b = b.replace(/^(?:değerli|sevgili|sayın) (?:[\p{L}]+ ){0,2}(?:öğrenciler\p{L}*|adaylar\p{L}*)\s*[,!:]\s*(?=.{15})/iu, "").replace(/^Yeni (?=\d{4})/, "");
  b = b.replace(/^-(20\d{2})(?=\s)/, (_, y) => `${y - 1}-${y}`); // "2026-2027"nin başı kopmuş
  b = b.replace(/^kurum (?:[iİ]çi|dışı)\s+(?!yatay)(?=\S+\s+\S)/iu, "").replace(/^(\d{1,2}) (\p{L}+) (\d{4}), \p{L}+\s+(?=\S)/u, "");
  b = b.replace(/\s+\d+\s+(?:dakika|saat|gün|hafta|ay)\s+önce(?:\s+\d+)?$/i, "");
  b = b.replace(/\s+\d{1,2}[./-]\d{1,2}[./-]\d{4}(?:\s+\d{1,2}[:.]\d{2})?(?:\s+\S+\.(?:edu|gov|org|com)(?:\.tr)?)?$/i, "");
  b = b.replace(/^(?:genel|duyuru)?\s*\d{1,2}[./]\d{1,2}[./]\d{4}\s+(?=\p{L})(?!tarih)/iu, "");
  b = b.replace(new RegExp(`^(?:${AYLAR})\\s+\\d{1,2}\\s+(?=\\S)`), "");
  // Liste kartında harf ortasında kesilmiş başlık, açıklama aynı cümleyle başlıyorsa tamamlanır
  const a = (aciklama ?? "").replace(/\s+/g, " ");
  if (b.length > 40 && a.startsWith(b) && /^\p{L}/u.test(a.slice(b.length))) b += a.slice(b.length).match(/^[^.!?¶]{0,60}(?=[\s.!?¶]|$)/u)?.[0] ?? "";
  // Tamamlanamıyorsa (bazı siteler tam 80 harfte keser) yarım kalan son sözcük atılır ("... Lisansüstü Programlara Öğrenc")
  const son = b.match(/^(.{40,})\s(\p{L}+)$/su);
  if (son && a.includes(son[1]) && (a.includes(`${b}...`) || (b.length === 80 && !kucuk(a).split(/[^\p{L}\d]+/u).includes(kucuk(son[2]))))) b = `${son[1]}…`;
  // Uzun başlıkta önce kalıp sözler kısalır ki sondaki "Yabancı Uyruklu" gibi ayırt edici bilgi kesilmesin
  if (b.length > EN_UZUN) b = b.replace(/(20\d{2}\s?[-–/]\s?20\d{2})\s+(?:Eğitim[\s-]*Öğretim|Akademik|Eğitim)\s+(?:Yılı\s+)?/iu, "$1 ").replace(/(?<=Bahar|Güz)\s+Yarıyılı/iu, "");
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

const AY = "(?:oca|şub|mar|nis|may|haz|tem|ağu|eyl|eki|kas|ara)\\p{L}*\\.?";
const YIL = "(?:\\s+\\d{4}(?!\\s*-\\s*\\d))?"; // "2026-2027" öğretim yılına dokunmaz
const GUN = "(?:(?:pzt|pts|sal|çar|per|cum|cmt|paz)\\p{L}*\\s+)?";
// Sayfanın üst kısmından açıklamaya karışan parçalar: tarih, saat, menü sözcükleri
const BAS_GURULTU = new RegExp(`^(?:${GUN}\\d{1,2}\\s+${AY},?${YIL}|${GUN}${AY}\\s+\\d{1,2}(?!\\d)${YIL}|\\(?\\d{1,2}[./]\\d{1,2}[./]\\d{4}\\)?|\\d{1,2}:\\d{2}(?::\\d{2})?|20\\d{2}(?!\\s*-|\\p{L})(?=\\s+\\d)|\\d{1,4}(?=\\s*$)`
  + "|(?:duyuru(?:lar)?|genel duyurular|öğrenci duyuruları|ana ?sayfa|kurum (?:dışı|içi)|tüm duyurulara dön|geri dön|\\d+ (?:okunma|görüntüleme)|yapılış tarihi|tweet|güncel|genel|detaylar|devamını oku|geriye dön|görüntüle|yazdır|\\+ -|\\d+ görüntülenme|paylaş|a\\+|a-|yayın tarihi|son duyurular|basın ve halkla [iİ]lişkiler koordinatörlüğü|(?:duyuru )?[iİ]çin tıklayınız)(?![\\p{L}])|[\\s:;,.…>/|·–—-]+)", "iu");

/** Açıklamanın başındaki tarih, menü ve yinelenen başlığı atar. Geriye anlamlı metin kalmazsa null. */
export function aciklamaDuzelt(aciklama, ...basliklar) {
  let a = (aciklama ?? "").replace(/[\u200b-\u200d\ufeff]/g, "").replace(/\s+/g, " ").trim();
  const adlar = basliklar.map((b) => b.replace(/…$/, "").replace(/\s+/g, " ").trim()).filter((b) => b.length > 5);
  for (let once = null; once !== a;) {
    once = a;
    a = a.replace(BAS_GURULTU, "").replace(/^(?:Pazartesi|Salı|Çarşamba|Perşembe|Cuma|Cumartesi|Pazar),?\s+(?=\d{1,2}:|\p{Lu})/u, "");
    for (const b of adlar) {
      const m = a.match(/^(?:\d{1,5}\s+)?/)[0].length; // başlıktan önceki görüntülenme sayısı
      const kalan = [m, 0].map((i) => (a.slice(i, i + b.length).toLocaleLowerCase("tr") === b.toLocaleLowerCase("tr") ? a.slice(i + b.length).trim() : null)).find((x) => x !== null);
      // Cümle başlıkla başlayıp sürüyorsa ("... başvuruları başlamıştır") bölünmez
      if (kalan !== undefined && (!/^\p{Ll}/u.test(kalan) || /^(?:için tıkla|devamını oku)/i.test(kalan))) a = kalan;
    }
  }
  a = a.split(/(?:^|\s)(?:Son Duyurular|Diğer Duyurular|Benzer Duyurular|Tüm Duyurular|HIZLI ERİŞİM|RAKAMLARLA|Erişilebilirlik Araçları|HABERDAR OLUN|Köklü geçmiş|©)(?!\p{L})/u)[0];
  // Yalnızca "tıklayınız" yinelemesi, adres, telefon ya da sitenin genel tanıtımı ilan hakkında bilgi vermez
  a = a.replace(/(?:ayrıntılı|detaylı) bilgi(?: için tıklayınız)?\.?(?:\s*duyuru\s*\d{1,2} \p{L}+ \d{4})?/giu, " ").replace(/\s+/g, " ").trim();
  if (/resmi web sitesi\.|güncel bilgiler, haberler ve duyurular\.|^telefon\s*:|^\S+ mah\. |^FORMLAR /i.test(a.slice(0, 160))) return null;
  a = a.replace(/\s+(?:paylaş|detaylar|devamını oku|için tıklayınız\.*)\s*:?\s*$/i, "").trim();
  // Başlığın kesilmiş hâlinden ibaretse bilgi taşımaz
  const oz = (x) => x.toLocaleLowerCase("tr").replace(/[^\p{L}\d]+/gu, "");
  if (a.length < 40 || adlar.some((b) => oz(b).startsWith(oz(a)))) return null;
  return a;
}

/** Başlıkta günü yazan ve son 60 gün içinde geçmiş etkinlik mi? ("DevFest, 19 Aralık'ta Merinos'ta") */
function gunuGecti(baslik, bugun) {
  const m = baslik.match(new RegExp(`(?<!\\d)(\\d{1,2}) (${AYLAR})[’']?(?:de|da|te|ta)(?!\\p{L})`, "u"));
  if (!m) return false;
  const fark = (Date.parse(bugun) - Date.UTC(+bugun.slice(0, 4), AYLAR.split("|").indexOf(m[2]), +m[1])) / 86_400_000;
  return fark > 0 && fark <= 60;
}

/** Başlıktaki öğretim yılı bitmiş mi? ("2025-2026 Güz Dönemi": 1 Eylül 2026'dan sonra eskidir) */
function donemiGecti(baslik, bugun) {
  const yillar = [...baslik.matchAll(/(20\d{2})\s?[-–/]\s?(20\d{2})(?!\d)/g)].map((m) => +m[2]);
  return yillar.length > 0 && `${Math.max(...yillar)}-09-01` <= bugun;
}

/** Tek ilanı düzeltir. Öğrenciye açık bir fırsat değilse null döner. */
export function kaliteDuzelt(s, bugun) {
  // Toplayıcının eklediği enstitü adı ("Fen Bilimleri Enstitüsü: …") başlık kurallarını etkilemesin
  const [, enstitu, baslik] = /^(\p{L}+ Bilimler\p{L}* Enstitüsü: )(.+)$/u.exec(s.baslik) ?? [];
  if (!enstitu) return duzelt(s, bugun);
  const y = duzelt({ ...s, baslik }, bugun);
  return y && { ...y, baslik: enstitu + y.baslik };
}

function duzelt(s, bugun) {
  if (s.otomatik !== true) return s;
  const b = kucuk(s.baslik);
  if (GIZLE.some((d) => d.test(b))) return null;
  if (/(?:değerli|sayın) (?:akademisyen|öğretim (?:üye|eleman)|hocalar)/i.test((s.aciklama ?? "").slice(0, 120))) return null; // akademisyenlere yazılmış
  const metin = kucuk(s.aciklama).slice(0, 500);
  if (/öğrenci (?:alımı|kabulü) yapılmayacak/.test(metin)) return null;
  // Olup bitmiş programın haberi: başlık belli etmese de metin geçmiş zamanla anlatır
  if (!s.son_basvuru_tarihi && !(s.etkinlik_tarihi >= bugun) && !BASVURUYA_CAGRI.test(b) && /(?:ele alındı|gerçekleştirildi|düzenlendi|ilgi gösterdiği programda)(?!\p{L})/u.test(metin)) return null;
  if (!s.son_basvuru_tarihi && !(s.etkinlik_tarihi >= bugun) && (gunuGecti(s.baslik, bugun) || donemiGecti(s.baslik, bugun))) return null;
  const baslik = baslikDuzelt(s.baslik, s.aciklama);
  if (/(?<!\p{L})(?:ile|ve|olarak)$/u.test(baslik)) return null; // cümlenin yarısı: ne olduğu anlaşılmıyor
  const y = { ...s, baslik, aciklama: aciklamaDuzelt(s.aciklama, s.baslik, baslik) };
  if (!s.yz_islendi && !/tubitak/.test(s.kaynak_id ?? "")) { // yapay zekânın verdiği tür başlık kuralından iyidir
    const bulunan = TURLER.find(([, d]) => d.test(b))?.[0];
    if (bulunan) y.tur = bulunan;
    else if (DELIL_ISTER.has(s.tur) && !(s.tur === "kadro" && /araştırma görevlisi|öğretim (?:elemanı|görevlisi)/.test(b))) y.tur = "duyuru";
  }
  if (y.tur === "yukseklisans" && !BASVURUYA_CAGRI.test(b)) return null;
  // On aydan uzak "son başvuru" neredeyse her zaman projenin bitiş tarihidir
  if (s.son_basvuru_tarihi && Date.parse(s.son_basvuru_tarihi) - Date.parse(bugun) > 300 * 86_400_000) y.son_basvuru_tarihi = null;
  // Başvurusu süren ilanda geçmiş "etkinlik günü" sayfanın yayın ya da menü tarihidir
  if (y.son_basvuru_tarihi >= bugun && s.etkinlik_tarihi < bugun) y.etkinlik_tarihi = null;
  if (HERKESE_ACIK_ERASMUS.test(b)) y.universite = "tumu";
  if (y.universite === "tumu" || !y.universite) {
    const okul = okulu(s);
    if (okul && (OKULA_OZEL.test(b) || (/erasmus/.test(b) && !HERKESE_ACIK_ERASMUS.test(b)))) y.universite = okul;
  }
  return y;
}
