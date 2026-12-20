import { test } from "node:test";
import assert from "node:assert/strict";
import { hatirlatilacaklar, epostaIcerigi } from "./hatirlat.mjs";

const k = (tarih, ek = {}) => ({ firsat_id: tarih, eposta_7g_gonderildi: false, eposta_1g_gonderildi: false, firsatlar: { id: tarih, baslik: `İlan ${tarih}`, son_basvuru_tarihi: tarih }, ...ek });

test("7 gün ve 1 gün kala bir kez hatırlatır", () => {
  const b = "2027-01-10";
  const l = hatirlatilacaklar([k("2027-01-17"), k("2027-01-11"), k("2027-01-30"), k("2027-01-05"), k(null), k("2027-01-15", { eposta_7g_gonderildi: true })], b);
  assert.deepEqual(l.map((x) => [x.kayit.firsat_id, x.kalan]), [["2027-01-11", 1], ["2027-01-17", 7]]);
  assert.deepEqual(l[0].alanlar, { eposta_1g_gonderildi: true, eposta_7g_gonderildi: true });
});

test("e-posta başlığı ve kaçırma", () => {
  const { konu, html } = epostaIcerigi([{ kayit: k("2027-01-11", { firsatlar: { id: "x", baslik: "A<b>", son_basvuru_tarihi: "2027-01-11" } }), kalan: 1 }]);
  assert.equal(konu, "Yarın son gün: A<b>");
  assert.ok(html.includes("A&lt;b&gt;"));
});

test("push bildirimleri tarayıcı bayraklarını kullanır", () => {
  const l = hatirlatilacaklar([k("2027-01-11", { hatirlatma_1g_gonderildi: true }), k("2027-01-16")], "2027-01-10", "hatirlatma");
  assert.deepEqual(l.map((x) => x.kayit.firsat_id), ["2027-01-16"]);
  assert.deepEqual(l[0].alanlar, { hatirlatma_7g_gonderildi: true });
});
