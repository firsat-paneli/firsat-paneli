import { test } from "node:test";
import assert from "node:assert/strict";
import { kaydet, tekillestir } from "./kaydet.mjs";

// Supabase istemcisinin kaydet()'in kullandığı kısmını taklit eder.
function sahteIstemci(mevcut = []) {
  const kayit = { okumalar: [], yazilan: null };
  return {
    kayit,
    from: () => ({
      select: () => ({
        in: async (_s, adresler) => {
          kayit.okumalar.push(adresler.length);
          return { data: mevcut.filter((m) => adresler.includes(m.kaynak_url)), error: null };
        },
      }),
      upsert: async (satirlar) => {
        const adresler = satirlar.map((s) => s.kaynak_url);
        if (new Set(adresler).size !== adresler.length) return { error: { message: "ON CONFLICT DO UPDATE command cannot affect row a second time" } };
        kayit.yazilan = satirlar;
        return { error: null };
      },
    }),
  };
}

test("tekillestir: aynı kaynak_url'den ilkini bırakır", () => {
  const l = tekillestir([{ kaynak_url: "a", baslik: "1" }, { kaynak_url: "b" }, { kaynak_url: "a", baslik: "2" }]);
  assert.deepEqual(l.map((s) => s.kaynak_url), ["a", "b"]);
  assert.equal(l[0].baslik, "1");
});

test("kaydet: tekrarlanan ilanlar tek yazılır, elle eklenenlere dokunulmaz, okuma parçalı", async () => {
  const satirlar = Array.from({ length: 120 }, (_, i) => ({ kaynak_url: `https://x.edu.tr/${i % 110}` }));
  const sb = sahteIstemci([{ kaynak_url: "https://x.edu.tr/3", otomatik: false }]);
  const sonuc = await kaydet(sb, satirlar, () => {});
  assert.deepEqual(sb.kayit.okumalar, [50, 50, 10]);
  assert.equal(sonuc.yazilan, 109);
  assert.equal(sonuc.atlanan, 1);
  assert.ok(!sb.kayit.yazilan.some((s) => s.kaynak_url === "https://x.edu.tr/3"));
});

test("ek açılmadıysa önceki son tarih korunur, ek okunup tarih çıkmadıysa korunmaz", async () => {
  const mevcut = [1, 2].map((i) => ({ kaynak_url: `https://x.edu.tr/${i}`, otomatik: true, son_basvuru_tarihi: "2027-01-10", basvuru_baslangic_tarihi: "2027-01-01" }));
  const sb = sahteIstemci(mevcut);
  await kaydet(sb, [{ kaynak_url: "https://x.edu.tr/1", son_basvuru_tarihi: null, _ekOkunamadi: true }, { kaynak_url: "https://x.edu.tr/2", son_basvuru_tarihi: null }], () => {});
  assert.deepEqual(sb.kayit.yazilan, [{ kaynak_url: "https://x.edu.tr/1", son_basvuru_tarihi: "2027-01-10", basvuru_baslangic_tarihi: "2027-01-01" }, { kaynak_url: "https://x.edu.tr/2", son_basvuru_tarihi: null }]);
});
