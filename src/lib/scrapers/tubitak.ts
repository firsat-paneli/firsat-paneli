import * as cheerio from "cheerio";

export const TUBITAK_BASE_URL = "https://tubitak.gov.tr";
export const TUBITAK_PROGRAMS_URL = `${TUBITAK_BASE_URL}/tr/burslar/lisans-onlisans`;
export const TUBITAK_ANNOUNCEMENTS_URL = `${TUBITAK_BASE_URL}/tr/duyuru`;

export interface TubitakItem {
  slug: string;
  section: "program" | "duyuru";
  title: string;
  sourceUrl: string;
  applicationUrl: string | null;
  publishedDate: string | null;
  applicationStart: string | null;
  applicationEnd: string | null;
  summary: string | null;
}

export interface TubitakScrapeOptions {
  onlyUpcoming?: boolean;
  referenceDate?: string;
}

export interface TubitakScrapeResult {
  source: string;
  checked_at: string;
  program_count: number;
  announcement_rows: number;
  matched_count: number;
  skipped_past_count: number;
  items: TubitakItem[];
}

const INCLUDE_KW = [
  "staj", "star", "lisans", "önlisans", "onlisans", "öğrenci", "ogrenci",
  "2205", "2209", "2247", "2248", "biçaba", "bicaba",
  "hackathon", "yarışma", "yarisma", "teknofest",
];

const EXCLUDE_KW = [
  "sonuçları açıklandı", "sonuclari aciklandi", "2232", "2244", "doktora",
  "kobi", "1507", "1707", "1001-udap", "era4health", "erdera", "eup-ohamr", "futurefoods",
];

const MONTHS: Record<string, string> = {
  ocak: "01", şubat: "02", subat: "02", mart: "03", nisan: "04",
  mayıs: "05", mayis: "05", haziran: "06", temmuz: "07",
  ağustos: "08", agustos: "08", eylül: "09", eylul: "09",
  ekim: "10", kasım: "11", kasim: "11", aralık: "12", aralik: "12",
};
const MP = Object.keys(MONTHS).join("|");

const cleanText = (s: string) => s.replace(/\s+/g, " ").trim();
const trLower = (s: string) => s.toLocaleLowerCase("tr-TR");
const sleep = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));
const slugFromPath = (p: string) => p.split("?")[0].split("/").filter(Boolean).pop() || p;

function getIstanbulToday(): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Europe/Istanbul", year: "numeric", month: "2-digit", day: "2-digit",
  }).format(new Date());
}

function toValidYmd(year: string, month: string, day: string): string | null {
  const y = Number(year), m = Number(month), d = Number(day);
  const dt = new Date(Date.UTC(y, m - 1, d));
  if (dt.getUTCFullYear() !== y || dt.getUTCMonth() !== m - 1 || dt.getUTCDate() !== d) return null;
  return `${String(y).padStart(4, "0")}-${String(m).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
}

function parseApplicationDates(text: string): { start: string | null; end: string | null } {
  const low = trLower(text);
  const full = new RegExp(`(\\d{1,2})\\s+(${MP})\\s+(\\d{4})\\s*(?:[-–—]|ile)\\s*(\\d{1,2})\\s+(${MP})\\s+(\\d{4})`).exec(low);
  if (full) return { start: toValidYmd(full[3], MONTHS[full[2]], full[1]), end: toValidYmd(full[6], MONTHS[full[5]], full[4]) };

  const sameYear = new RegExp(`(\\d{1,2})\\s+(${MP})\\s*(?:[-–—]|ile)\\s*(\\d{1,2})\\s+(${MP})\\s+(\\d{4})`).exec(low);
  if (sameYear) return { start: toValidYmd(sameYear[5], MONTHS[sameYear[2]], sameYear[1]), end: toValidYmd(sameYear[5], MONTHS[sameYear[4]], sameYear[3]) };

  const sameMonth = new RegExp(`(\\d{1,2})\\s*(?:[-–—]|ile)\\s*(\\d{1,2})\\s+(${MP})\\s+(\\d{4})`).exec(low);
  if (sameMonth) {
    const mm = MONTHS[sameMonth[3]];
    return { start: toValidYmd(sameMonth[4], mm, sameMonth[1]), end: toValidYmd(sameMonth[4], mm, sameMonth[2]) };
  }

  const numRange = /(\d{1,2})[./](\d{1,2})[./](\d{4})\s*[-–—]\s*(\d{1,2})[./](\d{1,2})[./](\d{4})/.exec(low);
  if (numRange) return { start: toValidYmd(numRange[3], numRange[2], numRange[1]), end: toValidYmd(numRange[6], numRange[5], numRange[4]) };

  const singleTr = new RegExp(`son\\s+başvuru[^\\d]{0,30}(\\d{1,2})\\s+(${MP})\\s+(\\d{4})`).exec(low);
  if (singleTr) return { start: null, end: toValidYmd(singleTr[3], MONTHS[singleTr[2]], singleTr[1]) };

  const singleNum = /son\s+başvuru[^\d]{0,30}(\d{1,2})[./](\d{1,2})[./](\d{4})/.exec(low);
  if (singleNum) return { start: null, end: toValidYmd(singleNum[3], singleNum[2], singleNum[1]) };

  return { start: null, end: null };
}

async function fetchHtml(url: string, retries = 3): Promise<string> {
  let lastErr: unknown;
  for (let i = 1; i <= retries; i++) {
    try {
      const res = await fetch(url, {
        cache: "no-store",
        headers: { "User-Agent": "StudentOpportunityApp/1.0" },
        signal: AbortSignal.timeout(15000),
      });
      if (!res.ok) throw new Error(`HTTP ${res.status} (${url})`);
      return await res.text();
    } catch (err) {
      lastErr = err;
      if (i < retries) await sleep(600 * i);
    }
  }
  throw lastErr;
}

function parseProgramPage(html: string, sourceUrl: string, fallbackTitle: string): TubitakItem {
  const $ = cheerio.load(html);
  $("script, style, nav, header, footer").remove();
  const main = $("main, .region-content").first();
  const scope = main.length ? main : $("body");

  const title = cleanText(scope.find("h1").first().text()) || fallbackTitle;
  const paragraphs: string[] = [];
  scope.find("p, li").each((_, el) => {
    const t = cleanText($(el).text());
    if (t.length >= 20) paragraphs.push(t);
  });

  const focus = paragraphs.filter((p) => /başvuru|basvuru|çağrı|cagri/.test(trLower(p)));
  const dates = parseApplicationDates((focus.length ? focus : paragraphs).join(" "));

  let applicationUrl: string | null = null;
  scope.find("a[href]").each((_, el) => {
    if (applicationUrl) return;
    const href = ($(el).attr("href") || "").trim();
    if (!/tybs\.tubitak\.gov\.tr|e-?bideb\.tubitak\.gov\.tr/i.test(href)) return;
    try { applicationUrl = new URL(href, TUBITAK_BASE_URL).toString(); } catch { /* atla */ }
  });

  return {
    slug: slugFromPath(new URL(sourceUrl).pathname),
    section: "program",
    title,
    sourceUrl,
    applicationUrl,
    publishedDate: null,
    applicationStart: dates.start,
    applicationEnd: dates.end,
    summary: (focus.length ? focus : paragraphs).slice(0, 2).join(" ").slice(0, 400) || null,
  };
}

export async function scrapeTubitak(options: TubitakScrapeOptions = {}): Promise<TubitakScrapeResult> {
  const onlyUpcoming = options.onlyUpcoming ?? true;
  const referenceDate = options.referenceDate ?? getIstanbulToday();
  const items: TubitakItem[] = [];
  const seen = new Set<string>();

  const $prog = cheerio.load(await fetchHtml(TUBITAK_PROGRAMS_URL));
  const progScope = $prog("main, .region-content").first();
  const root = progScope.length ? progScope : $prog("body");
  const links: { url: string; label: string }[] = [];

  root.find('a[href^="/tr/burslar/lisans-onlisans/"]').each((_, el) => {
    const href = $prog(el).attr("href")?.trim();
    const label = cleanText($prog(el).text());
    if (!href || !label || href.split("?")[0].split("/").filter(Boolean).length < 5) return;
    const abs = new URL(href, TUBITAK_BASE_URL).toString();
    if (!seen.has(abs)) { seen.add(abs); links.push({ url: abs, label }); }
  });

  for (let i = 0; i < links.length; i++) {
    try {
      items.push(parseProgramPage(await fetchHtml(links[i].url, 2), links[i].url, links[i].label));
    } catch { /* diğer programlara devam et */ }
    if (i + 1 < links.length) await sleep(250);
  }

  const $ann = cheerio.load(await fetchHtml(TUBITAK_ANNOUNCEMENTS_URL));
  const rows = $ann(".view-content .views-row");
  rows.each((_, el) => {
    const row = $ann(el);
    const titleEl = row.find(".views-field-title a").first();
    const href = titleEl.attr("href")?.trim();
    const title = cleanText(titleEl.text());
    if (!href || !title) return;

    const summary = cleanText(row.find(".views-field-field-ozet .field-content").text()) || null;
    const rawTime = row.find("time.datetime").attr("datetime") ?? null;
    const publishedDate = rawTime && /^\d{4}-\d{2}-\d{2}/.test(rawTime) ? rawTime.slice(0, 10) : null;

    const low = trLower(`${title} ${summary ?? ""}`);
    if (EXCLUDE_KW.some((kw) => low.includes(kw)) || !INCLUDE_KW.some((kw) => low.includes(kw))) return;

    const abs = new URL(href, TUBITAK_BASE_URL).toString();
    if (seen.has(abs)) return;
    seen.add(abs);

    items.push({
      slug: `duyuru-${slugFromPath(href)}`, section: "duyuru", title, sourceUrl: abs,
      applicationUrl: null, publishedDate, applicationStart: null, applicationEnd: null, summary,
    });
  });

  const matched = items.length;
  const filtered = onlyUpcoming ? items.filter((it) => !it.applicationEnd || it.applicationEnd >= referenceDate) : items;

  return {
    source: TUBITAK_PROGRAMS_URL, checked_at: new Date().toISOString(),
    program_count: links.length, announcement_rows: rows.length,
    matched_count: matched, skipped_past_count: matched - filtered.length, items: filtered,
  };
}
