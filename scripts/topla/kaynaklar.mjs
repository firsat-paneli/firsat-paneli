// Taranan kaynaklar. Hepsi BANÜ'nün ortak içerik yönetim sistemini kullanır:
// liste sayfası /tr/<birim>/Duyuru/Liste, duyuru sayfası /tr/<birim>/d/<ad>-<numara>.
// Yeni bir BANÜ birimi eklemek için bu listeye bir satır eklemek yeter.

export const KAYNAKLAR = [
  { id: "banu-duyurular", ad: "BANÜ Duyurular", liste: "https://www.bandirma.edu.tr/tr/www/Duyuru/Liste?k=-1" },
  { id: "banu-kagem", ad: "BANÜ Kariyer Merkezi (KAGEM)", liste: "https://kagem.bandirma.edu.tr/tr/kagem/Duyuru/Liste?k=-1" },
  { id: "banu-erasmus", ad: "BANÜ Erasmus Koordinatörlüğü", liste: "https://erasmus.bandirma.edu.tr/tr/erasmus/Duyuru/Liste?k=-1" },
  { id: "banu-ydyo", ad: "BANÜ Yabancı Diller Yüksekokulu", liste: "https://ydyo.bandirma.edu.tr/tr/ydyo/Duyuru/Liste?k=-1" },
  { id: "banu-lee", ad: "BANÜ Lisansüstü Eğitim Enstitüsü", liste: "https://lee.bandirma.edu.tr/tr/lee/Duyuru/Liste?k=-1" },
  { id: "banu-sksdb", ad: "BANÜ Sağlık, Kültür ve Spor", liste: "https://sksdb.bandirma.edu.tr/tr/sksdb/Duyuru/Liste?k=-1" },
  { id: "banu-oidb", ad: "BANÜ Öğrenci İşleri", liste: "https://oidb.bandirma.edu.tr/tr/oidb/Duyuru/Liste?k=-1" },
];

/** Bir duyurunun yayın tarihinden kaç gün eskisine kadar bakılacağı. */
export const EN_ESKI_GUN = 45;
