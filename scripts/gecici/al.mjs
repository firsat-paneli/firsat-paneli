import { readFileSync, writeFileSync } from "node:fs";
const l = JSON.parse(readFileSync(new URL("a.json", import.meta.url))), s = {}; let i = 0;
await Promise.all(Array.from({ length: 6 }, async () => { while (i < l.length) { const a = l[i++];
  try { const r = await fetch(a.url, { headers: { "user-agent": "Mozilla/5.0 (compatible; FirsatRadari-Toplayici/1.0; +https://github.com/firsat-paneli/firsat-paneli)" }, signal: AbortSignal.timeout(20000) }); const b = Buffer.from(await r.arrayBuffer()); s[a.url] = { d: r.status, n: b.length, b: b.length < 4e6 ? b.toString("base64") : null }; } catch (e) { s[a.url] = { e: e.message }; } } }));
writeFileSync("/tmp/s.json", JSON.stringify(s));
