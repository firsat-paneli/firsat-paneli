// Kural tabanlı ayrıştırma: duyuru metninden tür, tarihler ve konum çıkarır.
// Emin olunamayan alan null kalır (uygulamada "Belirsiz" görünür); tahmin yapılmaz.

const AYLAR = ["ocak", "şubat", "mart", "nisan", "mayıs", "haziran", "temmuz", "ağustos", "eylül", "ekim", "kasım", "aralık"];
const AY_DESEN = AYLAR.join("|");
const kucuk = (s) => (s ?? "").toLocaleLowerCase("tr");
const iki = (n) => String(n).padStart(2, "0");

function isoYap(g, a, y) {
  const gun = Number(g), ay = Number(a), yil = Number(y);
  if (!(ay >= 1 && ay <= 12 && gun >= 1 && gun <= 31 && yil >= 2020 && yil <= 2100)) return null;
  const d = new Date(Date.UTC(yil, ay - 1, gun));
  if (d.getUTCMonth() !== ay - 1) return null;
  return `${yil}-${iki(ay)}-${iki(gun)}`;
}

/**
 * Metindeki bütün tarihleri konumlarıyla bulur.
 * "11 Şubat 2027", "11.02.2027", "3-17 Aralık 2026" (aralık: iki tarih), "28 Ekim - 1 Kasım 2026".
 * Yılsız "18 Aralık" ifadelerinde yıl, yayın tarihine göre tamamlanır.
 */
export function tarihleriBul(metin, yayin) {
  const t = kucuk(metin);
  const bulunan = [];
  const yayinYili = yayin ? Number(yayin.slice(0, 4)) : null;
  const yayinAy = yayin ? Number(yayin.slice(5, 7)) : null;
  const yilTamamla = (ay) => (yayinYili ? (yayinAy && ay < yayinAy - 2 ? yayinYili + 1 : yayinYili) : null);

  // 28 Ekim - 1 Kasım 2026
  for (const m of t.matchAll(new RegExp(`(\\d{1,2})\\s+(${AY_DESEN})\\s*[-–]\\s*(\\d{1,2})\\s+(${AY_DESEN})\\s+(\\d{4})`, "g"))) {
    const a1 = AYLAR.indexOf(m[2]) + 1, a2 = AYLAR.indexOf(m[4]) + 1;
    const y2 = Number(m[5]), y1 = a1 > a2 ? y2 - 1 : y2;
    bulunan.push({ iso: isoYap(m[1], a1, y1), konum: m.index, aralikBasi: true }, { iso: isoYap(m[3], a2, y2), konum: m.index + 1, aralikSonu: true });
  }
  // 3-17 Aralık 2026
  for (const m of t.matchAll(new RegExp(`(\\d{1,2})\\s*[-–]\\s*(\\d{1,2})\\s+(${AY_DESEN})(?:\\s+(\\d{4}))?`, "g"))) {
    const ay = AYLAR.indexOf(m[3]) + 1, yil = m[4] ? Number(m[4]) : yilTamamla(ay);
    if (!yil) continue;
    bulunan.push({ iso: isoYap(m[1], ay, yil), konum: m.index, aralikBasi: true }, { iso: isoYap(m[2], ay, yil), konum: m.index + 1, aralikSonu: true });
  }
  // 11 Şubat 2027 / 18 Aralık
  for (const m of t.matchAll(new RegExp(`(?<![\\d-–])(\\d{1,2})\\s+(${AY_DESEN})(?:\\s+(\\d{4}))?`, "g"))) {
    const ay = AYLAR.indexOf(m[2]) + 1, yil = m[3] ? Number(m[3]) : yilTamamla(ay);
    if (!yil) continue;
    if (bulunan.some((b) => Math.abs(b.konum - m.index) < 12 && (b.aralikBasi || b.aralikSonu))) continue;
    bulunan.push({ iso: isoYap(m[1], ay, yil), konum: m.index });
  }
  // 11.02.2027
  for (const m of t.matchAll(/(\d{1,2})[./](\d{1,2})[./](\d{4})/g)) {
    bulunan.push({ iso: isoYap(m[1], m[2], m[3]), konum: m.index });
  }
  return bulunan.filter((b) => b.iso).sort((a, b) => a.konum - b.konum);
}

/** Tarihin çevresindeki kelimelere bakarak ne tarihi olduğunu anlar. */
function baglam(t, konum) {
  return t.slice(Math.max(0, konum - 90), konum + 70);
}

export function tarihleriSinifla(metin, yayin) {
  const t = kucuk(metin);
  const tarihler = tarihleriBul(metin, yayin);
  let son = null, bas = null, etk = null;
  for (const d of tarihler) {
    const c = baglam(t, d.konum);
    const sonra = t.slice(d.konum, d.konum + 60);
    if (d.iso === son || d.iso === bas) continue;
    if (/bitiş|son tarih/.test(t.slice(Math.max(0, d.konum - 15), d.konum))) { son ??= d.iso; continue; }
    if (d.aralikSonu && /başvuru|kayıt|müracaat/.test(c)) { son ??= d.iso; continue; }
    if (d.aralikBasi && /başvuru|kayıt|müracaat/.test(c)) { bas ??= d.iso; continue; }
    if (/(tarihine|saatine|gününe)? ?kadar|son başvuru|son gün|uzatıl/.test(sonra) || /son başvuru|son gün/.test(c)) { son ??= d.iso; continue; }
    if (/başvurular?\s+(\S+\s+){0,3}(başla|açıl)/.test(c) || /başlangıç/.test(c)) { bas ??= d.iso; continue; }
    if (/(sınav|mülakat|etkinlik|konferans|seminer|söyleşi|panel|zirve|fuar|toplantı|tören|webinar|eğitim)/.test(c) &&
        /(tarihinde|günü|saat|düzenlen|yapılacak|gerçekleştir|\d{4}['’](de|da|te|ta)\b|\d{1,2}[:.]\d{2})/.test(sonra + c)) { etk ??= d.iso; continue; }
  }
  if (son && bas && bas > son) bas = null;
  return { son_basvuru_tarihi: son, basvuru_baslangic_tarihi: bas, etkinlik_tarihi: etk };
}

const ALAKASIZ = /(sonuçları(?![a-zçğıöşü])|sonuç ilanı|sonuçlar açıklandı|listesi(?![a-zçğıöşü])|ihale|satın alma|kiraya|iptal ilanı|vefat|taziye|başsağlığı|tebrik|kutlarız|anma|yemek menüsü|sözleşmeli personel|temizlik görevlisi|güvenlik görevlisi|4\/b|akademik genel kurul|senato|seçim sonuç|bayram)/;

/** Duyuru öğrenciler için bir fırsat mı? Kural: alakasız anahtar kelime yoksa ve fırsat sinyali varsa. */
export function ilgiliMi(baslik, metin) {
  const t = kucuk(`${baslik}\n${metin}`);
  if (ALAKASIZ.test(kucuk(baslik))) return false;
  return /(başvuru|burs|staj|erasmus|mevlana|farabi|sınav|yarışma|hackathon|etkinlik|konferans|seminer|söyleşi|panel|zirve|fuar|eğitim programı|webinar|kariyer|iş ilanı|program|kurs|sertifika|atölye|kontenjan|araştırma görevlisi|öğretim elemanı|lisansüstü|yüksek lisans)/.test(t);
}

/** Tür tahmini (anahtar kelime). Öncelik sırası önemlidir. */
export function turBul(baslik, metin, kaynakId) {
  const b = kucuk(baslik), t = kucuk(`${baslik}\n${metin}`);
  if (/araştırma görevlisi|öğretim elemanı alım|öğretim görevlisi alım|öğretim üyesi alım|akademik kadro/.test(t)) return "kadro";
  if (/(lisansüstü|yüksek lisans|doktora)\s+(\S+\s+){0,4}(başvuru|öğrenci alım|kontenjan)/.test(t) || kaynakId === "banu-lee" && /başvuru/.test(t)) return "yukseklisans";
  if (/erasmus|mevlana|farabi|değişim programı/.test(b) || kaynakId === "banu-erasmus" && /erasmus/.test(t)) return /sınav/.test(b) ? "sinav" : "erasmus";
  if (/\bburs/.test(b)) return "burs";
  if (/staj/.test(b)) return "staj";
  if (/hackathon|hackaton|ideathon|datathon/.test(t)) return "hackathon";
  if (/yarışma|ödül başvuru|challenge/.test(b)) return "yarisma";
  if (/sınav|ales|yds|yökdil|kpss|yeterlilik/.test(b)) return "sinav";
  if (/konferans|seminer|söyleşi|panel|zirve|fuar|webinar|atölye|etkinliğ|toplantı|tören|gösterim|konser|tiyatro/.test(b)) return "etkinlik";
  if (/burs/.test(t)) return "burs";
  return "duyuru";
}

export function konumBul(metin) {
  const t = kucuk(metin);
  if (/(online|çevrim ?içi|uzaktan|zoom|teams|youtube canlı|webinar)/.test(t) && !/yüz yüze/.test(t)) return { online: true, sehir: null };
  if (/(bandırma|yerleşke|kampüs|salonu|amfi|fakültemiz|yüksekokulumuz|merkezimiz)/.test(t)) return { online: false, sehir: "Bandırma" };
  return { online: null, sehir: null };
}

/** "Rektörlük Konferans Salonu", "... Salonunda" gibi yer bilgisi. */
export function yerBul(metin) {
  const m = /([A-ZÇĞİÖŞÜ][\wçğıöşüÇĞİÖŞÜ.'’ -]{2,60}?(?:Salonu|Amfisi|Amfi|Kütüphanesi|Merkezi|Binası|Fuaye Alanı))/.exec(metin ?? "");
  return m ? m[1].trim() : null;
}

/** Başvuru bağlantısı: metindeki bağlantılardan başvuru/form/kayıt gibi olanı. */
export function basvuruLinkiBul(baglantilar) {
  const aday = baglantilar.find((b) => /başvur|form|kayıt|apply|forms\.gle|docs\.google\.com\/forms|turnaportal|e-devlet|edevlet|ubys/i.test(`${b.metin} ${b.url}`));
  return aday?.url ?? null;
}

export function kuralIleAyristir({ baslik, metin, yayin, baglantilar = [], kaynakId }) {
  const tarihler = tarihleriSinifla(`${baslik}. ${metin}`, yayin);
  const konum = konumBul(metin);
  return {
    tur: turBul(baslik, metin, kaynakId),
    ...tarihler,
    ...konum,
    yer: yerBul(metin),
    basvuru_linki: basvuruLinkiBul(baglantilar),
  };
}
