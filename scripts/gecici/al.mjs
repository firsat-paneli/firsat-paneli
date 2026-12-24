import { readFileSync, writeFileSync } from "node:fs";
import { sayfaGetir, tarayiciylaGetir } from "../topla/banu.mjs";
const l = JSON.parse(readFileSync(new URL("l.json", import.meta.url))), s = {}; let i = 0;
await Promise.all(Array.from({ length: 8 }, async () => { while (i < l.length) { const [u, b, k] = l[i++];
  try { let h = await sayfaGetir(u, { deneme: 1 }); if (h.replace(/<[^>]+>/g, "").trim().length < 1500 || !/<a /.test(h)) h = await tarayiciylaGetir(u) ?? h;
    s[u] = { b, k, h: h.replace(/<(script|style|svg)[\s\S]*?<\/\1>/gi, "").replace(/\s+/g, (x) => x.includes("\n") ? "\n" : " ") }; } catch (e) { s[u] = { b, k, e: e.message }; } } }));
writeFileSync("/tmp/s.json", JSON.stringify(s));
