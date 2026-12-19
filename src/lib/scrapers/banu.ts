import * as cheerio from "cheerio";

export const BANU_BASE_URL = "https://www.bandirma.edu.tr";
export const BANU_LIST_URL = `${BANU_BASE_URL}/tr/www/Duyuru/Liste?k=-1`;

export interface BanuAnnouncementItem {
  sourceId: string;
  title: string;
  sourceUrl: string;
  publishedDate: string | null;
  applicationStart: string | null;
  applicationEnd: string | null;
  applicationUrl: string | null;
  summary: string | null;
}

export interface BanuScrapeOptions {
  maxAgeDays?: number;
  fetchDetails?: boolean;
  maxDetails?: number;
  referenceDate?: string;
}

export interface BanuScrapeResult {
  source: string;
  checked_at: string;
  total_cards: number;
  matched_count: number;
  items: BanuAnnouncementItem[];
}

const EXCLUDE_KEYWORDS = [
  "öğretim üyesi", "ogretim uyesi", "öğretim görevlisi", "ogretim gorevlisi",
  "araştırma görevlisi", "arastirma gorevlisi", "arş. gör", "doçent",
  "profesör", "ihale", "iptal ilanı", "iptal ilani", "sözleşmeli personel",
  "kiralama", "satış ilanı", "satis ilani",
];

const INCLUDE_KEYWORDS = [
  "staj", "kariyer", "burs", "erasmus", "hackathon", "yarışma", "yarisma",
  "proje pazarı", "proje pazari", "proje yarışma", "ünides", "unides",
  "teknofest", "tübitak", "tubitak", "başvuru", "basvuru", "etkinlik",
  "etkinliği", "fuar", "seminer", "panel", "atölye", "atolye", "söyleşi",
  "soylesi", "eğitim", "egitim", "konferans", "kongre", "öğrenci", "ogrenci",
];

const MONTHS: Record<string, string> = {
  ocak: "01", şubat: "02", subat: "02", mart: "03", nisan: "04",
  mayıs: "05", mayis: "05", haziran: "06", temmuz: "07",
  ağustos: "08", agustos: "08", eylül: "09", eylul: "09",
  ekim: "10", kasım: "11", kasim: "11", aralık: "12", aralik: "12",
};
const MONTH_PATTERN = Object.keys(MONTHS).join("|");

const cleanText = (s: string) => s.replace(/\s+/g, " ").trim();
const trLower = (s: string) => s.toLocaleLowerCase("tr-TR");
const sleep = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));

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

function parseNumericDate(text: string): string | null {
  const m = /(\d{1,2})[./](\d{1,2})[./](\d{4})/.exec(text);
  return m ? toValidYmd(m[3], m[2], m[1]) : null;
}

function parseApplicationDates(text: string): { start: string | null; end: string | null } {
  const low = trLower(text);
  const fullRange = new RegExp(`(\\d{1,2})\\s+(${MONTH_PATTERN})\\s+(\\d{4})\\s*(?:[-–—]|ile)\\s*(\\d{1,2})\\s+(${MONTH_PATTERN})\\s+(\\d{4})`).exec(low);
  if (fullRange) return { start: toValidYmd(fullRange[3], MONTHS[fullRange[2]], fullRange[1]), end: toValidYmd(fullRange[6], MONTHS[fullRange[5]], fullRange[4]) };

  const sameMonth = new RegExp(`(\\d{1,2})\\s*(?:[-–—]|ile)\\s*(\\d{1,2})\\s+(${MONTH_PATTERN})\\s+(\\d{4})`).exec(low);
  if (sameMonth) {
    const mm = MONTHS[sameMonth[3]];
    return { start: toValidYmd(sameMonth[4], mm, sameMonth[1]), end: toValidYmd(sameMonth[4], mm, sameMonth[2]) };
  }

  const numRange = /(\d{1,2})[./](\d{1,2})[./](\d{4})\s*[-–—]\s*(\d{1,2})[./](\d{1,2})[./](\d{4})/.exec(low);
  if (numRange) return { start: toValidYmd(numRange[3], numRange[2], numRange[1]), end: toValidYmd(numRange[6], numRange[5], numRange[4]) };

  const singleTr = new RegExp(`son\\s+başvuru[^\\d]{0,30}(\\d{1,2})\\s+(${MONTH_PATTERN})\\s+(\\d{4})`).exec(low);
  if (singleTr) return { start: null, end: toValidYmd(singleTr[3], MONTHS[singleTr[2]], singleTr[1]) };

  const singleNum = /son\s+başvuru[^\d]{0,30}(\d{1,2})[./](\d{1,2})[./](\d{4})/.exec(low);
  if (singleNum) return { start: null, end: toValidYmd(singleNum[3], singleNum[2], singleNum[1]) };

  return { start: null, end: null };
}

function daysBetween(olderYmd: string, newerYmd: string): number {
  return Math.floor((Date.parse(`${newerYmd}T00:00:00Z`) - Date.parse(`${olderYmd}T00:00:00Z`)) / 86_400_000);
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

function parseDetailPage(html: string, publishedDate: string | null) {
  const $ = cheerio.load(html);
  $("script, style, nav, header, footer, .breadcrumb, .sidebar").remove();
  const scope = $("main, article, .blog-content, .page-content, .content").first();
  const root = scope.length ? scope : $("body");

  const blocks: string[] = [];
  root.find("p, li").each((_, el) => {
    const t = cleanText($(el).text());
    if (t.length >= 15) blocks.push(t);
  });

  const focus = blocks.filter((b) => /başvur|basvur|son tarih|son gün|son gun/.test(trLower(b)));
  const parsed = parseApplicationDates((focus.length ? focus : blocks).join(" "));
  const applicationEnd = parsed.end && parsed.end === publishedDate && !parsed.start ? null : parsed.end;

  let applicationUrl: string | null = null;
  root.find("a[href]").each((_, el) => {
    if (applicationUrl) return;
    const href = ($(el).attr("href") || "").trim();
    const text = trLower(cleanText($(el).text()));
    if (!href || /^(#|javascript:|mailto:|tel:)/i.test(href) || /\/tr\/www\/d\//i.test(href)) return;
    try {
      const abs = new URL(href, BANU_BASE_URL).toString();
      const byUrl = /forms\.gle|docs\.google\.com\/forms|yetenekkapisi|kariyerkapisi|tybs\.tubitak|ebideb\.tubitak|basvuru/i.test(abs);
      const byText = /başvuru formu|başvurmak için|kayıt formu|online başvuru/.test(text);
      if (byUrl || byText) applicationUrl = abs;
    } catch { /* geçersiz URL'yi atla */ }
  });

  return { applicationStart: parsed.start, applicationEnd, applicationUrl, summary: blocks.slice(0, 2).join(" ").slice(0, 350) || null };
}

export async function scrapeBanu(options: BanuScrapeOptions = {}): Promise<BanuScrapeResult> {
  const maxAgeDays = options.maxAgeDays ?? 45;
  const fetchDetails = options.fetchDetails ?? true;
  const maxDetails = options.maxDetails ?? 15;
  const referenceDate = options.referenceDate ?? getIstanbulToday();

  const html = await fetchHtml(BANU_LIST_URL);
  const $ = cheerio.load(html);
  const cards = $("div.media");
  const seen = new Set<string>();
  const matched: BanuAnnouncementItem[] = [];

  cards.each((_, el) => {
    const card = $(el);
    const linkEl = card.find("h5.media-heading a").first();
    const href = linkEl.attr("href")?.trim();
    const title = cleanText(linkEl.text());
    if (!href || !title) return;

    const idMatch = /-(\d+)$/.exec(href);
    const sourceId = idMatch ? idMatch[1] : href;
    if (seen.has(sourceId)) return;
    seen.add(sourceId);

    const publishedDate = parseNumericDate(cleanText(card.find("ul.itemFooter").text()));
    if (publishedDate && daysBetween(publishedDate, referenceDate) > maxAgeDays) return;

    const low = trLower(title);
    if (EXCLUDE_KEYWORDS.some((kw) => low.includes(kw))) return;
    if (!INCLUDE_KEYWORDS.some((kw) => low.includes(kw))) return;

    matched.push({
      sourceId, title, sourceUrl: new URL(href, BANU_BASE_URL).toString(),
      publishedDate, applicationStart: null, applicationEnd: null, applicationUrl: null, summary: null,
    });
  });

  if (fetchDetails) {
    const limit = Math.min(matched.length, maxDetails);
    for (let i = 0; i < limit; i++) {
      try {
        const d = parseDetailPage(await fetchHtml(matched[i].sourceUrl, 2), matched[i].publishedDate);
        Object.assign(matched[i], d);
      } catch { /* liste bilgisini koru */ }
      if (i + 1 < limit) await sleep(200);
    }
  }

  return { source: BANU_LIST_URL, checked_at: new Date().toISOString(), total_cards: cards.length, matched_count: matched.length, items: matched };
}
