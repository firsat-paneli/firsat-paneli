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

const BAS_TARIH = /^(\d{1,2}[./]\d{1,2}[./]\d{4}|\d{1,2}\s+[A-Za-zÇĞİÖŞÜçğıöşü]{3,8}\.?\s+\d{4}|[A-Za-zÇĞİÖŞÜçğıöşü]{3}\.?\s*\d{1,2}\s*\d{4})\s*/;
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
  t = t.replace(SON_TARIH, "");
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
  return buyukHarfDuzelt(t);
}

/** Kart başlığı ile sayfadaki başlıktan doğrusunu seçer: kartta özet karışmış ya da sözcük ortasında kesilmiş olabilir. */
export function baslikSec(kart, sayfa) {
  const k = kart.toLocaleLowerCase("tr"), s = sayfa.toLocaleLowerCase("tr");
  if (sayfa.length >= 12 && sayfa.length <= 160 && k !== s) {
    if (k.startsWith(s) && sayfa.length >= 20) return sayfa; // kart = başlık + özet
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
export function yayinTarihi(s) {
  const t = s ?? "";
  let m = /(\d{1,2})[./](\d{1,2})[./](\d{4})/.exec(t);
  if (m) return iso(m[1], +m[2], m[3]);
  m = /(\d{1,2})\s+([A-Za-zÇĞİÖŞÜçğıöşü]{3,8})\.?\s+(\d{4})/.exec(t);
  if (m && ayNo(m[2])) return iso(m[1], ayNo(m[2]), m[3]);
  m = /([A-Za-zÇĞİÖŞÜçğıöşü]{3,8})\.?\s+(\d{1,2})\s+(\d{4})/.exec(t);
  if (m && ayNo(m[1])) return iso(m[2], ayNo(m[1]), m[3]);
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
  t = t.replace(new RegExp(`\\b(${ING.join("|")})\\s+(\\d{1,2})(?:st|nd|rd|th)?,?\\s+(\\d{4})`, "gi"), (_, a, g, y) => `${g} ${AYLAR[ING.indexOf(a.toLowerCase())]} ${y}`);
  t = t.replace(new RegExp(`\\b(\\d{1,2})(?:st|nd|rd|th)?\\s+(${ING.join("|")})\\b`, "gi"), (_, g, a) => `${g} ${AYLAR[ING.indexOf(a.toLowerCase())]}`);
  t = t.replace(/application deadline|deadline/gi, "son başvuru").replace(/applications? (?:are )?closed/gi, "başvurular tamamlandı");
  return t;
}

/** Başvurusu kapanmış ilan mı? (Liste kartında ya da detay sayfasında yazar.) */
export const KAPANDI = /başvurular(ı)? (tamamlandı|kapandı|sona erdi)|başvuruya kapandı|başvuru süresi (doldu|sona erdi)|etkinlik sona erdi|applications closed/i;

/** Liste sayfası: kaynağın detay desenine uyan bağlantılar. { baslik, url, yayin, kapandi } */
export function genelListe(html, tabanUrl, desen) {
  const $ = cheerio.load(html);
  const sonuc = new Map();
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
    const baslik = baslikTemizle(temiz($(a).attr("title")) || temiz($(a).find("h1,h2,h3,h4,h5,h6").first().text()) || aralikliMetin($, a)
      || temiz(kutu.find("h1,h2,h3,h4,h5,h6").first().text()));
    const onceki = sonuc.get(adres);
    const oge = {
      baslik: onceki && onceki.baslik.length >= baslik.length ? onceki.baslik : baslik,
      url: adres,
      yayin: adrestenTarih(adres) ?? yayinTarihi(kutuMetni) ?? onceki?.yayin ?? null,
      kapandi: KAPANDI.test(kutuMetni) || !!onceki?.kapandi,
      ozet: onceki && onceki.ozet.length >= kutuMetni.length ? onceki.ozet : kutuMetni.slice(0, 500),
    };
    sonuc.set(adres, oge);
  });
  return [...sonuc.values()].filter((o) => o.baslik.length > 3 && !/^(devamı|detay|incele|görüntüle|tümü|daha fazla)/i.test(o.baslik));
}

/** Detay sayfası: başlık, ana metin, bağlantılar, yayın tarihi. */
const BLOK = new Set(["address", "article", "aside", "blockquote", "br", "dd", "div", "dl", "dt", "figcaption", "h1", "h2", "h3", "h4", "h5", "h6", "header", "hr", "li", "main", "ol", "p", "pre", "section", "table", "td", "th", "tr", "ul"]);

/** Sayfanın düz metni, blok öğeler ayrı satırda (div/span içindeki bilgi alanları da dahil). */
function duzSatirlar($, kok) {
  const parcalar = [];
  const gez = (n) => {
    if (n.type === "text") { parcalar.push(n.data); return; }
    if (n.type !== "tag") return;
    const blok = BLOK.has(n.name);
    if (blok) parcalar.push("\n");
    for (const c of n.children ?? []) gez(c);
    if (blok) parcalar.push("\n");
  };
  kok.toArray().forEach(gez);
  const satirlar = [];
  for (const s of parcalar.join("").split("\n")) {
    const t = temiz(s);
    if (t && t !== satirlar[satirlar.length - 1]) satirlar.push(t);
  }
  return satirlar;
}

/** Ana içeriğin bittiğini gösteren kenar bloğu başlıkları. */
const KENAR = /^(başvurusu açık )?(benzer|diğer|ilgili|son eklenen|popüler|öne çıkan) (yarışmalar|etkinlikler|haberler|duyurular|ilanlar|içerikler)|^(diğer haberler|tüm duyurular|paylaş|you may also like|related)$/i;

const katla = (s) => (s ?? "").toLocaleLowerCase("tr").replace(/ç/g, "c").replace(/ğ/g, "g").replace(/ı/g, "i").replace(/ö/g, "o").replace(/ş/g, "s").replace(/ü/g, "u").replace(/[^a-z0-9]/g, "");

/** İki başlık aynı ilanı mı anlatıyor? (Türkçe harfler katlanarak; biri ötekini içeriyorsa da olur.) */
function benzerMi(a, b) {
  const x = katla(a), y = katla(b);
  if (x.length < 6 || y.length < 6) return false;
  return x === y || x.includes(y) || y.includes(x);
}

export function genelDetay(html, url, beklenenBaslik = "") {
  const $ = cheerio.load(html);
  $("script, style, noscript, nav, header, footer, aside, form, iframe, svg").remove();
  const ogBaslik = temiz($("meta[property='og:title']").attr("content"));
  // İlan başlığı: listedeki başlığa benzeyen ilk başlık öğesi (sayfadaki ilk h1 çoğu zaman site adıdır)
  const basliklar = $("h1, h2, h3, h4").toArray();
  const ilanBasligi = (beklenenBaslik && basliklar.find((e) => benzerMi($(e).text(), beklenenBaslik)))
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
  let satirlar = [];
  const h1Metni = ilanBasligi ? temiz($(ilanBasligi).text()) : "";
  if (h1Metni) {
    const tum = duzSatirlar($, $("body"));
    const i = tum.findIndex((t) => t === h1Metni || benzerMi(t, h1Metni));
    if (i >= 0) {
      let uz = 0;
      // Başlığın hemen üstündeki kısa satırlar (rozetler: "Son başvuru: …") ve başlıktan sonrası;
      // "benzer yarışmalar", "diğer haberler" gibi kenar bloklarında kesilir
      const once = [];
      for (let j = i - 1; j >= Math.max(0, i - 6) && tum[j].length < 80; j--) if (/\d{4}|başvuru|tarih/i.test(tum[j])) once.unshift(tum[j]);
      const sonra = tum.slice(i + 1);
      const kes = sonra.findIndex((t) => KENAR.test(t));
      satirlar = [...once, ...(kes >= 0 ? sonra.slice(0, kes) : sonra)].filter((t) => (uz += t.length) <= 3500);
      if (satirlar.join(" ").length < 40) satirlar = [];
    }
  }
  const baslikBulundu = satirlar.length > 0;
  let metin = satirlar.join("\n");
  if (!satirlar.length) {
    metin = satirlariTopla(icerik).filter((t) => t !== h1Metni).join("\n");
    if (metin.length < 80) metin = temiz(icerik.text());
  }
  const aciklama = temiz($("meta[name='description'], meta[property='og:description']").first().attr("content"));
  if (metin.length < 80 && aciklama) metin = `${aciklama}\n${metin}`;

  const baglantilar = [];
  icerik.find("a[href]").each((_, a) => {
    const h = $(a).attr("href");
    if (!h || h.startsWith("#") || h.startsWith("mailto:") || h.startsWith("tel:")) return;
    try { baglantilar.push({ metin: temiz($(a).text()), url: new URL(h, url).toString() }); } catch { /* geçersiz bağlantı */ }
  });

  const tumMetin = temiz(cheerio.load(html).root().text());
  const yayin = yayinTarihi($("meta[property='article:published_time']").attr("content")?.replace(/^(\d{4})-(\d{2})-(\d{2}).*/, "$3.$2.$1"))
    ?? yayinTarihi(/(?:eklenme|yayın(?:lanma)?|oluşturulma) tarihi\s*:?\s*([^\n]{6,24})/i.exec(tumMetin)?.[1])
    ?? yayinTarihi(/\d{1,2}[./]\d{1,2}[./]\d{4}\s+\d{1,2}:\d{2}|\d{1,2}\s+[A-Za-zÇĞİÖŞÜçğıöşü]{3,8}\s+\d{4}\s+\d{1,2}:\d{2}/.exec(tumMetin)?.[0]);

  return { baslik, metin, baglantilar, yayin, baslikBulundu, kapandi: baslikBulundu && KAPANDI.test(`${baslik}\n${metin}`) };
}
