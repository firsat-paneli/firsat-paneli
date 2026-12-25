// Kural tabanlı ayrıştırma: duyuru metninden tür, tarihler ve konum çıkarır.
// Emin olunamayan alan null kalır (uygulamada "Belirsiz" görünür); tahmin yapılmaz.

const AYLAR = ["ocak", "şubat", "mart", "nisan", "mayıs", "haziran", "temmuz", "ağustos", "eylül", "ekim", "kasım", "aralık"];
const AY_DESEN = AYLAR.join("|");
const GUNLER = ["pazar", "pazartesi", "salı", "çarşamba", "perşembe", "cuma", "cumartesi"];
const SAAT = "(?:\\s*\\(?(?:saat\\s*)?\\d{1,2}[:.]\\d{2}(?!\\d)\\)?)?"; // tarihin yanındaki saat: "28 Aralık 2026 09:00"
const kucuk = (s) => (s ?? "").toLocaleLowerCase("tr");
/** Bağlantı adreslerini aynı uzunlukta boşlukla değiştirir: adresteki nokta ve sayılar cümleyi bölmesin, konumlar kaymasın. */
// Cümle ortasındaki satır sonu da (küçük harfle süren satır) boşluğa çevrilir.
const adressiz = (metin) => kucuk((metin ?? "").replace(/(?<=[a-zçğıöşü])\n(?=[a-zçğıöşü])/g, " ")).replace(/https?:\/\/\S+/g, (u) => " ".repeat(u.length));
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
 * Yılsız "18 Aralık" ifadelerinde yıl, yayın tarihine göre tamamlanır. Sayfanın yayın tarihi bilinmiyorsa (yayinKesin: false)
 * bulunan yılın metinde de yazması gerekir: tarihsiz sayfadaki "18 Şubat" geçen yılın ilanı olabilir.
 */
export function tarihleriBul(metin, yayin, yayinKesin = true) {
  const t = adressiz(metin);
  const bulunan = [];
  const yayinYili = yayin ? Number(yayin.slice(0, 4)) : null;
  const yayinAy = yayin ? Number(yayin.slice(5, 7)) : null;
  // Yılsız tarih en çok 5 ay ileriye tamamlanır: aralıkta yazılmış "8 Haziran" gelecek yaz değil, geçmiş yazdır
  const yilTamamla = (ay, gun, sonra) => {
    if (!yayinYili) return null;
    const yil = !yayinAy || ay >= yayinAy - 2 ? yayinYili : ay + 12 - yayinAy <= 5 ? yayinYili + 1 : null;
    if (!yil) return null;
    if (!yayinKesin && !new RegExp(`(?<!\\d)${yil}(?!\\d)`).test(t)) return null;
    // "18 Şubat Çarşamba": haftanın günü tutmuyorsa ilan başka yılındır
    const yazan = /^\s*(?:günü\s*)?,?\s*\(?(pazartesi|salı|çarşamba|perşembe|cumartesi|cuma|pazar)(?![a-zçğıöşü])/.exec(sonra)?.[1];
    if (yazan && GUNLER[new Date(Date.UTC(yil, ay - 1, gun)).getUTCDay()] !== yazan) return null;
    return yil;
  };

  // 28 Aralık 2026 - 8 Ocak 2027 / 04.01.2027 - 22.01.2027 / "04.01.2027 ve 22.01.2027 tarihleri arasında"
  const sozlu = new RegExp(`(\\d{1,2})\\s+(${AY_DESEN})\\s+(\\d{4})${SAAT}[^\\n\\d]{0,15}?(?:[-–—]|ile|ve)[^\\n\\d]{0,15}?(\\d{1,2})\\s+(${AY_DESEN})\\s+(\\d{4})(${SAAT}\\s+tarih\\S*\\s+aras)?`, "g");
  const sayili = /(\d{1,2})[./](\d{1,2})[./](\d{4})(?:\s*\(?(?:saat\s*)?\d{1,2}[:.]\d{2}(?![\d.])\)?)?[^\n\d]{0,15}?(?:[-–—]|ile|ve)[^\n\d]{0,15}?(\d{1,2})[./](\d{1,2})[./](\d{4})(\s+tarih\S*\s+aras)?/g;
  for (const [desen, ayNo] of [[sozlu, (a) => AYLAR.indexOf(a) + 1], [sayili, Number]]) for (const m of t.matchAll(desen)) {
    const bas = isoYap(m[1], ayNo(m[2]), m[3]), son = isoYap(m[4], ayNo(m[5]), m[6]);
    if (!bas || !son || bas >= son || (/\d\s*\D*\sve\s/.test(m[0]) && !m[7])) continue; // "ve" yalnızca "… tarihleri arasında" ile aralıktır
    bulunan.push({ iso: bas, konum: m.index, bitis: m.index + m[0].length, aralikBasi: true }, { iso: son, konum: m.index + 1, bitis: m.index + m[0].length, aralikSonu: true });
  }
  const araliktaMi = (i) => bulunan.some((b) => b.bitis && i >= b.konum - 1 && i < b.bitis);

  // 04-15.01.2027 / 28.12-08.01.2027
  for (const m of t.matchAll(/(?<![\d.:/])(\d{1,2})(?:[./](\d{1,2}))?\s*[-–]\s*(\d{1,2})[./](\d{1,2})[./](\d{4})/g)) {
    if (araliktaMi(m.index)) continue;
    const ay = m[2] ?? m[4], bas = isoYap(m[1], ay, +ay > +m[4] ? m[5] - 1 : m[5]), son = isoYap(m[3], m[4], m[5]);
    if (!bas || !son || bas >= son) continue;
    bulunan.push({ iso: bas, konum: m.index, bitis: m.index + m[0].length, aralikBasi: true }, { iso: son, konum: m.index + 1, bitis: m.index + m[0].length, aralikSonu: true });
  }

  // 28 Ekim - 1 Kasım 2026, "4 Ocak'tan 15 Ocak 2027'ye kadar"
  for (const m of t.matchAll(new RegExp(`(\\d{1,2})\\s+(${AY_DESEN})(?:\\s*[-–]\\s*|['’]?[dt][ae]n\\s+(?:itibaren\\s+)?)(\\d{1,2})\\s+(${AY_DESEN})\\s+(\\d{4})`, "g"))) {
    const a1 = AYLAR.indexOf(m[2]) + 1, a2 = AYLAR.indexOf(m[4]) + 1;
    const y2 = Number(m[5]), y1 = a1 > a2 ? y2 - 1 : y2;
    bulunan.push({ iso: isoYap(m[1], a1, y1), konum: m.index, bitis: m.index + m[0].length, aralikBasi: true }, { iso: isoYap(m[3], a2, y2), konum: m.index + 1, bitis: m.index + m[0].length, aralikSonu: true });
  }
  // 3-17 Aralık 2026
  for (const m of t.matchAll(new RegExp(`(\\d{1,2})\\s*[-–]\\s*(\\d{1,2})\\s+(${AY_DESEN})(?:\\s+(\\d{4}))?`, "g"))) {
    const ay = AYLAR.indexOf(m[3]) + 1, yil = m[4] ? Number(m[4]) : yilTamamla(ay, +m[2], t.slice(m.index + m[0].length));
    if (!yil) continue;
    bulunan.push({ iso: isoYap(m[1], ay, yil), konum: m.index, bitis: m.index + m[0].length, aralikBasi: true }, { iso: isoYap(m[2], ay, yil), konum: m.index + 1, bitis: m.index + m[0].length, aralikSonu: true });
  }
  // 11 Şubat 2027 / 18 Aralık
  for (const m of t.matchAll(new RegExp(`(?<![\\d-–])(\\d{1,2})\\s+(${AY_DESEN})(?:\\s+(\\d{4}))?`, "g"))) {
    // "21 Şubat Caddesi", "8 Eylül Şehitler Salonu": tarih değil, yer adı
    if (/^\s+(?:cad(?:desi|\.)|cd\.|mah(?:allesi|\.)|sok(?:ak|ağı|\.)|bulvarı|meydanı|stadyumu|şehitler|üniversitesi|ortaokulu|lisesi|ilkokulu|kampüsü|yerleşkesi|salonu)/.test(t.slice(m.index + m[0].length, m.index + m[0].length + 24))) continue;
    const ay = AYLAR.indexOf(m[2]) + 1, yil = m[3] ? Number(m[3]) : yilTamamla(ay, +m[1], t.slice(m.index + m[0].length));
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

/** Tarihten sonraki metin, cümle sonuna kadar: "Başvurular 4 Ocak'ta başlıyor. Son başvuru 15 Mart." */
function devami(t, konum, uzunluk) {
  const sonra = t.slice(konum, konum + uzunluk);
  const son = /[a-zçğıöşü)][.!?]\s/.exec(sonra);
  return son ? sonra.slice(0, son.index + 1) : sonra;
}

/** Konumdan önce, aynı cümlede yazanlar. */
const cumleBasi = (t, konum) => t.slice(Math.max(0, konum - 130), konum).replace(/^.*([.!?]\s|\n)/s, "");

/** Tarihin çevresindeki kelimelere bakarak ne tarihi olduğunu anlar. */
export function baglam(t, konum) {
  return t.slice(Math.max(0, konum - 90), konum) + devami(t, konum, 70);
}

export function tarihleriSinifla(metin, yayin, yayinKesin = true) {
  const t = adressiz(metin);
  const tarihler = tarihleriBul(metin, yayin, yayinKesin);
  let son = null, bas = null, etk = null, kapandi = null;
  for (const d of tarihler) {
    const c = baglam(t, d.konum);
    const sonra = devami(t, d.konum, 75);
    if (d.iso === son || d.iso === bas) continue;
    if (/((yayın\S*|eklenme|güncelle\S*|oluşturulma) tarihi?|güncelleme)\s*:?\s*$/.test(t.slice(Math.max(0, d.konum - 30), d.konum))) continue; // sayfanın kendi tarihi
    // Proje bitişi gibi uzak tarihler ve metinde anılan eski kanun/karar tarihleri başvuru takvimi değildir
    const gunFarki = yayin ? (Date.parse(d.iso) - Date.parse(yayin)) / 86_400_000 : 0;
    if (gunFarki > 300) continue;
    if (gunFarki < -120) {
      // Yılı açıkça yazan eski başvuru aralığı ilanın kapandığını gösterir (başka başvuru tarihi yoksa kullanılır)
      if (d.aralikSonu && d.bitis && /başvuru(lar|ları|su)?\s*$/.test(t.slice(Math.max(0, d.konum - 25), d.konum - 1))) kapandi ??= d.iso;
      continue;
    }
    // Erasmus KA131 projeleri hep 31 Temmuz'da biter: aylar sonrasındaki 31 Temmuz hareketliliğin bitişidir, son başvuru değil
    if (d.iso.endsWith("-07-31") && gunFarki > 120 && /erasmus|ka ?131/.test(t)) continue;
    const once = t.slice(Math.max(0, d.konum - 60), d.konum);
    // "09.12.2026 tarihinden önce ilişiği kesilenler": başvuru takvimi değil, şarttır
    if (/^\S+(\s+\S+\s+\d{4})?\s+tarihinden\s+(önce|sonra)(?!\s+(\S+\s+){0,3}(başvur|kayıt))/.test(sonra)) continue;
    // Takvim tablosundaki kesin kayıt satırı (yan yana iki tarih olabilir) son başvuru değildir
    if (/(?<!başvuru ve )kesin kayıt(lar|\s+işlemleri)?(\s+için)?(\s+son)?(\s+tarih\S*)?\s*:?\s*(\d{1,2}[./]\d{1,2}[./]\d{4}\s+)?$/.test(once)) continue;
    // Takvim tablosunun sonuç, sınav ve inceleme satırları: "Sonuçlarının duyurulmasının son günü 18 Ocak", "Başvuruların ön incelemesi 14-15 Ocak"
    const etiket = t.slice(Math.max(0, d.konum - 90), d.konum).replace(/^.*\d{1,2}(\s+\p{L}+\s+|[./]\d{1,2}[./])\d{4}/su, ""); // önceki tarihten bu yana yazılanlar
    const satir = etiket.replace(/\s+/g, " "); // PDF'te etiket iki satıra bölünebilir
    if (/(sonuç\S*|sınav\S*|liste\S*|dersler\S*)\s[^.;:]{0,60}?son (ilan )?gün|başvuru\S*\s+(ön\s+)?(incele|değerlendir)\S*(\s+tarih\S*)?\s*:?\s*(\d{1,2}\s*[-–]\s*|\d)?$/.test(satir) && !/başvuru\S*\s+(için\s+)?(son(?![a-zçğıöşü])|bitiş)|son başvuru/.test(satir)) continue;
    // Tabloda çizgisiz aralık: "Başvuru  28.12.2026  08.01.2027"
    const cift = t.slice(d.konum).match(/^\d{1,2}[./]\d{1,2}[./]\d{4}(?:\s*[-–]?\s*\d{1,2}[:.]\d{2})?\s+(\d{1,2})[./](\d{1,2})[./](\d{4})/);
    if (cift && /(başvuru|ön kayıt)[^\n.\d]{0,25}\s*$/.test(once)) {
      const bitisi = `${cift[3]}-${cift[2].padStart(2, "0")}-${cift[1].padStart(2, "0")}`;
      if (bitisi > d.iso) { bas ??= d.iso; son ??= bitisi; continue; }
    }
    // "Etkinlik tarihi 19–20 Aralık", "3-4 Mart tarihlerinde düzenlenecek konferans": etkinliğin günüdür
    const basi = d.konum - (d.aralikSonu ? 1 : 0); // aralığın ikinci günü de aralığın başındaki etikete bakar
    const etkinlikGunu = /(?<!başvuru ve )(etkinlik|yarışma|sınav|eğitim|kurs|konferans|kongre|final)\S*\s+(tarih|gün)\S*\s*:?\s*$/.test(t.slice(Math.max(0, basi - 30), basi))
      || (/^[^\n]{4,40}(tarihlerinde|tarihleri\s+arasında),?\s+([^\s.]+\s+){0,8}(düzenlen|gerçekleş|yapıl)/.test(t.slice(basi, basi + 150)) && !/başvur|kayıt|müracaat|alım|kabul|ödeme/.test(cumleBasi(t, basi) + devami(t, basi, 150)))
      || (/^[^\n]{4,40}tarihlerinde/.test(t.slice(basi, basi + 60)) && /(yarışma|kongre|konferans|zirve|fuar|kamp|etkinlik|kurs)\s*$/.test(t.slice(Math.max(0, basi - 30), basi)));
    if (etkinlikGunu && !/kadar|başvuru/.test(t.slice(d.konum, d.konum + 40))) { if (!d.aralikSonu) etk ??= d.iso; continue; }
    const onEk = t.slice(Math.max(0, d.konum - 40), d.konum);
    // "Bitiş tarihi" yalnızca başvurununkiyse son başvurudur; kursun, etkinliğin, projenin bitişi değildir
    const bitis = /(bitiş|son)( tarihi| günü| tarih)?( ve saati)?\s*[:|\n]?\s*$/.test(onEk) && (/başvuru\S*\s+(bitiş|son)|son tarih|kayıt\S*\s+bitiş/.test(onEk)
      || (/başvuru/.test(t.slice(Math.max(0, d.konum - 160), d.konum)) && !/(proje|kurs|eğitim|program|etkinlik|sözleşme|ders|staj|dönem|faaliyet|hareketlilik)\S*\s+(bitiş|son)|başla/.test(t.slice(Math.max(0, d.konum - 60), d.konum))));
    if (bitis || /son (katılım|teslim|kayıt)( tarihi| günü)?\s*:?\s*$|başlay(acak( olup| ve)?|ıp),?\s*$/.test(onEk)) { son ??= d.iso; continue; }
    // "… tarihleri arasında" ile verilen aralığın neyin aralığı olduğu cümlenin daha uzak yerinde yazabilir
    const acikAralik = d.bitis && /tarihler\S*\s+aras/.test(t.slice(d.konum, d.bitis + 25));
    const yakinOnce = t.slice(Math.max(0, d.konum - (acikAralik ? 130 : 45)), d.konum).replace(acikAralik ? /^.*([.!?]\s|\n)/s : /^$/, "");
    const basvuruAraligi = /başvur|müracaat|ön kayıt|kayıt dönemi|öğrenci alım|talep toplama|tarihleri arasında[^.\n]{0,70}öğrenci kabul/.test(yakinOnce + (d.bitis ? devami(t, d.konum, d.bitis - d.konum + (acikAralik ? 160 : 45)) : sonra.slice(0, 40))) && !/(?<!başvuru ve )kesin kayıt|ders kayıt|kayıt yenileme/.test(yakinOnce);
    if (d.aralikSonu && basvuruAraligi) { son ??= d.iso; continue; }
    if (d.aralikBasi && basvuruAraligi) { bas ??= d.iso; continue; }
    if (d.aralikSonu) continue; // aralığın ikinci günü: ilk günü sınav/etkinlik olarak değerlendirilir
    if (/^\S+\s+\S+(\s+\d{4})?\s*(tarihi(nde)?)?\s*(saat)?\s*(\d{1,2}[:.]\d{2})?\s*['’]?\s*([dt][ea])?\s*(itibar\S+)?\s*(sona er|sonlan|bitecek|biter|son bulacak)/.test(sonra)) { son ??= d.iso; continue; }
    if (/^\S+\s+\S+(\s+\d{4})?\s*(tarihi(nde)?)?\s*(saat)?\s*(\d{1,2}[:.]\d{2})?\s*['’]?\s*([dt][ea])?\s*(itibar\S+)?\s*(başlayacak|başlar|başlamıştır|başladı|açılacak|açıldı)/.test(sonra)) { bas ??= d.iso; continue; }
    if (/kadar\s+(devam|sür)/.test(sonra) && !/başvur|kayıt/.test(c)) continue; // "25 Aralık'a kadar devam edecek kamp"
    if (/(tarihine|saatine|gününe)? ?kadar|uzatıl/.test(sonra) || /son başvuru|(?<!(sonuç|sınav|dersler)(?:(?!başvur)[^\n]){0,45})son gün/.test(sonra.split("\n")[0]) || /son başvuru|son gün/.test(etiket)) {
      // "14 Aralık olan son başvuru tarihi 29 Aralık'a uzatıldı": uzatma cümlesinde yeni (sonraki) tarih geçerli
      if (/uzatıl/.test(t) && !/uzatıl/.test(sonra.slice(0, 45))) { const yeni = tarihler.find((x) => x.konum > d.konum && /uzatıl/.test(t.slice(x.konum, x.konum + 45))); if (yeni) { son = yeni.iso; continue; } }
      son ??= d.iso; continue;
    }
    if (/başvurular?\s+(\S+\s+){0,3}(başla|açıl)/.test(c) || /başlangıç/.test(c)) { bas ??= d.iso; continue; }
    if (/(sınav|mülakat|etkinlik|konferans|seminer|söyleşi|panel|zirve|fuar|toplantı|tören|webinar|eğitim)/.test(c) &&
        /(tarihinde|günü|saat|düzenlen|yapılacak|gerçekleştir|['’](de|da|te|ta)\b|\d{1,2}[:.]\d{2})/.test(sonra + c)) { etk ??= d.iso; continue; }
  }
  if (!son && !bas) son = kapandi;
  if (son && bas && bas > son) bas = null;
  return { son_basvuru_tarihi: son, basvuru_baslangic_tarihi: bas, etkinlik_tarihi: etk };
}

export const ALAKASIZ_BASLIK = /(sonuçları(?![a-zçğıöşü])|sonuç ilanı|sonuçlar açıklandı|listesi(?![a-zçğıöşü])|ihale|satın alma|kiraya|iptal ilanı|vefat|taziye|başsağlığı|tebrik|kutlarız|anma|yemek menüsü|sözleşmeli personel|temizlik görevlisi|güvenlik görevlisi|4\/b|akademik genel kurul|akademik teşvik|senato|seçim sonuç|bayram|personel (ders verme|eğitim alma|hareketliliği)|kvkk|çerez politika|aydınlatma metni|kişisel verilerin korunması)/;

/**
 * Başlığında yaklaşan dönemin başvurusu/öğrenci alımı yazan ilan ("2026-2027 bahar dönemi öğrenci alım ilanı").
 * Yayın tarihi okunamasa da günceldir: bahar için kasım-şubat, güz için mayıs-eylül arası.
 */
export function yaklasanDonem(baslik, bugun) {
  const b = kucuk(baslik);
  const m = /(20\d{2})\s?[-–/]\s?(20\d{2})(?!\d)/.exec(b);
  if (!m || +m[2] !== +m[1] + 1 || !/başvuru|alım|ilan|(yüksek lisans|lisansüstü|doktora) program/.test(b) || /sonuç|sonuc|yedek|kazanan|liste|takvim|sınav|mülakat|ders|seminer|toplantı|savunma/.test(b)) return false;
  const bahar = /bahar/.test(b), guz = /güz/.test(b);
  if (bahar === guz) return false;
  return bahar ? bugun >= `${m[1]}-11-01` && bugun <= `${m[2]}-02-28` : bugun >= `${m[1]}-05-01` && bugun <= `${m[1]}-09-30`;
}

/** Duyuru öğrenciler için bir fırsat mı? Kural: alakasız anahtar kelime yoksa ve fırsat sinyali varsa. */
export function ilgiliMi(baslik, metin) {
  const t = kucuk(`${baslik}\n${metin}`);
  if (ALAKASIZ_BASLIK.test(kucuk(baslik))) return false;
  return /(başvuru|burs|staj|erasmus|mevlana|farabi|sınav|yarışma|hackathon|etkinli|tören|gezi|konferans|seminer|söyleşi|panel|zirve|fuar|eğitim programı|webinar|kariyer|iş ilanı|program|kurs|sertifika|atölye|kontenjan|araştırma görevlisi|öğretim elemanı|lisansüstü|yüksek lisans|öğrenci alım)/.test(t);
}

/** Yalnızca akademik/idari personelin başvurabildiği ilan mı? ("Kimler başvurabilir? İTÜ akademik personeli") */
export function yalnizPersonel(metin) {
  const t = kucuk(metin);
  return /kimler başvurabilir\s*\??\s*:?\s*([^\s.]+\s+){0,3}(akademik|idari) personel(?!\S*\s*(ve|ile|,)\s*(\S+\s+){0,2}öğrenci)/.test(t) || (/(akademik|idari) personelimiz için başvuru/.test(t) && !/öğrencilerimiz/.test(t));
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
export function konumBul(metin, kaynakSehir = "Bandırma", { baslik = "", tur = null } = {}) {
  const t = kucuk(metin), b = kucuk(baslik);
  // Başvurunun, mülakatın ya da evrakın çevrim içi olması programı çevrim içi yapmaz: "Online başvuru için tıklayınız"
  const icerik = t.replace(/(?:online|on-line|çevrim ?içi|uzaktan)(?:\s+[^\s.]+){0,4}?\s+(?:başvur|ön ?başvur|kayıt|ön ?kayıt|ödeme|form|sistem|mülakat|sınav|işlem|teslim|yükle|platform|adres)\S*/g, " ")
    .replace(/(?:başvur|kayıt|müracaat|mülakat|sınav|evrak|belge)\S*(?:[ \t]+[^\s.]+){0,12}?[ \t]+(?:online|on-line|çevrim ?içi|uzaktan)/g, " ");
  const UZAK = /(?:online|çevrim ?içi|uzaktan|webinar)/;
  // Yüksek lisans, staj, burs ve değişimde yalnızca başlığa güvenilir; metindeki tek sözcük yanıltır
  const metneBakilir = tur === null || ["etkinlik", "hackathon", "yarisma", "duyuru"].includes(tur);
  if (!/yüz yüze/.test(t) && ((UZAK.test(b) && !/(?:online|çevrim ?içi)\s+(?:ön ?)?(?:başvuru|kayıt)/.test(b)) || (metneBakilir && (UZAK.test(icerik) || /zoom|microsoft teams|youtube canlı/.test(icerik))))) return { online: true, sehir: null };
  if (kaynakSehir && new RegExp(`(${kucuk(kaynakSehir)}|yerleşke|kampüs|salonu|amfi|fakültemiz|yüksekokulumuz|merkezimiz)`).test(t)) return { online: false, sehir: kaynakSehir };
  const sehir = SEHIRLER.find((s) => t.includes(kucuk(s)));
  return sehir ? { online: false, sehir } : { online: null, sehir: null };
}

/** "Rektörlük Konferans Salonu", "... Salonunda" gibi yer bilgisi. */
export function yerBul(metin) {
  const m = /([A-ZÇĞİÖŞÜ][\wçğıöşüÇĞİÖŞÜ.'’ -]{2,60}?(?:Salonu|Amfisi|Amfi|Kütüphanesi|Merkezi|Binası|Fuaye Alanı))/.exec(metin ?? "");
  return m ? m[1].trim() : null;
}

const BASVURU_SITESI = /forms\.gle|docs\.google\.com\/forms|forms\.(office|cloud\.microsoft)|turnaportal|t3kys\.com|kariyerkapisi|\/\/[a-z-]*(basvuru|bursu?)[a-z-]*\.|(\/\/|\.)(ubys|obs|ebs)\.|\/oibs\/|\/apply\b|(\/\/|\.)apply\.|apply\.|turkiye\.gov\.tr|uidb-pbs/i;
const BASVURU_DEGIL = /\.(pdf|docx?|xlsx?|jpe?g|png|zip|rar)(\?|$)|kılavuz|kilavuz|yönerge|yonerge|ücret|ucret|dilekçe|dilekce|formlar|mailto:|facebook\.com|twitter\.com|\/\/x\.com|linkedin\.com|whatsapp|t\.me\//i;

/**
 * Başvuru bağlantısı: başvurunun gerçekten yapıldığı sayfa. Belgeler, kılavuzlar ve başka duyurular başvuru
 * bağlantısı sayılmaz; emin olunamazsa null (uygulama o zaman ilanın kendi sayfasını açar).
 */
export function basvuruLinkiBul(baglantilar) {
  let enIyi = null, enIyiPuan = 0;
  for (const b of baglantilar) {
    const metin = kucuk(b.metin);
    let adres = b.url;
    try { adres = decodeURIComponent(b.url); } catch { /* bozuk kodlama */ }
    if (BASVURU_DEGIL.test(adres) || BASVURU_DEGIL.test(metin)) continue;
    const site = BASVURU_SITESI.test(adres);
    const duyuru = /\/(tr\/)?(duyuru|haber|news|announcement|icerik|content|etkinlik)/i.test(adres);
    const puan = (site ? 3 : 0) + (/başvur|kayıt ol|kayıt form|online kayıt|apply/.test(metin) && !duyuru ? 2 : 0) + (/basvur|apply|kayit/i.test(adres) && !duyuru ? 1 : 0);
    if (puan > enIyiPuan) { enIyi = b.url; enIyiPuan = puan; }
  }
  return enIyi;
}

/**
 * "Etkinlik günü" sayfanın kendi yayın tarihi mi? Etkinlik, duyurulduğu günden önce olmaz; aynı günse yalnızca başlığı etkinlik
 * anlatan ilanda gerçektir. Yoksa "… Lisansüstü Öğrenci Alım İlanı" yayımlandığı günün etkinliği sanılıp ertesi gün kaybolur.
 */
export function etkinlikGunuGercekMi(baslik, gun, yayin) {
  if (!gun || !yayin || gun > yayin) return !!gun;
  return ETKINLIK_BASLIGI.test(kucuk(baslik)) && !/başvuru|alım|ilan/.test(kucuk(baslik));
}

const ETKINLIK_BASLIGI = /kongre|konferans|sempozyum|buluşma|söyleşi|panel(?!i? üye)|seminer|zirve|fuar|toplantı|\bgünü|paylaşım|kurs|kamp|atölye|gezi|kariyer|fırsatları/;
/** Etkinlik başlıklı ilanda takvim kutusundaki gün: "Tarih: 25 Aralık 2026", "Etkinlik Bilgisi: Başlangıç: 16 Nisan 2027 Cuma 12:00". */
export function etkinlikGunuBul(baslik, metin, yayin, yayinKesin) {
  if (!ETKINLIK_BASLIGI.test(kucuk(baslik)) || /başvuru/.test(kucuk(baslik))) return null;
  const t = kucuk(metin);
  for (const d of tarihleriBul(metin, yayin, yayinKesin)) {
    const once = t.slice(Math.max(0, d.konum - 60), d.konum);
    if (/(yayın\S*|eklenme|güncelle\S*|oluşturulma|ilan)\s+tarihi?\s*:?\s*$/.test(once)) continue;
    if (/(^|\n)\s*(tarih|gün|etkinlik bilgisi:?\s*başlangıç)\s*[:|]?\s*$/.test(once)) return d.iso;
    if (d.aralikBasi && /^[^\n]{4,40}tarihleri\s+arasında/.test(t.slice(d.konum, d.konum + 70)) && /kurs|kamp/.test(kucuk(baslik)) && !/başvur|kayıt/.test(cumleBasi(t, d.konum))) return d.iso;
  }
  return null;
}

export function kuralIleAyristir({ baslik, metin, yayin, yayinKesin = true, baglantilar = [], kaynakId, sehir }) {
  const tarihler = tarihleriSinifla(`${baslik}. ${metin}`, yayin, yayinKesin);
  if (!tarihler.son_basvuru_tarihi && !tarihler.etkinlik_tarihi) tarihler.etkinlik_tarihi = etkinlikGunuBul(baslik, metin, yayin, yayinKesin);
  const tur = turBul(baslik, metin, kaynakId);
  const konum = konumBul(metin, sehir === undefined ? "Bandırma" : sehir, { baslik, tur });
  return {
    tur,
    ...tarihler,
    ...konum,
    yer: yerBul(metin),
    basvuru_linki: basvuruLinkiBul(baglantilar),
  };
}

const IL = ["adana", "adıyaman", "afyon", "ağrı", "aksaray", "amasya", "ankara", "antalya", "ardahan", "artvin", "aydın", "balıkesir", "bandırma", "bartın", "batman", "bayburt", "bilecik", "bingöl", "bitlis", "bolu", "burdur", "bursa", "çanakkale", "çankırı", "çorum", "denizli", "diyarbakır", "düzce", "edirne", "elazığ", "erzincan", "erzurum", "eskişehir", "gaziantep", "giresun", "gümüşhane", "hakkari", "hatay", "ığdır", "isparta", "istanbul", "izmir", "kahramanmaraş", "karabük", "karaman", "kars", "kastamonu", "kayseri", "kilis", "kırıkkale", "kırklareli", "kırşehir", "kocaeli", "konya", "kütahya", "malatya", "manisa", "mardin", "mersin", "muğla", "muş", "nevşehir", "niğde", "ordu", "osmaniye", "rize", "sakarya", "samsun", "siirt", "sinop", "sivas", "şanlıurfa", "şırnak", "tekirdağ", "tokat", "trabzon", "tunceli", "uşak", "van", "yalova", "yozgat", "zonguldak"];
const TURKIYE = new RegExp(`türkiye|turkey|türk(?!çe)|t\\.c\\.|üniversitesi|tübitak|teknofest|gençlik ve spor|bakanlığı|belediye|(?<![a-zçğıöşü])(${IL.join("|")})`); // il adı kelime başında olmalı ("prize" ≠ Rize)

/** İlan Türkiye'de / Türkiye'den bir kurumca mı düzenleniyor? (Başlıkta Türkçe harf, metinde Türkiye, il ya da kurum adı.) */
export function turkiyeMi(baslik, metin) {
  if (/[çğıöşüÇĞİÖŞÜ]/.test(baslik ?? "")) return true;
  return TURKIYE.test(kucuk(`${baslik}\n${metin}`));
}
