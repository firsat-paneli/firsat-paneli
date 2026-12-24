import { test } from "node:test";
import assert from "node:assert/strict";
import { detayAyristir, listeAyristir, metneCevir, noktaliTarih } from "./banu.mjs";
import { kaydet } from "./kaydet.mjs";

const LISTE = `<html><body><div class="liste">
  <div class="kart"><a href="/tr/kagem/d/Ulusal-Staj-Programi-2026-Yili-Basvurulari-Uzatildi-96020"><img></a>
    <div><h5><a href="/tr/kagem/d/Ulusal-Staj-Programi-2026-Yili-Basvurulari-Uzatildi-96020">Ulusal Staj Programı 2026 Yılı Başvuruları Uzatıldı!</a></h5>
    <p>Ulusal Staj Programı’nın 2027 yılı başvuruları 11 Ocak 2027 tarihine uzatıldı.</p>
    <ul><li><a href="/tr/kagem/d/Ulusal-Staj-Programi-2026-Yili-Basvurulari-Uzatildi-96020">Görüntüle</a></li><li><i></i>14.12.2026</li><li>|</li><li>112</li></ul></div></div>
  <div class="kart"><div><h5><a href="/tr/kagem/d/ISKUR-Genclik-Programi-Ogrenci-Toplantisi-95445">İŞKUR Gençlik Programı Öğrenci Toplantısı</a></h5>
    <p>İŞKUR Gençlik Programı kapsamında...</p><ul><li>16.11.2026</li></ul></div></div>
</div></body></html>`;

const DETAY = `<html><body><header><h4>HIZLI ERİŞİM</h4></header><main><div>
  <h3>ÜNİDES 8. Dönem Başvuruları Başladı</h3>
  <p>Gençlik ve Spor Bakanlığı tarafından ÜNİDES kapsamında 8. dönem başvuruları başladı.</p>
  <p>ÜNİDES 8. Dönem başvuruları 11 Şubat 2027 tarihine kadar gerçekleştirilebilecek. Başvuru için <a href="https://unides.gsb.gov.tr">tıklayınız</a>.</p>
  <p>Gösterim: 165 Güncelleme Tarihi: 18 Aralık 2026</p>
</div></main></body></html>`;

test("liste: başlık, mutlak bağlantı, özet, yayın tarihi", () => {
  const l = listeAyristir(LISTE, "https://kagem.bandirma.edu.tr/tr/kagem/Duyuru/Liste?k=-1");
  assert.equal(l.length, 2);
  assert.equal(l[0].url, "https://kagem.bandirma.edu.tr/tr/kagem/d/Ulusal-Staj-Programi-2026-Yili-Basvurulari-Uzatildi-96020");
  assert.equal(l[0].baslik, "Ulusal Staj Programı 2026 Yılı Başvuruları Uzatıldı!");
  assert.equal(l[0].yayin, "2026-12-14");
  assert.match(l[0].ozet, /11 Ocak 2027/);
  assert.equal(l[1].yayin, "2026-11-16");
});

test("detay: başlık, metin (gösterim satırı hariç), bağlantılar", () => {
  const d = detayAyristir(DETAY, "https://www.bandirma.edu.tr/tr/www/d/UNIDES-96139");
  assert.equal(d.baslik, "ÜNİDES 8. Dönem Başvuruları Başladı");
  assert.match(d.metin, /11 Şubat 2027 tarihine kadar/);
  assert.doesNotMatch(d.metin, /Gösterim/);
  assert.equal(d.baglantilar[0].url, "https://unides.gsb.gov.tr/");
});

test("noktalı tarih", () => assert.equal(noktaliTarih("9.12.2026"), "2026-12-09"));

function sahteSb({ mevcut = [], hatalar = [] }) {
  const yazilan = [];
  return {
    yazilan,
    from: () => ({
      select: () => ({ in: async () => ({ data: mevcut, error: null }) }),
      upsert: async (satirlar) => {
        const h = hatalar.shift();
        if (h) return { error: { message: h } };
        yazilan.push(...satirlar);
        return { error: null };
      },
    }),
  };
}

test("kaydet: elle düzenlenen satıra dokunmaz", async () => {
  const sb = sahteSb({ mevcut: [{ kaynak_url: "a", otomatik: false }] });
  const r = await kaydet(sb, [{ kaynak_url: "a", tur: "burs" }, { kaynak_url: "b", tur: "staj" }], () => {});
  assert.deepEqual(r, { yazilan: 1, atlanan: 1 });
  assert.equal(sb.yazilan[0].kaynak_url, "b");
});

test("kaydet: şema eksikse yeni alanları ve türleri atlayarak yazar", async () => {
  const sb = sahteSb({ hatalar: ["Could not find the 'seviyeler' column of 'firsatlar' in the schema cache", 'invalid input value for enum firsat_turu: "kadro"'] });
  await kaydet(sb, [{ kaynak_url: "x", tur: "kadro", seviyeler: ["mezun"], kurum_tipi: "kamu" }], () => {});
  assert.equal(sb.yazilan[0].tur, "duyuru");
  assert.equal("seviyeler" in sb.yazilan[0], false);
});

test("detay: menüdeki h3 yerine duyuru başlığı seçilir", () => {
  const html = `<nav><div><h3>Yönetim</h3><a href="/x">x</a></div></nav><main><div><h3>ÜNİDES 8. Dönem Başvuruları Başladı</h3><p>Başvurular 11 Şubat 2027 tarihine kadar.</p></div></main>`;
  const d = detayAyristir(html, "https://www.bandirma.edu.tr/tr/www/d/x-1", "ÜNİDES 8. Dönem Başvuruları Başladı");
  assert.equal(d.baslik, "ÜNİDES 8. Dönem Başvuruları Başladı");
  assert.match(d.metin, /11 Şubat 2027/);
});

test("eski Türkçe kodlamalı sayfa doğru okunur", () => {
  const govde = (meta) => new Uint8Array([...Buffer.from(meta, "latin1"), 0xd0, 0xfe, 0xfd]); // Ğşı
  assert.ok(metneCevir(govde("<p>"), "text/html; charset=windows-1254").endsWith("Ğşı"));
  assert.ok(metneCevir(govde('<meta charset="iso-8859-9">'), "text/html").endsWith("Ğşı"));
  assert.equal(metneCevir(new Uint8Array(Buffer.from("Ğşı")), null), "Ğşı");
  assert.equal(metneCevir(new Uint8Array(Buffer.from("Ğşı")), "text/html; charset=yok"), "Ğşı");
});
