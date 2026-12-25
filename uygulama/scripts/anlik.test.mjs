import test from "node:test";
import assert from "node:assert/strict";
import { yayinaHazirla } from "./anlik.mjs";
const bugun = "2026-12-24";
const ilan = (x) => ({ id: "a", baslik: "Örnek Vakfı Bursu", tur: "burs", detay_linki: "https://a.org/1", universite: "tumu", uygun_bolumler: [], ...x });
const hazirla = (l, o) => yayinaHazirla(l, { bugun, ...o });

test("iç alanlar ve boş alanlar yayınlanmaz", () => {
  const [s] = hazirla([ilan({ yz_ham: { gizli: 1 }, otomatik: true, kurum: null })]);
  assert.deepEqual(Object.keys(s).sort(), ["baslik", "detay_linki", "id", "otomatik", "tur", "universite"]);
});
test("öğrenciye yönelik olmayan, çok eski ve bozuk adresli ilanlar elenir", () => {
  assert.equal(hazirla([ilan({ yz_ilgili: false }), ilan({ son_basvuru_tarihi: "2026-11-01" }), ilan({ detay_linki: "javascript:alert(1)" })]).length, 0);
});
test("www'lu ve www'suz aynı ilan bir kez yayınlanır", () => {
  assert.equal(hazirla([ilan({ kaynak_id: "x" }), ilan({ id: "b", kaynak_id: "x", detay_linki: "https://www.a.org/1/" })]).length, 1);
});
test("süresi geçen kopya açık ilanı elemez", () => {
  const s = hazirla([ilan({ kaynak_id: "x", otomatik: false, son_basvuru_tarihi: "2026-12-23" }), ilan({ id: "b", kaynak_id: "x", son_basvuru_tarihi: "2026-12-25" })]);
  assert.equal(s[0].id, "b");
});
test("şirket stajları istenirse gizlenir, kamu stajı kalır", () => {
  const l = [ilan({ tur: "staj", kurum_tipi: "ozel_sektor" }), ilan({ id: "b", baslik: "Ulusal Staj Programı", tur: "staj", kurum_tipi: "kamu" })];
  assert.deepEqual(hazirla(l, { ozelStajGizle: true }).map((x) => x.id), ["b"]);
  assert.equal(hazirla([ilan({ baslik: "Örnek Teknoloji A.Ş. İş Programı", tur: "duyuru" })], { ozelStajGizle: true }).length, 0);
  assert.equal(hazirla(l).length, 2);
});
