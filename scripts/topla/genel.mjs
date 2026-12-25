// Farklı yapıdaki siteler için genel ayrıştırıcı (MCBÜ, Balıkesir Üniversitesi, Uludağ, hackathon siteleri).
// Siteye özel seçici yazmak yerine:
//   liste: sayfadaki bağlantılardan kaynağın "detay" desenine uyanları alır,
//   detay: en çok paragraf metni içeren bloğu ana içerik sayılır (menü ve alt bilgi dışarıda kalır).
// Site tasarımı değişse bile bağlantı adresi deseni genellikle aynı kaldığı için bu yöntem dayanıklıdır.
import * as cheerio from "cheerio";

const temiz = (s) => (s ?? "").replace(/\s+/g, " ").trim();

/** Öğenin metni; iç içe öğeler arasına boşluk koyarak ("ARA 17 2026" "ARA172026" olmasın). */
function aralikliMetin($, e) {
  const parcalar = [];
  $(e).find("*").addBack().contents().each((_, n) => { if (n.type === "text") parcalar.push(n.data); });
  return temiz(parcalar.join(" "));
}

const BAS_TARIH = /^(\d{1,2}[./]\d{1,2}[./]\d{4}|\d{1,2} \d{1,2} 20\d{2}(?=\s)|\d{1,2}\s+[A-Za-zÇĞİÖŞÜçğıöşü]{3,8}\.?\s+\d{4}(?!\s?[-–/]\s?20\d{2})(?:,?\s+(?:pazartesi|salı|çarşamba|perşembe|cumartesi|cuma|pazar)(?=\s))?|[A-Za-zÇĞİÖŞÜçğıöşü]{3}\.?\s*\d{1,2}\s*\d{4})\s*/i;
// Sondaki tarih; ardından görüntülenme/yorum sayısı gelebilir: "… 01 Aralık 2026 239", "… 11 Aralık, 2026"
const SON_TARIH = /\s*[-–|·,]?\s*(\d{1,2}[./-]\d{1,2}[./-]\d{4}|\d{1,2}\s+[A-Za-zÇĞİÖŞÜçğıöşü]{3,8}\.?,?\s+\d{4})(\s+\d{1,2}:\d{2})?(\s+\d{1,6})?$/;
// Liste kartında başlığın arkasına özet eklenmişse, başlığın bittiği yerdeki tipik son sözcükler
const BASLIK_SONU = /^(.{15,140}(?<=\s)(başladı|başlıyor|başlamıştır|başlamaktadır|açıldı|açılmıştır|uzatıldı|devam ediyor|duyurusu|duyuru|hakkında|ilanı|ilanları|programı|programları|başvuruları|bursu|bursları|yarışması|çağrısı|yapılacak|düzenleniyor|düzenlenecek)[!.]?)\s+(?=[A-ZÇĞİÖŞÜ0-9])/i;
const OZEL_AD = new Map(["ingilizce", "almanca", "fransızca", "türkçe", "arapça", "rusça", "erasmus", "türkiye", "avrupa", "farabi", "mevlana"].map((k) => [k, k.charAt(0).toLocaleUpperCase("tr") + k.slice(1)]));
const KISALTMA = new Set(["ÖSYM", "YÖK", "KPSS", "ALES", "YDS", "YÖKDİL", "TÜBİTAK", "BANÜ", "MCBÜ", "ODTÜ", "İTÜ", "YTÜ", "İŞKUR", "TEV", "KYK", "AB", "ABD", "TC", "T.C.", "GSB", "MEB", "AR-GE", "TEKNOFEST", "TÜSEB", "KOSGEB", "ERASMUS+", "KA131", "KA152", "KA171", "FPV", "YLSY", "II", "III", "IV", "VI"]);

/** TAMAMI BÜYÜK harfli başlığı cümle düzenine çevirir; kısaltmalar ve roma rakamları korunur. */
export function buyukHarfDuzelt(t) {
  const harfler = t.replace(/[^A-Za-zÇĞİÖŞÜçğıöşü]/g, "");
  if (harfler.length < 12 || harfler.replace(/[^a-zçğıöşü]/g, "").length / harfler.length > 0.2) return t;
  let ilk = true;
  return t.split(/(\s+)/).map((k) => {
    if (/^\s+$/.test(k) || !/[A-Za-zÇĞİÖŞÜçğıöşü]/.test(k)) return k;
    const sade = k.replace(/[(),:;!?"“”]/g, "");
    if (KISALTMA.has(sade.toLocaleUpperCase("tr"))) { ilk = false; return k; }
    const kucuk = k.toLocaleLowerCase("tr").replace(/[a-zçğıöşü]+/g, (w) => OZEL_AD.get(w) ?? w);
    const sonuc = ilk ? kucuk.replace(/^([^a-zçğıöşü]*)([a-zçğıöşü])/, (_, on, h) => on + h.toLocaleUpperCase("tr")) : kucuk;
    ilk = false;
    return sonuc;
  }).join("");
}

/** Kart başlığından tarih, sayaç, özet ve "devamı" gibi ekleri ayıklar. */
export function baslikTemizle(b) {
  let t = temiz(b.replace(/[\u200b-\u200d\ufeff]/g, ""));
  t = t.replace(/^(öğrenc[iİ]|genel|akadem[iİ]k|[iİ]dar[iİ]|duyuru)\s+(?=\d{1,2}[./]\d{1,2}[./]\d{4}\s)/i, "").replace(BAS_TARIH, "");
  t = t.replace(/^\d{1,2}\s+(oca|şub|mar|nis|may|haz|tem|ağu|eyl|eki|kas|ara)[a-zçğıöşü]*\.?\s+(?=[A-ZÇĞİÖŞÜ0-9])/i, ""); // "14 Ara. Umre…"
  t = t.replace(/\s*(detaylı bilgi için tıklayınız|devamını oku|devamı|incele|görüntüle)\.?$/i, "");
  t = t.replace(/\s+\d{1,3}\s+(dakika|saat|gün|hafta|ay) önce(\s+\d+)?$/i, "").replace(SON_TARIH, "");
  // Ortada "…" varsa arkasındaki her şey (kısaltılmış özet, tarih, sayaç) başlığa ait değildir
  // (Sondaki "…" de kısaltılmış özet işaretidir: başlıklar genellikle kısaltılmaz, özetler kısaltılır.)
  const kesik = /\s*(\.\.\.|…)/.exec(t);
  if (kesik && (kesik.index + kesik[0].length < t.length || kesik.index > 60)) {
    const once = t.slice(0, kesik.index);
    const bas = BASLIK_SONU.exec(once + " X");
    t = bas ? bas[1] : once;
  } else if (t.length > 110) {
    const bas = BASLIK_SONU.exec(t);
    if (bas && bas[1].length >= 25) t = bas[1];
  }
  t = t.replace(/\s*(\.\.\.|…)$/, "").replace(/(?<=yarışması)\s+başvuru aşaması$/i, "").replace(/\s+[!]$/, "!").trim();
  t = t.replace(/^yeni\s+(?=(?:ocak|şubat|mart|nisan|mayıs|haziran|temmuz|ağustos|eylül|ekim|kasım|aralık)\s+20\d{2})/i, ""); // "Yeni" rozeti
  return buyukHarfDuzelt(t);
}

/** Metindeki düğme ve sayaç satırları: "Yazdır", "A A", "547 görüntülenme", "Yayınlanma Tarihi: …". */
const GURULTU = /^([+\-–|•\s]*|a|a a|a[+-]|geri( dön)?|görüntüle|yazdır|paylaş|ekler|duyuru|haber|etkinlik|menüyü kapat|tüm duyurulara dön|tweet|pm|am|kurum (dışı|içi)|(yapılış|yayın) tarihi.*|\d+|(\d+\s*)?(görüntülen|okun|gösterim)\S*( sayısı)?\s*:?\s*\d*|((ilk )?yayın\S*|eklenme|güncelle(n)?me|oluşturulma) tarihi?\s*:?.{0,40}|\d{1,2} \p{L}+ \d{4}(,? \p{L}+)?( \d{1,2}:\d{2})?|(son )?güncelleme\s*:.{0,40})$/iu;

/** Kullanıcıya gösterilecek açıklama metni: gürültü satırları ve baştaki başlık tekrarı atılır. */
export function aciklamaMetni(metin, baslik) {
  const b = katla(baslik);
  const satirlar = metin.split("\n").filter((s) => !GURULTU.test(s.trim()));
  while (satirlar.length && (katla(satirlar[0]) === b || yayinTarihi(satirlar[0]) && satirlar[0].length < 35)) satirlar.shift();
  return satirlar.join("\n");
}

/** Kart başlığı ile sayfadaki başlıktan doğrusunu seçer: kartta özet karışmış ya da sözcük ortasında kesilmiş olabilir. */
export function baslikSec(kart, sayfa) {
  const k = kart.toLocaleLowerCase("tr"), s = sayfa.toLocaleLowerCase("tr");
  if (sayfa.length >= 12 && sayfa.length <= 160 && k !== s) {
    if ((k.startsWith(s) || k.endsWith(s)) && sayfa.length >= 20) return sayfa; // kart = başlık + özet ya da "Yeni" gibi etiket + başlık
    if (kart.length >= 20 && s.endsWith(k) && s.length - k.length <= 6) return sayfa; // kartta baştaki yıl kopmuş: "-2027 Akademik Yılı…"
    if (kart.length >= 30 && s.startsWith(k) && /^\p{L}/u.test(sayfa.slice(kart.length))) return sayfa; // kart kesik
  }
  if (kart.length >= 10 && !/(\.\.\.|…)$/.test(kart)) return kart;
  return sayfa || kart;
}

/** Bir ilan değil, sitenin kategori/liste sayfası başlığı mı? ("Burs Duyuruları", "Tüm Haberler") */
export const GENEL_BASLIK = /^(tüm |güncel |son |diğer )?(burs|staj|erasmus|kariyer|öğrenci|genel|akademik|idari|etkinlik|sınav|enstitü|fakülte|bölüm)?\s*(duyuru(lar|ları)?|ilan(lar|ları)?|haber(ler|leri)?|etkinlik(ler|leri)?|bursları|stajları|fırsatları|arşiv(i)?)$/i;
const iki = (n) => String(n).padStart(2, "0");

const AYLAR = ["ocak", "şubat", "mart", "nisan", "mayıs", "haziran", "temmuz", "ağustos", "eylül", "ekim", "kasım", "aralık"];
const KISA = ["oca", "şub", "mar", "nis", "may", "haz", "tem", "ağu", "eyl", "eki", "kas", "ara"];
const ING = ["january", "february", "march", "april", "may", "june", "july", "august", "september", "october", "november", "december"];

function iso(g, a, y) {
  const d = new Date(Date.UTC(+y, a - 1, +g));
  if (+y < 2020 || +y > 2100 || d.getUTCMonth() !== a - 1) return null;
  return `${y}-${iki(a)}-${iki(g)}`;
}
const ayNo = (s) => {
  const k = s.toLocaleLowerCase("tr").replace(/\.$/, "");
  const i = AYLAR.indexOf(k);
  if (i >= 0) return i + 1;
  const j = KISA.indexOf(k.slice(0, 3));
  return j >= 0 ? j + 1 : 0;
};

/** Kısa yayın tarihi biçimleri: "16.12.2026", "16 Ara 2026", "ARA 17 2026", "19 Kasım 2026". */
export function yayinTarihi(s, bugun = new Date().toISOString().slice(0, 10)) {
  const t = ingilizceyiCevir(s);
  let m = /(\d{1,2})[./](\d{1,2})[./](\d{4})/.exec(t);
  if (m) return iso(m[1], +m[2], m[3]);
  m = /(\d{1,2})\s+([A-Za-zÇĞİÖŞÜçğıöşü]{3,8})\.?\s+(?:(?:pazartesi|salı|çarşamba|perşembe|cumartesi|cuma|pazar),?\s+)?(\d{4})(?!\s?[-–/]\s?20\d{2})/i.exec(t);
  if (m && ayNo(m[2])) return iso(m[1], ayNo(m[2]), m[3]);
  // Takvim yaprağının ardından akademik yıl: "15 Eylül 2026-2027 Güz…". Yaprakta yıl yoktur, en son geçmiş 15 Eylül'dür
  m = /^\s*(\d{1,2})\s+([A-Za-zÇĞİÖŞÜçğıöşü]{3,8})\.?\s+20\d{2}\s?[-–/]\s?20\d{2}/.exec(t);
  if (m && ayNo(m[2])) {
    const buYil = iso(m[1], ayNo(m[2]), bugun.slice(0, 4));
    return buYil && buYil > bugun ? iso(m[1], ayNo(m[2]), bugun.slice(0, 4) - 1) : buYil;
  }
  m = /([A-Za-zÇĞİÖŞÜçğıöşü]{3,8})\.?\s+(\d{1,2})\s+(\d{4})/.exec(t);
  if (m && ayNo(m[1])) return iso(m[2], ayNo(m[1]), m[3]);
  m = /^\s*(\d{1,2}) (\d{1,2}) (20\d{2})(?=\s|$)/.exec(t); // kart takvimi: "16 12 2026 Staj Hareketliliği İlanı"
  if (m && +m[1] >= 1 && +m[1] <= 31 && +m[2] >= 1 && +m[2] <= 12) return iso(m[1], +m[2], m[3]);
  return null;
}

/** Adresteki zaman damgası: ".../duyuru-adi-202612171443" -> "2026-12-17" (Balıkesir Üniversitesi). */
export function adrestenTarih(url) {
  const m = /-(20\d{2})(\d{2})(\d{2})\d{4}\/?$/.exec(url);
  return m ? iso(m[3], +m[2], m[1]) : null;
}

/** İngilizce sayfalardaki tarihleri ve kalıpları Türkçe ayrıştırıcının anlayacağı biçime çevirir. */
export function ingilizceyiCevir(metin) {
  let t = metin ?? "";
  t = t.replace(new RegExp(`(?<!\\p{L})(${ING.join("|")})\\s+(\\d{1,2})(?:st|nd|rd|th)?,?\\s+(\\d{4})`, "giu"), (_, a, g, y) => `${g} ${AYLAR[ING.indexOf(a.toLowerCase())]} ${y}`);
  t = t.replace(new RegExp(`\\b(\\d{1,2})(?:st|nd|rd|th)?\\s+(${ING.join("|")})(?!\\p{L})`, "giu"), (_, g, a) => `${g} ${AYLAR[ING.indexOf(a.toLowerCase())]}`);
  t = t.replace(/application deadline|deadline/gi, "son başvuru").replace(/applications? (?:are )?closed/gi, "başvurular tamamlandı");
  // "applications … will be accepted between 10.12.2026-08.01.2027", "applications … close on Friday, 6 Mart 2026"
  t = t.replace(/\bopen(?:s|ing)? on (?:(?:mon|tues|wednes|thurs|fri|satur|sun)day,?\s+)?(\d{1,2} \S+ \d{4}),?/gi, "$1 tarihinde başlayacak. ");
  t = t.replace(/(?:accepted|submitted|open) (?:between|from)/gi, "başvuru tarihleri").replace(/\bclos(?:e|es|ing) on (?:(?:mon|tues|wednes|thurs|fri|satur|sun)day,?\s+)?/gi, "son başvuru ");
  return t;
}

/** Başvurusu kapanmış ilan mı? (Liste kartında ya da detay sayfasında yazar.) */
export const KAPANDI = /başvurular(ı)? (tamamlandı|kapandı|sona erdi)|başvuruya kapandı|başvuru süresi (doldu|sona erdi)|etkinlik sona erdi|applications closed/i;

/** Liste sayfası: kaynağın detay desenine uyan bağlantılar. { baslik, url, yayin, kapandi } */
/** Kartta başlık yerine gelebilen yazılar: gün adı, tarih parçası, "tıklayınız" */
const BASLIK_OLMAYAN = /^(?:(?:\d{1,2}\s*)?(?:pazartesi|salı|çarşamba|perşembe|cuma|cumartesi|pazar|ocak|şubat|mart|nisan|mayıs|haziran|temmuz|ağustos|eylül|ekim|kasım|aralık|[a-zçğıöşü]{3})?\s*(?:\d{4})?|(?:detay(?:lar)?(?:lı bilgi)?(?: için)?\s*)?t[ıi]klay[ıi]n[ıi]z|devam[ıi](?:n[ıi] oku)?|daha fazla(?:s[ıi])?|t[üu]m liste|arşive git|read more|[İi]ncele)\s*[.…→»>]*$/iu;

export function genelListe(html, tabanUrl, desen) {
  const $ = cheerio.load(html);
  const sonuc = new Map();
  const nitelikler = new Map(); // title niteliği → onu taşıyan farklı adresler
  $("a[href][title]").each((_, a) => {
    const t = temiz($(a).attr("title"));
    if (t) nitelikler.set(t, (nitelikler.get(t) ?? new Set()).add($(a).attr("href")));
  });
  $("a[href]").each((_, a) => {
    let url;
    try { url = new URL($(a).attr("href"), tabanUrl); } catch { return; }
    url.hash = "";
    const adres = url.toString();
    if (!desen.test(adres)) return;
    // Kartı bul: bağlantıdan yukarı çıkarken metni 400 karakteri aşmayan en geniş kutu
    let kutu = $(a);
    for (let i = 0; i < 4; i++) {
      const ust = kutu.parent();
      if (!ust.length || temiz(ust.text()).length > 400) break;
      const baskaIlan = ust.find("a[href]").toArray().some((b) => {
        try { const u = new URL($(b).attr("href"), tabanUrl); u.hash = ""; return u.toString() !== adres && desen.test(u.toString()); } catch { return false; }
      });
      if (baskaIlan) break; // kutu başka bir ilanı da içeriyorsa kart sınırı aşıldı
      kutu = ust;
    }
    const kutuMetni = aralikliMetin($, kutu);
    const nitelik = temiz($(a).attr("title"));
    const basliklar = (kok) => kok.find("h1,h2,h3,h4,h5,h6").toArray().map((h) => temiz($(h).text()));
    const adaylar = [
      (nitelikler.get(nitelik)?.size ?? 0) < 4 ? nitelik : "", // sitenin adını her bağlantıya yazan siteler var
      ...basliklar($(a)), aralikliMetin($, a), ...basliklar(kutu),
    ];
    const asil = adaylar.find((x) => x && !BASLIK_OLMAYAN.test(x));
    // Hiçbiri başlık değilse kartın en uzun satırı; aynı ilanın gerçek başlıklı bağlantısı varsa o kullanılır
    const satir = asil ? "" : kutu.find("*").toArray().filter((e) => !$(e).children().length).map((e) => temiz($(e).text())).sort((x, y) => y.length - x.length)[0] ?? "";
    const baslik = baslikTemizle((asil ?? satir).replace(/^about\s+(?=\S)/, ""));
    const onceki = sonuc.get(adres);
    const oge = {
      baslik: onceki && (onceki.asil === !!asil ? onceki.baslik.length >= baslik.length : onceki.asil) ? onceki.baslik : baslik,
      asil: !!asil || !!onceki?.asil,
      url: adres,
      yayin: adrestenTarih(adres) ?? yayinTarihi(kutuMetni) ?? onceki?.yayin ?? null,
      kapandi: KAPANDI.test(kutuMetni) || !!onceki?.kapandi,
      ozet: onceki && onceki.ozet.length >= kutuMetni.length ? onceki.ozet : kutuMetni.slice(0, 500),
    };
    sonuc.set(adres, oge);
  });
  return [...sonuc.values()].map(({ asil, ...o }) => o).filter((o) => o.baslik.length > 3 && !/^(devamı|detay|incele|görüntüle|tümü|daha fazla)/i.test(o.baslik));
}

/** Detay sayfası: başlık, ana metin, bağlantılar, yayın tarihi. */
const BLOK = new Set(["address", "article", "aside", "blockquote", "br", "dd", "div", "dl", "dt", "figcaption", "h1", "h2", "h3", "h4", "h5", "h6", "header", "hr", "li", "main", "ol", "p", "pre", "section", "table", "td", "th", "tr", "ul"]);

/** Sayfanın düz metni, blok öğeler ayrı satırda (div/span içindeki bilgi alanları da dahil): { t, bag, dugumler }. */
function duzSatirlar($, kok) {
  const satirlar = [];
  let parca = [], bag = [], dugumler = [], linkUz = 0;
  const kapat = () => {
    const t = temiz(parca.join(""));
    const son = satirlar[satirlar.length - 1];
    if (t && son?.t === t) { son.bag.push(...bag); son.dugumler.push(...dugumler); }
    else if (t || bag.length) satirlar.push({ t, bag, dugumler, linkte: linkUz > t.length / 2 });
    parca = []; bag = []; dugumler = []; linkUz = 0;
  };
  // linkte: satırın çoğu bağlantı metni (bağlantı, kart gibi birkaç satırı da sarabilir)
  const gez = (n, a = false) => {
    if (n.type === "text") { parca.push(n.data); if (a) linkUz += temiz(n.data).length; return; }
    if (n.type !== "tag") return;
    a ||= n.name === "a" && !!n.attribs.href;
    const blok = BLOK.has(n.name);
    if (blok) kapat();
    dugumler.push(n);
    if (n.name === "a" && n.attribs.href) bag.push(n);
    for (const c of n.children ?? []) gez(c, a);
    if (blok) kapat();
  };
  kok.toArray().forEach((n) => gez(n));
  kapat();
  return satirlar;
}

/** Ana içeriğin bittiğini gösteren kenar bloğu başlıkları. */
const KENAR = /çerez(ler|leri| politika| ayar| tercih| kullan)|^(başvurusu açık )?(benzer|diğer|ilgili|son eklenen|popüler|öne çıkan) (yarışmalar|etkinlikler|haberler|duyurular|ilanlar|içerikler)|^(» )?((son|güncel|tüm|diğer|öne çıkan) )?(duyurular|haberler|etkinlikler|ilanlar)$|^(paylaş ?:?|you may also like|related|bizi takip edin|hızlı (menü|erişim|bağlantılar))$|^©/i;

/** Metinden önce de gelebilen işaretler: gezinme yolundaki "Duyurular", "Paylaş" düğmesi. */
const YUMUSAK_KENAR = /^(paylaş ?:?|duyurular|haberler|etkinlikler|ilanlar)$/i;

const katla = (s) => (s ?? "").toLocaleLowerCase("tr").replace(/ç/g, "c").replace(/ğ/g, "g").replace(/ı/g, "i").replace(/ö/g, "o").replace(/ş/g, "s").replace(/ü/g, "u").replace(/[^a-z0-9]/g, "");

/** Tek başına birim adı ("Lisansüstü Eğitim Enstitüsü"): ilan başlığı değildir. */
const BIRIM_ADI = /^[\p{L}\s.&-]{3,70}(enstitüsü|fakültesi|yüksekokulu|merkezi|müdürlüğü|başkanlığı|koordinatörlüğü|bölümü|üniversitesi|ofisi)$/u;

export const birimAdiMi = (baslik) => BIRIM_ADI.test(temiz(baslik).toLocaleLowerCase("tr"));

/** İki başlık aynı ilanı mı anlatıyor? (Türkçe harfler katlanarak; biri ötekini içeriyorsa da olur.) */
function benzerMi(a, b) {
  const x = katla(a), y = katla(b);
  if (x.length < 6 || y.length < 6) return false;
  if (x === y) return true;
  if ([a, b].some(birimAdiMi)) return false;
  return x.includes(y) || y.includes(x);
}

export const BELGE = /\.(pdf|docx?|xlsx?|pptx?|zip|rar)(\?|$)/i;

/** Menüler ve "son duyurular" listeleri: metninin neredeyse tamamı bağlantı olan, belge içermeyen kutular. */
function menuleriAt($, baslikVar) {
  $("ul, ol, div, section, table").each((_, e) => {
    const bag = $(e).find("a[href]").toArray();
    if (bag.length < 6) return;
    const uz = temiz($(e).text()).length;
    const baglantili = bag.reduce((n, a) => n + temiz($(a).text()).length, 0);
    if (baglantili < uz * 0.8 || bag.some((a) => BELGE.test($(a).attr("href"))) || baslikVar(e)) return;
    $(e).remove();
  });
}

/** Başlık öğesi kullanmayan siteler: ilan başlığını tek başına yazan, bağlantı olmayan en içteki kutu. */
function duzBaslik($, beklenen) {
  const aranan = katla(beklenen);
  if (aranan.length < 15) return null;
  return $("body").find("p, div, span, strong, b, td, li").toArray().find((e) => {
    if ($(e).closest("a").length || $(e).find("a, div, p").length) return false;
    const m = katla($(e).text());
    return m === aranan || (m.startsWith(aranan) && m.length < aranan.length * 1.6) || (m.length > 25 && aranan.startsWith(m));
  }) ?? null;
}

export function genelDetay(html, url, beklenenBaslik = "") {
  const $ = cheerio.load(html);
  $("script, style, noscript, nav, iframe, svg").remove();
  // Kimi sitede ilan başlığı <header>, <aside> içindedir; ASP.NET sitelerinde bütün sayfa tek bir <form>'dur.
  // Bu kutular yalnız ilanın başlığını taşımıyorsa atılır.
  const baslikVar = (e) => !!beklenenBaslik && $(e).find("h1, h2, h3, h4, h5, h6").toArray().some((h) => benzerMi($(h).text(), beklenenBaslik));
  const sayfaUz = temiz($("body").text()).length;
  $("header, footer, aside, form").each((_, e) => {
    if (baslikVar(e) || (e.name === "form" && temiz($(e).text()).length > sayfaUz * 0.6)) return;
    $(e).remove();
  });
  menuleriAt($, baslikVar);
  const ogBaslik = temiz($("meta[property='og:title']").attr("content"));
  // İlan başlığı: listedeki başlığa benzeyen ilk başlık öğesi (sayfadaki ilk h1 çoğu zaman site adıdır)
  const basliklar = $("h1, h2, h3, h4, h5, h6").toArray();
  const adaylar = beklenenBaslik ? basliklar.filter((e) => benzerMi($(e).text(), beklenenBaslik)) : [];
  const ilanBasligi = (beklenenBaslik && (adaylar.find((e) => !$(e).closest("a").length && !$(e).find("a").length) ?? duzBaslik($, beklenenBaslik) ?? adaylar[0]))
    || (!beklenenBaslik && basliklar.find((e) => e.tagName === "h1")) || null;
  const baslik = temiz($(ilanBasligi ?? []).text()) || temiz($("h1").first().text()) || ogBaslik.replace(/\s*[|–-]\s*[^|–-]+$/, "") || temiz($("title").text());

  // Ana içerik: paragraf metinlerinin toplandığı en yoğun kutu
  const puan = new Map();
  $("p, li, td").each((_, e) => {
    const uz = temiz($(e).text()).length;
    if (uz < 25) return;
    const ust = $(e).closest("article, main, section, div, td");
    if (!ust.length) return;
    puan.set(ust[0], (puan.get(ust[0]) ?? 0) + uz);
  });
  let kap = null, enIyi = 0;
  for (const [e, p] of puan) if (p > enIyi) { enIyi = p; kap = e; }
  let icerik = kap ? $(kap) : $("main, article, body").first();
  // Ana kutu tek bir paragraf grubuysa bir üst kutuya çık (tarih, başlık ve diğer bloklar orada olabilir)
  if (kap && temiz(icerik.parent().text()).length < temiz(icerik.text()).length * 1.8) icerik = icerik.parent();

  const SATIR = "h1, h2, h3, h4, h5, h6, p, li, td, dt, dd, span.date, time";
  const satirlariTopla = (kok) => {
    const satirlar = [];
    kok.find(SATIR).each((_, e) => {
      if ($(e).find("p, li").length) return; // iç içe tekrar etmesin
      const t = aralikliMetin($, e);
      if (t && !satirlar.includes(t)) satirlar.push(t);
    });
    return satirlar;
  };
  // Önce ilan başlığından sonraki metin: kenar çubuğundaki başka ilanların tarihleri araya karışmasın.
  // Sayfada h1 yoksa ya da ardından metin gelmiyorsa en yoğun blok kullanılır.
  // Başlık sayfada birkaç kez geçebilir (üst şerit, gezinme yolu, menü öncesi): arkasından en çok düz metin gelen seçilir.
  let satirlar = [], ilanBaglantilari = null;
  const h1Metni = ilanBasligi ? temiz($(ilanBasligi).text()) : "";
  const tum = ilanBasligi ? duzSatirlar($, $("body")) : [];
  const bolumAl = (bas) => {
    const i = tum.findIndex((s) => s.dugumler.includes(bas));
    if (i < 0) return null;
    // Başlığın hemen üstündeki kısa satırlar (rozetler: "Son başvuru: …") ve başlıktan sonrası;
    // "benzer yarışmalar", "diğer haberler" gibi kenar bloklarında kesilir
    const once = [];
    for (let j = i - 1; j >= Math.max(0, i - 6) && tum[j].t.length < 45; j--) if (/\d{4}|başvuru|tarih/i.test(tum[j].t)) once.unshift(tum[j].t);
    const sonra = tum.slice(i + 1).filter((s) => s.t !== h1Metni);
    // "Paylaş" düğmesi ya da gezinme yolundaki "Duyurular" metinden önce de gelebilir: arkasında asıl metin varsa kesilmez
    const duzUz = (x) => x.reduce((n, s) => n + (s.linkte || s.t.length < 25 ? 0 : s.t.length), 0);
    const sinirlar = [...sonra.keys()].filter((k) => KENAR.test(sonra[k].t)).concat(sonra.length);
    const kes = sinirlar.find((k, n) => duzUz(sonra.slice(0, k)) >= 60 || n === sinirlar.length - 1 || !YUMUSAK_KENAR.test(sonra[k].t) || duzUz(sonra.slice(k, sinirlar[n + 1])) < 80);
    const bolum = sonra.slice(0, kes).filter((s) => !KENAR.test(s.t));
    const duz = duzUz(bolum) + bolum.reduce((n, s) => n + s.bag.length, 0);
    let uz = 0;
    return { duz, satirlar: [...once, ...bolum.map((s) => s.t).filter(Boolean)].filter((t) => (uz += t.length) <= 3500), bag: [...tum[i].bag, ...bolum.flatMap((s) => s.bag)] };
  };
  const bolumler = (ilanBasligi ? [ilanBasligi, ...adaylar.filter((e) => e !== ilanBasligi && !$(e).closest("a").length && !$(e).find("a").length)] : []).map(bolumAl).filter(Boolean);
  const enUygun = bolumler.reduce((x, y) => (!x || y.duz <= 3500 && y.duz > x.duz || x.duz > 3500 && y.duz >= 150 && y.duz < x.duz ? y : x), null);
  if (enUygun && (enUygun.satirlar.join(" ").length >= 40 || enUygun.bag.length)) { satirlar = enUygun.satirlar; ilanBaglantilari = enUygun.bag; }
  const baslikBulundu = satirlar.length > 0 || !!ilanBaglantilari?.length;
  let metin = satirlar.join("\n");
  if (!satirlar.length) {
    metin = satirlariTopla(icerik).filter((t) => t !== h1Metni).join("\n");
    if (metin.length < 80) metin = temiz(icerik.text());
  }
  const aciklama = temiz($("meta[name='description'], meta[property='og:description']").first().attr("content"));
  if (metin.length < 80 && aciklama) metin = `${aciklama}\n${metin}`;

  const baglantilar = [];
  (baslikBulundu ? ilanBaglantilari : icerik.find("a[href]").toArray()).forEach((a) => {
    const h = $(a).attr("href");
    if (!h || h.startsWith("#") || h.startsWith("mailto:") || h.startsWith("tel:")) return;
    try { baglantilar.push({ metin: temiz($(a).text()), url: new URL(h, url).toString() }); } catch { /* geçersiz bağlantı */ }
  });

  const tumMetin = temiz(cheerio.load(html).root().text());
  const yayin = yayinTarihi($("meta[property='article:published_time']").attr("content")?.replace(/^(\d{4})-(\d{2})-(\d{2}).*/, "$3.$2.$1"))
    ?? yayinTarihi(/"datePublished"\s*:\s*"(\d{4})-(\d{2})-(\d{2})/.exec(html)?.slice(1).reverse().join("."))
    ?? yayinTarihi(/(?:eklenme|yayın(?:lanma)?|oluşturulma) tarihi\s*:?\s*([^\n]{6,24})/i.exec(tumMetin)?.[1])
    ?? yayinTarihi(/\d{1,2}[./]\d{1,2}[./]\d{4}\s+\d{1,2}:\d{2}|\d{1,2}\s+[A-Za-zÇĞİÖŞÜçğıöşü]{3,8}\s+\d{4}\s+\d{1,2}:\d{2}/.exec(tumMetin)?.[0]);

  return { baslik, metin, baglantilar: baglantilar.filter((b, n) => baglantilar.findIndex((x) => x.url === b.url) === n), yayin, baslikBulundu, kapandi: baslikBulundu && KAPANDI.test(`${baslik}\n${metin}`) };
}
