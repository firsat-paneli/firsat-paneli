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
  // Yılsız tarih en çok 5 ay ileriye tamamlanır: aralıkta yazılmış "8 Haziran" gelecek yaz değil, geçmiş yazdır
  const yilTamamla = (ay) => {
    if (!yayinYili) return null;
    if (!yayinAy || ay >= yayinAy - 2) return yayinYili;
    return ay + 12 - yayinAy <= 5 ? yayinYili + 1 : null;
  };

  // 28 Aralık 2026 - 8 Ocak 2027 / 04.01.2027 - 22.01.2027 / "04.01.2027 ve 22.01.2027 tarihleri arasında"
  const sozlu = new RegExp(`(\\d{1,2})\\s+(${AY_DESEN})\\s+(\\d{4})[^\\n\\d]{0,15}?(?:[-–—]|ile|ve)[^\\n\\d]{0,15}?(\\d{1,2})\\s+(${AY_DESEN})\\s+(\\d{4})(\\s+tarih\\S*\\s+aras)?`, "g");
  const sayili = /(\d{1,2})[./](\d{1,2})[./](\d{4})[^\n\d]{0,15}?(?:[-–—]|ile|ve)[^\n\d]{0,15}?(\d{1,2})[./](\d{1,2})[./](\d{4})(\s+tarih\S*\s+aras)?/g;
  for (const [desen, ayNo] of [[sozlu, (a) => AYLAR.indexOf(a) + 1], [sayili, Number]]) for (const m of t.matchAll(desen)) {
    const bas = isoYap(m[1], ayNo(m[2]), m[3]), son = isoYap(m[4], ayNo(m[5]), m[6]);
    if (!bas || !son || bas >= son || (/\d\s*\D*\sve\s/.test(m[0]) && !m[7])) continue; // "ve" yalnızca "… tarihleri arasında" ile aralıktır
    bulunan.push({ iso: bas, konum: m.index, bitis: m.index + m[0].length, aralikBasi: true }, { iso: son, konum: m.index + 1, bitis: m.index + m[0].length, aralikSonu: true });
  }
  const araliktaMi = (i) => bulunan.some((b) => b.bitis && i >= b.konum - 1 && i < b.bitis);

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
    if (!yil || araliktaMi(m.index)) continue;
    if (bulunan.some((b) => Math.abs(b.konum - m.index) < 12 && (b.aralikBasi || b.aralikSonu))) continue;
    bulunan.push({ iso: isoYap(m[1], ay, yil), konum: m.index });
  }
  // 11.02.2027
  for (const m of t.matchAll(/(\d{1,2})[./](\d{1,2})[./](\d{4})/g)) {
    if (araliktaMi(m.index)) continue;
    bulunan.push({ iso: isoYap(m[1], m[2], m[3]), konum: m.index });
  }
  return bulunan.filter((b) => b.iso).sort((a, b) => a.konum - b.konum);
}

/** Tarihin çevresindeki kelimelere bakarak ne tarihi olduğunu anlar. */
export function baglam(t, konum) {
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
    const yakinOnce = t.slice(Math.max(0, d.konum - 45), d.konum);
    const basvuruAraligi = /başvuru|müracaat|ön kayıt/.test(yakinOnce + (d.bitis ? t.slice(d.konum, d.bitis + 45) : sonra.slice(0, 40))) && !/kesin kayıt|ders kayıt|kayıt yenileme/.test(yakinOnce);
    if (d.aralikSonu && basvuruAraligi) { son ??= d.iso; continue; }
    if (d.aralikBasi && basvuruAraligi) { bas ??= d.iso; continue; }
    if (d.aralikSonu) continue; // aralığın ikinci günü: ilk günü sınav/etkinlik olarak değerlendirilir
    if (/^\S+\s+\S+(\s+\d{4})?\s*(tarihin)?(de|da)?\s*(sona er|bitecek|biter|son bulacak)/.test(sonra)) { son ??= d.iso; continue; }
    if (/^\S+\s+\S+(\s+\d{4})?\s*(tarihin)?(de|da)?\s*(başlayacak|başlar|başlamıştır|başladı|açılacak|açıldı)/.test(sonra)) { bas ??= d.iso; continue; }
    if (/(tarihine|saatine|gününe)? ?kadar|son başvuru|son gün|uzatıl/.test(sonra) || /son başvuru|son gün/.test(c)) {
      // "14 Aralık olan son başvuru tarihi 29 Aralık'a uzatıldı": uzatma cümlesinde yeni (sonraki) tarih geçerli
      if (/uzatıl/.test(t) && !/uzatıl/.test(sonra.slice(0, 45))) { const yeni = tarihler.find((x) => x.konum > d.konum && /uzatıl/.test(t.slice(x.konum, x.konum + 45))); if (yeni) { son = yeni.iso; continue; } }
      son ??= d.iso; continue;
    }
    if (/başvurular?\s+(\S+\s+){0,3}(başla|açıl)/.test(c) || /başlangıç/.test(c)) { bas ??= d.iso; continue; }
    if (/(sınav|mülakat|etkinlik|konferans|seminer|söyleşi|panel|zirve|fuar|toplantı|tören|webinar|eğitim)/.test(c) &&
        /(tarihinde|günü|saat|düzenlen|yapılacak|gerçekleştir|['’](de|da|te|ta)\b|\d{1,2}[:.]\d{2})/.test(sonra + c)) { etk ??= d.iso; continue; }
  }
  if (son && bas && bas > son) bas = null;
  return { son_basvuru_tarihi: son, basvuru_baslangic_tarihi: bas, etkinlik_tarihi: etk };
}

export const ALAKASIZ_BASLIK = /(sonuçları(?![a-zçğıöşü])|sonuç ilanı|sonuçlar açıklandı|listesi(?![a-zçğıöşü])|ihale|satın alma|kiraya|iptal ilanı|vefat|taziye|başsağlığı|tebrik|kutlarız|anma|yemek menüsü|sözleşmeli personel|temizlik görevlisi|güvenlik görevlisi|4\/b|akademik genel kurul|senato|seçim sonuç|bayram|personel (ders verme|eğitim alma|hareketliliği)|kvkk|çerez politika|aydınlatma metni|kişisel verilerin korunması)/;

/** Duyuru öğrenciler için bir fırsat mı? Kural: alakasız anahtar kelime yoksa ve fırsat sinyali varsa. */
export function ilgiliMi(baslik, metin) {
  const t = kucuk(`${baslik}\n${metin}`);
  if (ALAKASIZ_BASLIK.test(kucuk(baslik))) return false;
  return /(başvuru|burs|staj|erasmus|mevlana|farabi|sınav|yarışma|hackathon|etkinli|tören|gezi|konferans|seminer|söyleşi|panel|zirve|fuar|eğitim programı|webinar|kariyer|iş ilanı|program|kurs|sertifika|atölye|kontenjan|araştırma görevlisi|öğretim elemanı|lisansüstü|yüksek lisans)/.test(t);
}

/** Tür tahmini (anahtar kelime). Öncelik sırası önemlidir. */
export function turBul(baslik, metin, kaynakId) {
  const b = kucuk(baslik), t = kucuk(`${baslik}\n${metin}`);
  if (/araştırma görevlisi|öğretim (elemanı|görevlisi|üyesi) (alım|ilan)|akademik kadro/.test(t)) return "kadro";
  if (/erasmus|mevlana|farabi|değişim programı/.test(b)) return /sınav/.test(b) ? "sinav" : "erasmus";
  if (/(lisansüstü|yüksek lisans|doktora)\s+(\S+\s+){0,4}(başvuru|öğrenci alım|kontenjan)/.test(t) || kaynakId === "banu-lee" && /başvuru/.test(t)) return "yukseklisans";
  if (kaynakId === "banu-erasmus" && /erasmus/.test(t) && !/sınav/.test(b)) return "erasmus";
  if (/\bburs/.test(b)) return "burs";
  if (/staj/.test(b)) return "staj";
  if (/hackathon|hackaton|ideathon|datathon/.test(t)) return "hackathon";
  if (/yarışma|ödül başvuru|challenge/.test(b)) return "yarisma";
  if (/sınav|ales|yds|yökdil|kpss|yeterlilik/.test(b)) return "sinav";
  if (/konferans|seminer|söyleşi|panel|zirve|fuar|webinar|atölye|etkinli|gezi|toplantı|tören|gösterim|konser|tiyatro/.test(b)) return "etkinlik";
  if (/burs/.test(t)) return "burs";
  return "duyuru";
}

const SEHIRLER = ["İstanbul", "Ankara", "İzmir", "Bursa", "Manisa", "Balıkesir", "Bandırma", "Antalya", "Eskişehir", "Kocaeli", "Konya", "Kayseri", "Trabzon", "Samsun", "Gaziantep"];

/** Konum: online mı, hangi şehir? kaynakSehir: üniversitenin şehri (kampüs/salon geçiyorsa o şehir sayılır). */
export function konumBul(metin, kaynakSehir = "Bandırma") {
  const t = kucuk(metin);
  if (/(online|çevrim ?içi|uzaktan|zoom|teams|youtube canlı|webinar)/.test(t) && !/yüz yüze/.test(t)) return { online: true, sehir: null };
  if (kaynakSehir && new RegExp(`(${kucuk(kaynakSehir)}|yerleşke|kampüs|salonu|amfi|fakültemiz|yüksekokulumuz|merkezimiz)`).test(t)) return { online: false, sehir: kaynakSehir };
  const sehir = SEHIRLER.find((s) => t.includes(kucuk(s)));
  return sehir ? { online: false, sehir } : { online: null, sehir: null };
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

export function kuralIleAyristir({ baslik, metin, yayin, baglantilar = [], kaynakId, sehir }) {
  const tarihler = tarihleriSinifla(`${baslik}. ${metin}`, yayin);
  const konum = konumBul(metin, sehir === undefined ? "Bandırma" : sehir);
  return {
    tur: turBul(baslik, metin, kaynakId),
    ...tarihler,
    ...konum,
    yer: yerBul(metin),
    basvuru_linki: basvuruLinkiBul(baglantilar),
  };
}

const IL = ["adana", "adıyaman", "afyon", "ağrı", "aksaray", "amasya", "ankara", "antalya", "ardahan", "artvin", "aydın", "balıkesir", "bandırma", "bartın", "batman", "bayburt", "bilecik", "bingöl", "bitlis", "bolu", "burdur", "bursa", "çanakkale", "çankırı", "çorum", "denizli", "diyarbakır", "düzce", "edirne", "elazığ", "erzincan", "erzurum", "eskişehir", "gaziantep", "giresun", "gümüşhane", "hakkari", "hatay", "ığdır", "isparta", "istanbul", "izmir", "kahramanmaraş", "karabük", "karaman", "kars", "kastamonu", "kayseri", "kilis", "kırıkkale", "kırklareli", "kırşehir", "kocaeli", "konya", "kütahya", "malatya", "manisa", "mardin", "mersin", "muğla", "muş", "nevşehir", "niğde", "ordu", "osmaniye", "rize", "sakarya", "samsun", "siirt", "sinop", "sivas", "şanlıurfa", "şırnak", "tekirdağ", "tokat", "trabzon", "tunceli", "uşak", "van", "yalova", "yozgat", "zonguldak"];
const TURKIYE = new RegExp(`türkiye|turkey|türk|t\\.c\\.|üniversitesi|tübitak|teknofest|gençlik ve spor|bakanlığı|belediye|(?<![a-zçğıöşü])(${IL.join("|")})`); // il adı kelime başında olmalı ("prize" ≠ Rize)

/** İlan Türkiye'de / Türkiye'den bir kurumca mı düzenleniyor? (Başlıkta Türkçe harf, metinde Türkiye, il ya da kurum adı.) */
export function turkiyeMi(baslik, metin) {
  if (/[çğıöşüÇĞİÖŞÜ]/.test(baslik ?? "")) return true;
  return TURKIYE.test(kucuk(`${baslik}\n${metin}`));
}
