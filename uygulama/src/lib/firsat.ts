import type { Firsat } from "./tipler";

/** Yayın dosyasında boş alanlar taşınmaz; burada varsayılanlarıyla tamamlanır. */
export function firsatTamamla(f: Partial<Firsat>): Firsat {
  return {
    kurum: null, aciklama: null, basvuru_linki: null, son_basvuru_tarihi: null, basvuru_baslangic_tarihi: null, etkinlik_tarihi: null,
    yer: null, sehir: null, online: null, universite: "tumu", uygun_bolumler: [], uygun_siniflar: [], dil_sarti_dil: null,
    dil_sarti_seviye: null, kaynak_id: null, son_kontrol_tarihi: null, ...f,
  } as Firsat;
}
