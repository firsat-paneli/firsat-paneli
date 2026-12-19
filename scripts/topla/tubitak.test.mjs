import { test } from "node:test";
import assert from "node:assert/strict";
import { basvuruTarihleri, duyuruAyristir, programAyristir, programBaglantilari, satira, turSec } from "./tubitak.mjs";

test("TÜBİTAK başvuru tarih aralıkları", () => {
  assert.deepEqual(basvuruTarihleri("Başvurular 2 Kasım 2026 - 16 Kasım 2026 tarihleri arasında"), { bas: "2026-11-02", son: "2026-11-16" });
  assert.deepEqual(basvuruTarihleri("başvuru 2-16 Kasım 2026"), { bas: "2026-11-02", son: "2026-11-16" });
  assert.deepEqual(basvuruTarihleri("01.03.2027 – 10.03.2027"), { bas: "2027-03-01", son: "2027-03-10" });
  assert.deepEqual(basvuruTarihleri("Son başvuru tarihi: 5 Ocak 2027"), { bas: null, son: "2027-01-05" });
  assert.deepEqual(basvuruTarihleri("yıl boyunca açık"), { bas: null, son: null });
});

test("TÜBİTAK program sayfaları ve duyurular", () => {
  const liste = `<main><a href="/tr/burslar/lisans-onlisans">Üst</a><a href="/tr/burslar/lisans-onlisans/burs-programlari/2209-a">2209-A</a><a href="/tr/burslar/lisans-onlisans/staj/2247-c-star">STAR</a></main>`;
  assert.equal(programBaglantilari(liste).length, 2);
  const p = programAyristir(`<main><h1>2247-C Stajyer Araştırmacı Burs Programı (STAR)</h1><p>Başvurular 2 Kasım 2026 - 16 Kasım 2026 tarihleri arasında alınacaktır.</p><a href="https://ebideb.tubitak.gov.tr/">Başvur</a></main>`, "https://tubitak.gov.tr/tr/burslar/lisans-onlisans/staj/2247-c-star", "STAR");
  assert.equal(p.son, "2026-11-16");
  assert.equal(turSec(p), "staj");
  const s = satira(p, "2026-11-01");
  assert.equal(s.universite, "tumu");
  assert.equal(s.kaynak_url, p.url);
  assert.equal(s.basvuru_linki, "https://ebideb.tubitak.gov.tr/");
  const d = duyuruAyristir(`<div class="view-content"><div class="views-row"><span class="views-field-title"><a href="/tr/duyuru/2209-a-cagrisi">2209-A Üniversite Öğrencileri Araştırma Projeleri çağrısı</a></span><time class="datetime" datetime="2026-12-01T10:00:00Z"></time></div><div class="views-row"><span class="views-field-title"><a href="/tr/duyuru/1507">1507 KOBİ çağrısı</a></span></div></div>`);
  assert.equal(d.length, 1);
  assert.equal(d[0].yayin, "2026-12-01");
  assert.equal(turSec(d[0]), "burs");
});
