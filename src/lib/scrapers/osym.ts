import * as cheerio from "cheerio";

export const OSYM_URL = "https://www.osym.gov.tr/Sayfa/SinavTakvimi";

export const DEFAULT_TARGET_GROUPS = [
  "KPSS",
  "ALES",
  "YÖKDİL",
  "YDS",
  "e-YDS",
] as const;

export interface OsymExamItem {
  groupCode: string;
  groupName: string | null;
  title: string;
  sourceUrl: string;
  preApplicationStart: string | null;
  preApplicationEnd: string | null;
  applicationStart: string | null;
  applicationEnd: string | null;
  lateApplicationStart: string | null;
  lateApplicationEnd: string | null;
  examDate: string | null;
  examEndDate: string | null;
  preResultDate: string | null;
  resultDate: string | null;
  preferenceStart: string | null;
  preferenceEnd: string | null;
  note: string | null;
  rawApplicationText: string | null;
  rawExamDateText: string | null;
}

export interface OsymParseOptions {
  /** Boş dizi verilirse tüm sınav grupları döner. */
  targetGroups?: readonly string[];
  /** true ise yalnızca bugünden itibaren devam eden/gelecek kayıtlar döner. */
  onlyUpcoming?: boolean;
  /** Test için YYYY-MM-DD biçiminde referans tarih. */
  referenceDate?: string;
}

export interface OsymScrapeResult {
  source: string;
  checked_at: string;
  total_table_rows: number;
  matched_count: number;
  upcoming_count: number;
  items: OsymExamItem[];
}

interface ParsedDateCell {
  raw: string | null;
  start: string | null;
  end: string | null;
}

function cleanText(value: string): string {
  return value.replace(/\s+/g, " ").trim();
}

function normalizeHeader(value: string): string {
  return cleanText(value.replace(/\*+/g, "")).toLocaleLowerCase("tr-TR");
}

function parseDateCell(rawHtml: string | null | undefined): ParsedDateCell {
  if (!rawHtml) {
    return { raw: null, start: null, end: null };
  }

  const text = rawHtml
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/gi, " ")
    .split("\n")
    .map((line) => cleanText(line))
    .filter(Boolean)
    .join(" | ");

  if (!text || text === "-") {
    return { raw: null, start: null, end: null };
  }

  const matches = [
    ...text.matchAll(/(\d{2})\.(\d{2})\.(\d{4})(?:\s+(\d{2}):(\d{2}))?/g),
  ];

  const isoDates = matches.map((m) => {
    const [, dd, mm, yyyy, hh, min] = m;
    return hh && min
      ? `${yyyy}-${mm}-${dd}T${hh}:${min}:00+03:00`
      : `${yyyy}-${mm}-${dd}`;
  });

  return {
    raw: text,
    start: isoDates[0] ?? null,
    end: isoDates[1] ?? isoDates[0] ?? null,
  };
}

function getTodayInIstanbul(): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Europe/Istanbul",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());
}

function isItemUpcoming(item: OsymExamItem, todayIso: string): boolean {
  const candidates = [
    item.examEndDate,
    item.examDate,
    item.lateApplicationEnd,
    item.applicationEnd,
    item.preferenceEnd,
  ];
  return candidates.some((d) => d !== null && d.slice(0, 10) >= todayIso);
}

function toAbsoluteUrl(href: string | undefined): string {
  if (!href) return OSYM_URL;
  try {
    return new URL(href, OSYM_URL).toString();
  } catch {
    return OSYM_URL;
  }
}

export function parseOsymHtml(
  html: string,
  options: OsymParseOptions = {}
): OsymScrapeResult {
  const $ = cheerio.load(html);

  let targetTable = $("table").first();
  let headers: string[] = [];
  let bestColCount = -1;

  $("table").each((_, table) => {
    const currentHeaders = $(table)
      .find("th")
      .map((__, th) => normalizeHeader($(th).text()))
      .get();

    const hasApp = currentHeaders.some((h) => h.includes("başvuru"));
    const hasExam = currentHeaders.some((h) => h.includes("sınav tarihi"));

    if (hasApp && hasExam && currentHeaders.length > bestColCount) {
      bestColCount = currentHeaders.length;
      headers = currentHeaders;
      targetTable = $(table);
    }
  });

  if (bestColCount === -1) {
    throw new Error("ÖSYM sınav takvimi tablosu bulunamadı.");
  }

  const findCol = (predicate: (h: string) => boolean): number =>
    headers.findIndex(predicate);

  const cols = {
    name: findCol((h) => h.includes("sınav adı")),
    preApp: findCol((h) => h.includes("ön başvuru") && !h.includes("sonuç")),
    app: findCol(
      (h) =>
        h.includes("başvuru") &&
        !h.includes("ön") &&
        !h.includes("geç") &&
        !h.includes("sonuç")
    ),
    lateApp: findCol((h) => h.includes("geç başvuru")),
    exam: findCol((h) => h.includes("sınav tarihi")),
    preResult: findCol((h) => h.includes("ön") && h.includes("sonuç")),
    result: findCol((h) => h.includes("sonuç tarihi") && !h.includes("ön")),
    preference: findCol((h) => h.includes("tercih")),
  };

  const targetList = options.targetGroups ?? DEFAULT_TARGET_GROUPS;
  const allowedGroups =
    targetList.length > 0
      ? new Set(targetList.map((g) => g.trim().toLocaleUpperCase("tr-TR")))
      : null;

  const todayIso = options.referenceDate ?? getTodayInIstanbul();
  const seen = new Set<string>();
  const matchedItems: OsymExamItem[] = [];
  const dataRows = targetTable.find("tr").filter((_, tr) => $(tr).find("td").length > 0);

  dataRows.each((_, tr) => {
    const row = $(tr);
    const cells = row.find("td");
    const cellHtml = (idx: number): string | null =>
      idx >= 0 ? cells.eq(idx).html() : null;

    const nameCell = cols.name >= 0 ? cells.eq(cols.name) : cells.eq(0);
    const linkEl = nameCell.find("a").first();
    const groupCode = cleanText(linkEl.text());

    if (!groupCode) return;

    const normalizedCode = groupCode.toLocaleUpperCase("tr-TR");
    if (allowedGroups && !allowedGroups.has(normalizedCode)) return;

    const groupName = cleanText(nameCell.find(".st-takvim-list-uzun").first().text()) || null;
    let title = cleanText(nameCell.find('[class*="sinav-adi"]').first().text());

    if (!title) {
      const cloned = nameCell.clone();
      cloned.find("a, .st-takvim-list-uzun").remove();
      title = cleanText(cloned.text()) || groupCode;
    }

    const preApp = parseDateCell(cellHtml(cols.preApp));
    const app = parseDateCell(cellHtml(cols.app));
    const lateApp = parseDateCell(cellHtml(cols.lateApp));
    const exam = parseDateCell(cellHtml(cols.exam));
    const preResult = parseDateCell(cellHtml(cols.preResult));
    const result = parseDateCell(cellHtml(cols.result));
    const preference = parseDateCell(cellHtml(cols.preference));

    const rawNote = row.find(".st-aciklama-btn").attr("data-aciklama");
    const note = rawNote ? cleanText(rawNote) : null;

    const dedupKey = `${normalizedCode}|${title}|${exam.start ?? ""}|${app.start ?? ""}`;
    if (seen.has(dedupKey)) return;
    seen.add(dedupKey);

    matchedItems.push({
      groupCode,
      groupName,
      title,
      sourceUrl: toAbsoluteUrl(linkEl.attr("href")),
      preApplicationStart: preApp.start,
      preApplicationEnd: preApp.end,
      applicationStart: app.start,
      applicationEnd: app.end,
      lateApplicationStart: lateApp.start,
      lateApplicationEnd: lateApp.end,
      examDate: exam.start,
      examEndDate: exam.end,
      preResultDate: preResult.start,
      resultDate: result.start,
      preferenceStart: preference.start,
      preferenceEnd: preference.end,
      note,
      rawApplicationText: app.raw,
      rawExamDateText: exam.raw,
    });
  });

  const upcomingItems = matchedItems.filter((item) =>
    isItemUpcoming(item, todayIso)
  );
  const finalItems = options.onlyUpcoming ? upcomingItems : matchedItems;

  return {
    source: OSYM_URL,
    checked_at: new Date().toISOString(),
    total_table_rows: dataRows.length,
    matched_count: matchedItems.length,
    upcoming_count: upcomingItems.length,
    items: finalItems,
  };
}

export async function scrapeOsym(
  options: OsymParseOptions = {},
  maxAttempts = 3
): Promise<OsymScrapeResult> {
  const isRetryableStatus = (status: number) =>
    status === 408 || status === 429 || status >= 500;
  const wait = (ms: number) =>
    new Promise<void>((resolve) => setTimeout(resolve, ms));

  let lastError: unknown;

  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    try {
      const response = await fetch(OSYM_URL, {
        headers: {
          "User-Agent": "StudentOpportunityApp/1.0",
          Accept: "text/html,application/xhtml+xml",
        },
        signal: AbortSignal.timeout(30000),
        cache: "no-store",
      });

      if (!response.ok) {
        const err = new Error(`ÖSYM sayfası okunamadı: ${response.status}`);
        if (!isRetryableStatus(response.status) || attempt === maxAttempts) {
          Object.assign(err, { noRetry: true });
        }
        throw err;
      }

      const html = await response.text();
      return parseOsymHtml(html, options);
    } catch (err) {
      lastError = err;
      const noRetry =
        typeof err === "object" &&
        err !== null &&
        "noRetry" in err &&
        err.noRetry === true;
      if (noRetry || attempt >= maxAttempts) {
        break;
      }
      await wait(attempt * 1500);
    }
  }

  throw lastError instanceof Error
    ? lastError
    : new Error("ÖSYM sayfasına bağlantı kurulamadı.");
}
