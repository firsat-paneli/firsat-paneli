import { test } from "node:test";
import assert from "node:assert/strict";
import { cerezGecerli, cerezUret } from "./oturum";
import { formuSatiraCevir } from "./form";
import { kaynakOzeti, type YoneticiIlani } from "./ozet";

test("oturum çerezi: doğru şifreyle geçerli, yanlış şifre/süre/biçimde geçersiz", () => {
  const simdi = 1_800_000_000_000;
  const c = cerezUret("gizli", simdi);
  assert.equal(cerezGecerli(c, "gizli", simdi + 1000), true);
  assert.equal(cerezGecerli(c, "baska", simdi + 1000), false);
  assert.equal(cerezGecerli(c, "gizli", simdi + 13 * 3600_000), false); // 12 saat sonra biter
  assert.equal(cerezGecerli(c.slice(0, -1) + (c.endsWith("0") ? "1" : "0"), "gizli", simdi), false);
  assert.equal(cerezGecerli("bozuk", "gizli", simdi), false);
  assert.equal(cerezGecerli(c, null, simdi), false);
  assert.equal(cerezGecerli(undefined, "gizli", simdi), false);
});

function form(o: Record<string, string>) {
  const f = new FormData();
  for (const [k, v] of Object.entries(o)) f.set(k, v);
  return f;
}

test("form: zorunlu alanlar ve link kontrolü", () => {
  assert.ok("hata" in formuSatiraCevir(form({ tur: "burs", detay_linki: "https://a.org" })));
  assert.ok("hata" in formuSatiraCevir(form({ baslik: "X", tur: "yok", detay_linki: "https://a.org" })));
  assert.ok("hata" in formuSatiraCevir(form({ baslik: "X", tur: "burs", detay_linki: "javascript:alert(1)" })));
  const r = formuSatiraCevir(form({ baslik: " Burs ", tur: "burs", detay_linki: "https://a.org", son_basvuru_tarihi: "2027-01-31", etkinlik_tarihi: "31.01.2027", online: "on" }));
  assert.ok(!("hata" in r));
  if ("hata" in r) return;
  assert.equal(r.id, null);
  assert.equal(r.satir.baslik, "Burs");
  assert.equal(r.satir.son_basvuru_tarihi, "2027-01-31");
  assert.equal(r.satir.etkinlik_tarihi, null);
  assert.equal(r.satir.universite, "tumu");
  assert.equal(r.satir.online, true);
  assert.equal(r.satir.otomatik, false);
});

test("kaynak özeti: sayım, son tarih, elle eklenenler", () => {
  const i = (kaynak_id: string | null, son: string | null, otomatik: boolean) => ({ kaynak_id, son_kontrol_tarihi: son, otomatik }) as YoneticiIlani;
  const o = kaynakOzeti([i("bursoo", "2026-12-19", true), i("bursoo", "2026-12-20", true), i(null, "2026-12-18", false), i("osym", null, true)]);
  assert.deepEqual(o, [
    { kaynak: "bursoo", adet: 2, son: "2026-12-20" },
    { kaynak: "elle", adet: 1, son: "2026-12-18" },
    { kaynak: "osym", adet: 1, son: null },
  ]);
});
