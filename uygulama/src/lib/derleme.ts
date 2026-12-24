import { readFile } from "node:fs/promises";
import { cache } from "react";
import { firsatTamamla } from "./firsat";
import type { Firsat } from "./tipler";

/** Yalnızca derleme sırasında: scripts/anlik.mjs'nin ürettiği liste. */
export const ilanlariOku = cache(async (): Promise<Firsat[]> => (JSON.parse(await readFile("public/veri/ilanlar.json", "utf8")).ilanlar as Partial<Firsat>[]).map(firsatTamamla));
