import { test } from "node:test";
import assert from "node:assert/strict";
import { guncellemeYap } from "./yz-doldur.mjs";
import { yzDegerleriniKoru } from "./kaydet.mjs";

const yz = { ilgili: true, aciklama: "Mühendislik öğrencilerine yaz stajı.", guven: "yuksek", son_basvuru_tarihi: "2027-01-10", uygun_bolumler: ["Mühendislik"],
  uygun_siniflar: [3, 4], seviyeler: ["lisans"], min_gano: 2.5, sehir: "Ankara", online: false, dil_sarti_dil: null, dil_sarti_seviye: "B2", basvuru_linki: null };

test("yalnızca boş alanları doldurur, dolu olanları ezmez", () => {
  const satir = { son_basvuru_tarihi: "2026-12-30", uygun_bolumler: [], uygun_siniflar: [], seviyeler: ["mezun"], min_gano: null, sehir: null, online: true, dil_sarti_dil: null };
  const g = guncellemeYap(satir, yz, "T");
  assert.equal(g.son_basvuru_tarihi, undefined);
  assert.deepEqual(g.uygun_bolumler, ["Mühendislik"]);
  assert.deepEqual(g.uygun_siniflar, [3, 4]);
  assert.equal(g.seviyeler, undefined);
  assert.equal(g.min_gano, 2.5);
  assert.equal(g.sehir, "Ankara");
  assert.equal(g.online, undefined);
  assert.equal(g.dil_sarti_seviye, undefined, "dil olmadan seviye yazılmaz");
  assert.equal(g.yz_ozet, yz.aciklama);
  assert.equal(g.yz_guven, "yuksek");
  assert.equal(g.yz_islendi, "T");
  assert.equal(g.yz_hata, null);
});

test("toplayıcı tekrar yazarken yapay zekânın doldurduğu alanlar korunur", () => {
  const mevcut = [{ kaynak_url: "a", yz_islendi: "T", uygun_bolumler: ["Hukuk"], min_gano: 3 }, { kaynak_url: "b", yz_islendi: null, uygun_bolumler: ["Tıp"] }];
  const [a, b] = yzDegerleriniKoru([{ kaynak_url: "a", uygun_bolumler: [], min_gano: null, baslik: "x" }, { kaynak_url: "b", uygun_bolumler: [] }], mevcut);
  assert.deepEqual(a.uygun_bolumler, ["Hukuk"]);
  assert.equal(a.min_gano, 3);
  assert.equal(a.baslik, "x");
  assert.deepEqual(b.uygun_bolumler, [], "yapay zekâ işlememişse dokunulmaz");
});
