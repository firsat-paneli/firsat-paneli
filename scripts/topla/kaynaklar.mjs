// Taranan kaynaklar.
//   tip "banu":  BANÜ'nün ortak içerik yönetim sistemi (banu.mjs). Liste /tr/<birim>/Duyuru/Liste, duyuru /tr/<birim>/d/<ad>-<no>.
//   tip "genel": diğer siteler (genel.mjs). "desen", liste sayfasındaki hangi bağlantıların ilan olduğunu söyler.
// Alanlar:
//   universite   kısa ad; profildeki üniversite seçimiyle aynı yazılmalı (src/lib/secenekler.ts)
//   sehir        kampüs/salon geçen duyurularda kullanılacak şehir
//   okulaOzel    true: bu birimin ilanları (Erasmus, öğrenci işleri…) yalnızca o üniversitenin öğrencilerine açıktır
//   hepsiIlgili  true: sitedeki her ilan öğrenciye yöneliktir (hackathon siteleri), anahtar kelime elemesi yapılmaz
//   varsayilanTur  ilan türü "duyuru"/"etkinlik" çıkarsa yerine kullanılacak tür
//   sinir        kaynaktan en fazla kaç ilan incelensin (varsayılan --sinir, 12)

const banu = (id, ad, liste, ek = {}) => ({ id, ad, liste, tip: "banu", universite: "BANÜ", sehir: "Bandırma", ...ek });

const mcbu = (id, ad, liste, ek = {}) => ({
  id, ad, liste, tip: "genel", universite: "MCBÜ", sehir: "Manisa",
  desen: /^https:\/\/[a-z0-9-]+\.mcbu\.edu\.tr\/Duyuru\/[^/?#]+$/i, ...ek,
});

export const KAYNAKLAR = [
  banu("banu-duyurular", "BANÜ Duyurular", "https://www.bandirma.edu.tr/tr/www/Duyuru/Liste?k=-1"),
  banu("banu-kagem", "BANÜ Kariyer Merkezi (KAGEM)", "https://kagem.bandirma.edu.tr/tr/kagem/Duyuru/Liste?k=-1"),
  banu("banu-erasmus", "BANÜ Erasmus Koordinatörlüğü", "https://erasmus.bandirma.edu.tr/tr/erasmus/Duyuru/Liste?k=-1", { okulaOzel: true }),
  banu("banu-ydyo", "BANÜ Yabancı Diller Yüksekokulu", "https://ydyo.bandirma.edu.tr/tr/ydyo/Duyuru/Liste?k=-1", { okulaOzel: true }),
  banu("banu-lee", "BANÜ Lisansüstü Eğitim Enstitüsü", "https://lee.bandirma.edu.tr/tr/lee/Duyuru/Liste?k=-1"),
  banu("banu-sksdb", "BANÜ Sağlık, Kültür ve Spor", "https://sksdb.bandirma.edu.tr/tr/sksdb/Duyuru/Liste?k=-1", { okulaOzel: true }),
  banu("banu-oidb", "BANÜ Öğrenci İşleri", "https://oidb.bandirma.edu.tr/tr/oidb/Duyuru/Liste?k=-1", { okulaOzel: true }),

  // Manisa Celal Bayar Üniversitesi: bütün birimler aynı sistem; duyuru adresi <birim>.mcbu.edu.tr/Duyuru/<ad>
  mcbu("mcbu-duyurular", "MCBÜ Duyurular", "https://www.mcbu.edu.tr/Arsiv/1/1"),
  mcbu("mcbu-ika", "MCBÜ İstihdam ve Kariyer", "https://ika.mcbu.edu.tr/", { okulaOzel: true }),
  mcbu("mcbu-uluslararasi", "MCBÜ Uluslararası İlişkiler (Erasmus)", "https://international.mcbu.edu.tr/", { okulaOzel: true }),
  mcbu("mcbu-oidb", "MCBÜ Öğrenci İşleri", "https://ogrenciisleri.mcbu.edu.tr/", { okulaOzel: true }),
  mcbu("mcbu-sks", "MCBÜ Sağlık, Kültür ve Spor", "https://sks.mcbu.edu.tr/", { okulaOzel: true }),
];

/** Bir duyurunun yayın tarihinden kaç gün eskisine kadar bakılacağı. */
export const EN_ESKI_GUN = 45;
