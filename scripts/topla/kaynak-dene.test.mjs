import { test } from "node:test";
import assert from "node:assert/strict";
import { robotsKapaliMi } from "./kaynak-dene.mjs";

test("robots.txt: herkese kapalı yol, daha uzun izin ve başka istemcinin kuralı", () => {
  const r = "User-agent: GPTBot\nDisallow: /\n\nUser-agent: *\nDisallow: /duyuru\nAllow: /duyuru/acik\nDisallow:";
  assert.equal(robotsKapaliMi(r, "/duyurular"), true);
  assert.equal(robotsKapaliMi(r, "/duyuru/acik/1"), false);
  assert.equal(robotsKapaliMi(r, "/haber"), false);
  assert.equal(robotsKapaliMi("", "/duyurular"), false);
});
