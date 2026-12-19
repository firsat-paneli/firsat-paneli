// Çalıştırma: npm run test:burs
import { test } from "node:test";
import assert from "node:assert/strict";
import type { SupabaseClient } from "@supabase/supabase-js";
import { bursooAdresleri, bursooAyristir, estkAlakasiz, estkAyristir, estkSonTarih, gunEkle, lisansaUygun } from "./ayristir";
import { burslariTopla } from "./topla";
import { kaydet } from "./kaydet";

const BUGUN = "2026-12-19";

// estk.org/burs-basvurulari yapısından kısaltılmış örnek (19.12.2026)
const ESTK_LISTE = `<html><body><h2>Aralık 2026</h2>
<article class="job"> <span class="flex size-12" aria-hidden="true"> DTL </span> <div class="min-w-0"> <h3><a href="https://estk.org/ilanlar/down-the-lane-2027-studyo-rezidansi" class="after:absolute">Down the Lane 2027: bir sanatçıya Melbourne'de bir aylık stüdyo rezidansı</a></h3> <p class="mt-0.5 truncate">Down the Lane Studios ve Culture Focus</p> <div class="mt-2.5 flex"> <span class="tag type">Burs</span> </div> </div> <span class="inline-flex font-mono">Yarın son gün</span>
</article>
<article class="job"> <span class="flex size-12" aria-hidden="true"> TÜB </span> <div class="min-w-0"> <h3><a href="https://estk.org/ilanlar/tubitak-2213-a-yurt-disi-doktora" class="after:absolute">TÜBİTAK 2213-A Yurt Dışı Doktora Burs Programı</a></h3> <p class="mt-0.5 truncate">TÜBİTAK</p> <div class="mt-2.5 flex"> <span class="tag type">Burs</span> </div> </div> <span class="inline-flex font-mono">Son: 31.12.2026</span>
</article>
<article class="job"> <span class="flex size-12" aria-hidden="true"> İKS </span> <div class="min-w-0"> <h3><a href="/ilanlar/iksv-egitim-bursu" class="after:absolute">İKSV eğitim bursu</a></h3> <p class="mt-0.5 truncate">İstanbul Kültür Sanat Vakfı (İKSV)</p> <div class="mt-2.5 flex"> <span class="tag type">Burs</span> <span class="tag">İstanbul</span> </div> </div> <span class="inline-flex font-mono">Son 4 gün</span>
</article>
<article class="job"> <span class="flex size-12" aria-hidden="true"> CTD </span> <div class="min-w-0"> <h3><a href="https://estk.org/ilanlar/uzaktan-burs" class="after:absolute">Çevrim içi araştırma bursu</a></h3> <p class="mt-0.5 truncate">Cornell Tech</p> <div class="mt-2.5 flex"> <span class="tag type">Burs</span> <span class="tag">Uzaktan</span> </div> </div> <span class="inline-flex font-mono">Sürekli açık</span>
</article>
<article class="job"> <div class="min-w-0"> <h3><a href="https://estk.org/ilanlar/gecmis-burs" class="after:absolute">Süresi geçmiş burs</a></h3> <p>Bir vakıf</p> <div class="mt-2.5 flex"> <span class="tag type">Burs</span> </div> </div> <span>Son: 10.12.2026</span>
</article>
<article class="job"> <div class="min-w-0"> <h3><a href="https://estk.org/ilanlar/bir-is-ilani" class="after:absolute">Proje asistanı</a></h3> <p>Bir dernek</p> <div class="mt-2.5 flex"> <span class="tag type">İş</span> </div> </div> <span>Son: 05.01.2027</span>
</article>
</body></html>`;

// bursoo.com/burs/<ad> yapısından kısaltılmış örnek (sınıflar çıkarıldı)
const bursooSayfa = (ld: Record<string, unknown>, kutular: Record<string, string | string[]>, resmi = "https://www.tev.org.tr/burs") => `<html><head>
<script type="application/ld+json">${JSON.stringify({ "@context": "https://schema.org", "@graph": [ld, { "@type": "BreadcrumbList" }] })}</script></head><body><main>
<section><div><span>Vakıf</span><span>Lisans</span></div><div><h1>${ld.name}</h1></div><div><a href="${resmi}">Resmî başvuruya git</a></div></section>
<section><div>BİR BAKIŞTA</div><div>${Object.entries(kutular).map(([k, v]) => `<div><div><span>${k}</span></div>${([] as string[]).concat(v).map((x) => `<div>${x}</div>`).join("")}</div>`).join("")}</div></section>
</main></body></html>`;

const TEV = bursooSayfa(
  { "@type": "MonetaryGrant", name: "TEV Üniversite (Eğitim) Bursu", funder: { "@type": "Organization", name: "Türk Eğitim Vakfı (TEV)" }, description: "Uzun açıklama", educationalLevel: ["Lisans"] },
  { "BURS TUTARI": "5.800 TL/ay (Ekim–Haziran, 9 ay)", "SON BAŞVURU": ["Tahmini dönem", "yıllık program"], "EĞİTİM SEVİYESİ": "Lisans", "BÖLÜM / ALAN": "Tüm bölümler", "ŞEHİR / KAPSAM": "Türkiye geneli", "KURUM TÜRÜ": "Vakıf", "PROGRAM": "Her yıl açılır" },
);
const KONEV = bursooSayfa(
  { "@type": "MonetaryGrant", name: "KONEV Üniversite Öğrenim Bursu", funder: { name: "Konya Eğitim Kültür ve Sağlık Vakfı (KONEV)" }, educationalLevel: ["Lisans"] },
  { "BURS TUTARI": "Belirtilmemiş", "SON BAŞVURU": ["Tahmini dönem", "yıllık program"], "EĞİTİM SEVİYESİ": "Lisans", "ŞEHİR / KAPSAM": "Konya", "KURUM TÜRÜ": "Vakıf", "PROGRAM": "Her yıl açılır" },
  "https://www.konev.org.tr/burs/basvuru",
);
const DOKTORA = bursooSayfa(
  { "@type": "MonetaryGrant", name: "TÜBİTAK 2211 Doktora Bursu", funder: { name: "TÜBİTAK" }, educationalLevel: ["Doktora"] },
  { "EĞİTİM SEVİYESİ": "Doktora", "ŞEHİR / KAPSAM": "Türkiye geneli", "KURUM TÜRÜ": "Devlet" },
);

test("estk rozeti: kesin tarih, kalan gün, yarın, sürekli açık", () => {
  assert.equal(estkSonTarih("Son: 29.12.2026", BUGUN), "2026-12-29");
  assert.equal(estkSonTarih("Son 4 gün", BUGUN), "2026-12-23");
  assert.equal(estkSonTarih("Yarın son gün", BUGUN), "2026-12-20");
  assert.equal(estkSonTarih("Bugün son gün", BUGUN), BUGUN);
  assert.equal(estkSonTarih("Sürekli açık", BUGUN), null);
  assert.equal(gunEkle("2026-12-30", 3), "2027-01-02");
});

test("estk liste: başlık, kurum, mutlak bağlantı, şehir/uzaktan; burs olmayan atlanır", () => {
  const l = estkAyristir(ESTK_LISTE, BUGUN);
  assert.equal(l.length, 5);
  assert.equal(l[1].baslik, "TÜBİTAK 2213-A Yurt Dışı Doktora Burs Programı");
  assert.equal(l[1].kurum, "TÜBİTAK");
  assert.equal(l[1].son_basvuru_tarihi, "2026-12-31");
  assert.equal(l[1].tur, "burs");
  assert.equal(l[1].kaynak_id, "estk");
  assert.equal(l[2].detay_linki, "https://estk.org/ilanlar/iksv-egitim-bursu");
  assert.equal(l[2].kaynak_url, l[2].detay_linki);
  assert.equal(l[2].sehir, "İstanbul");
  assert.equal(l[2].son_basvuru_tarihi, "2026-12-23");
  assert.equal(l[3].online, true);
  assert.equal(l[3].son_basvuru_tarihi, null);
  assert.equal(l[3].sehir, null);
  assert.equal(l[0].aciklama, null); // site metni kopyalanmaz
});

test("estk süzgeci: sanat rezidansı, gazetecilik, doktora sonrası elenir; doktora ve YL bursu kalır", () => {
  assert.ok(estkAlakasiz("Down the Lane 2027: bir sanatçıya Melbourne'de bir aylık stüdyo rezidansı"));
  assert.ok(estkAlakasiz("Uğur Mumcu Araştırmacı Gazetecilik Vakfı bursu"));
  assert.ok(estkAlakasiz("Cornell Tech: doktora sonrası bursu"));
  assert.ok(!estkAlakasiz("TÜBİTAK 2213-A Yurt Dışı Doktora Burs Programı"));
  assert.ok(!estkAlakasiz("Erasmus Mundus ortak yüksek lisans bursu"));
});

test("bursoo sitemap: yalnızca /burs/ adresleri, tekrarsız", () => {
  const xml = `<urlset><url><loc>https://bursoo.com/</loc></url><url><loc>https://bursoo.com/burs/tev-universite-egitim-bursu</loc></url>
  <url><loc>https://bursoo.com/burs/konev-universite-ogrenim-bursu</loc></url><url><loc>https://bursoo.com/burs/tev-universite-egitim-bursu</loc></url><url><loc>https://bursoo.com/takvim</loc></url></urlset>`;
  assert.deepEqual(bursooAdresleri(xml), ["https://bursoo.com/burs/tev-universite-egitim-bursu", "https://bursoo.com/burs/konev-universite-ogrenim-bursu"]);
});

test("bursoo profil: ad, kurum, resmî bağlantı, kendi özetimiz, seviye, kurum tipi", () => {
  const s = bursooAyristir(TEV, "https://bursoo.com/burs/tev-universite-egitim-bursu", BUGUN)!;
  assert.equal(s.baslik, "TEV Üniversite (Eğitim) Bursu");
  assert.equal(s.kurum, "Türk Eğitim Vakfı (TEV)");
  assert.equal(s.basvuru_linki, "https://www.tev.org.tr/burs");
  assert.equal(s.detay_linki, "https://bursoo.com/burs/tev-universite-egitim-bursu");
  assert.equal(s.son_basvuru_tarihi, null); // tahmini dönem -> Belirsiz
  assert.equal(s.sehir, null); // Türkiye geneli
  assert.deepEqual(s.seviyeler, ["lisans"]);
  assert.equal(s.kurum_tipi, "vakif_dernek");
  assert.match(s.aciklama!, /^Vakıf bursu · Lisans · Türkiye geneli · 5\.800 TL\/ay/);
  assert.doesNotMatch(s.aciklama!, /Uzun açıklama/);
});

test("bursoo profil: tek şehir sehir olur, belirtilmemiş tutar özete girmez", () => {
  const s = bursooAyristir(KONEV, "https://bursoo.com/burs/konev-universite-ogrenim-bursu", BUGUN)!;
  assert.equal(s.sehir, "Konya");
  assert.equal(s.basvuru_linki, "https://www.konev.org.tr/burs/basvuru");
  assert.doesNotMatch(s.aciklama!, /Belirtilmemiş/);
});

test("bursoo: doktora profili lisansa uygun değil, JSON-LD yoksa null", () => {
  assert.ok(!lisansaUygun(bursooAyristir(DOKTORA, "https://bursoo.com/burs/x", BUGUN)!.seviyeler));
  assert.equal(bursooAyristir("<html><body>404</body></html>", "https://bursoo.com/burs/y", BUGUN), null);
});

test("burslariTopla: estk süzgeci, estk'ye tek istek, yalnızca yeni bursoo profilleri", async () => {
  const sayfalar: Record<string, string> = {
    "https://estk.org/burs-basvurulari": ESTK_LISTE,
    "https://bursoo.com/sitemap.xml": `<urlset><url><loc>https://bursoo.com/burs/tev</loc></url><url><loc>https://bursoo.com/burs/konev</loc></url><url><loc>https://bursoo.com/burs/doktora</loc></url></urlset>`,
    "https://bursoo.com/burs/tev": TEV,
    "https://bursoo.com/burs/konev": KONEV,
    "https://bursoo.com/burs/doktora": DOKTORA,
  };
  const istenen: string[] = [];
  const getir = async (u: string) => { istenen.push(u); if (!(u in sayfalar)) throw new Error("HTTP 404"); return sayfalar[u]; };
  const { satirlar, ozet } = await burslariTopla({ bugun: BUGUN, mevcutBursoo: new Set(["https://bursoo.com/burs/tev"]), getir, bursooBekleme: 0, log: () => {} });
  const b = satirlar.map((s) => s.baslik);
  assert.ok(!b.some((x) => /rezidans/.test(x)), "sanat rezidansı elenmeli");
  assert.ok(!b.includes("Süresi geçmiş burs"));
  assert.ok(b.includes("TÜBİTAK 2213-A Yurt Dışı Doktora Burs Programı"));
  assert.ok(b.includes("KONEV Üniversite Öğrenim Bursu"));
  assert.ok(!istenen.includes("https://bursoo.com/burs/tev"), "kayıtlı profil tekrar okunmaz");
  assert.ok(!b.includes("TÜBİTAK 2211 Doktora Bursu"), "doktora profili elenmeli");
  assert.equal(istenen.filter((u) => u.startsWith("https://estk.org")).length, 1, "estk'ye tek istek");
  assert.deepEqual(ozet.map((o) => [o.kaynak, o.bulunan, o.alinan]), [["eSTK burs ilanları", 5, 3], ["Bursoo", 3, 1]]);
});

test("burslariTopla: bir kaynak hata verirse diğeri yine toplanır", async () => {
  const getir = async (u: string) => { if (u.includes("estk")) throw new Error("HTTP 403"); if (u.endsWith("sitemap.xml")) return `<loc>https://bursoo.com/burs/konev</loc>`; return KONEV; };
  const { satirlar, ozet } = await burslariTopla({ bugun: BUGUN, getir, bursooBekleme: 0, log: () => {} });
  assert.match(ozet[0].hata!, /403/);
  assert.equal(satirlar.length, 1);
});

/** Supabase istemcisinin kaydet() için gereken kısmını taklit eder. */
function sahteSupabase(mevcut: { kaynak_url: string; otomatik: boolean }[], upsertHatalari: string[] = []) {
  const yazilan: Record<string, unknown>[][] = [];
  const sb = {
    from: () => ({
      select: () => ({ in: async (_: string, adresler: string[]) => ({ data: mevcut.filter((m) => adresler.includes(m.kaynak_url)), error: null }) }),
      upsert: async (satirlar: Record<string, unknown>[]) => { yazilan.push(satirlar); const h = upsertHatalari.shift(); return { error: h ? { message: h } : null }; },
    }),
  } as unknown as SupabaseClient;
  return { sb, yazilan };
}

test("kaydet: elle düzenlenen satıra dokunmaz, 120 adresi parça parça okur", async () => {
  const satirlar = estkAyristir(ESTK_LISTE, BUGUN);
  const { sb, yazilan } = sahteSupabase([{ kaynak_url: satirlar[1].kaynak_url, otomatik: false }]);
  const r = await kaydet(sb, satirlar, () => {});
  assert.deepEqual(r, { yazilan: 4, atlanan: 1 });
  assert.ok(!yazilan[0].some((s) => s.kaynak_url === satirlar[1].kaynak_url));
});

test("kaydet: seviyeler/kurum_tipi sütunu yoksa bu alanları atlayarak yazar", async () => {
  const satir = bursooAyristir(TEV, "https://bursoo.com/burs/tev", BUGUN)!;
  const { sb, yazilan } = sahteSupabase([], ['column "seviyeler" of relation "firsatlar" does not exist']);
  const r = await kaydet(sb, [satir], () => {});
  assert.equal(r.yazilan, 1);
  assert.ok(!("seviyeler" in yazilan[1][0]) && !("kurum_tipi" in yazilan[1][0]));
});
