import fs from "fs";
import path from "path";
import { parse } from "csv-parse/sync";
import { z } from "zod";
import {
  clearDynamicPriceRows,
  getRawPriceCsv,
  loadPriceRows,
  parseAndValidatePriceCsv,
  setDynamicPriceRows,
} from "./priceEngine";
import defaultFaqData from "@/data/faq.json";
import defaultListingGuideData from "@/data/listing_guide.json";

export const FaqItemSchema = z.object({
  id: z.string().min(1),
  question_en: z.string().min(1),
  question_hi: z.string().min(1),
  answer_en: z.string().min(1),
  answer_hi: z.string().min(1),
  keywords: z.array(z.string().min(1)).default([]),
});
export type FaqItem = z.infer<typeof FaqItemSchema>;

export const ListingGuideStepItemSchema = z.object({
  step: z.number().int().positive(),
  title_en: z.string().min(1),
  title_hi: z.string().min(1),
  detail_en: z.string().min(1),
  detail_hi: z.string().min(1),
});
export type ListingGuideStepItem = z.infer<typeof ListingGuideStepItemSchema>;

export interface ListingGuideData {
  title_en: string;
  title_hi: string;
  disclaimer_en: string;
  disclaimer_hi: string;
  steps: ListingGuideStepItem[];
}

export interface TabSyncStatus {
  source: "google_sheet" | "local_fallback";
  urlConfigured: boolean;
  rowCount: number;
  lastSyncedAt: string | null;
  lastError: string | null;
}

export interface AllSheetStatus {
  cacheTtlSeconds: number;
  prices: TabSyncStatus;
  faqs: TabSyncStatus;
  listingGuide: TabSyncStatus;
}

const DEFAULT_TTL_MS = 60 * 1000; // 60 seconds
const FETCH_TIMEOUT_MS = 7000;

let lastSyncEpoch = 0;
let activeFaqs: FaqItem[] = defaultFaqData;
let activeListingGuide: ListingGuideData = defaultListingGuideData;

const statusState: AllSheetStatus = {
  cacheTtlSeconds: DEFAULT_TTL_MS / 1000,
  prices: {
    source: "local_fallback",
    urlConfigured: false,
    rowCount: 0,
    lastSyncedAt: null,
    lastError: null,
  },
  faqs: {
    source: "local_fallback",
    urlConfigured: false,
    rowCount: defaultFaqData.length,
    lastSyncedAt: null,
    lastError: null,
  },
  listingGuide: {
    source: "local_fallback",
    urlConfigured: false,
    rowCount: defaultListingGuideData.steps.length,
    lastSyncedAt: null,
    lastError: null,
  },
};

function isAllowedGoogleSheetUrl(rawUrl: string): boolean {
  try {
    const parsed = new URL(rawUrl);
    return (
      parsed.protocol === "https:" &&
      (parsed.hostname === "docs.google.com" ||
        parsed.hostname === "spreadsheets.google.com")
    );
  } catch {
    return false;
  }
}

/**
 * Automatically converts standard Google Sheets share/edit/pubhtml links into
 * their CSV export endpoint so users don't have to rewrite query parameters manually.
 */
export function normalizeGoogleSheetCsvUrl(rawUrl: string): string {
  const trimmed = rawUrl.trim();
  if (!isAllowedGoogleSheetUrl(trimmed)) return trimmed;

  const url = new URL(trimmed);
  // Extract optional gid from either query string or hash (#gid=123)
  let gid = url.searchParams.get("gid");
  if (!gid && url.hash) {
    const hashMatch = /gid=(\d+)/.exec(url.hash);
    if (hashMatch) gid = hashMatch[1];
  }

  // Case 1: Published link (/d/e/.../pubhtml or /d/e/.../pub)
  const pubMatch = url.pathname.match(/^(\/spreadsheets\/d\/e\/[^/]+)\/(pubhtml|pub)\/?$/);
  if (pubMatch) {
    const out = new URL(`https://docs.google.com${pubMatch[1]}/pub`);
    if (gid) out.searchParams.set("gid", gid);
    out.searchParams.set("single", "true");
    out.searchParams.set("output", "csv");
    return out.toString();
  }

  // Case 2: Standard Share/Edit/View link (/d/<ID>/edit or /d/<ID>/view)
  const editMatch = url.pathname.match(/^(\/spreadsheets\/d\/[^/]+)\/(edit|view|preview)?\/?$/);
  if (editMatch && !editMatch[1].endsWith("/e")) {
    const out = new URL(`https://docs.google.com${editMatch[1]}/export`);
    out.searchParams.set("format", "csv");
    if (gid) out.searchParams.set("gid", gid);
    return out.toString();
  }

  return trimmed;
}

async function fetchSheetCsv(url: string): Promise<string> {
  if (!isAllowedGoogleSheetUrl(url)) {
    throw new Error(
      "Sheet URL must use https://docs.google.com/... (published CSV or export URL).",
    );
  }
  const csvUrl = normalizeGoogleSheetCsvUrl(url);
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS);
  try {
    const res = await fetch(csvUrl, {
      signal: controller.signal,
      cache: "no-store",
      redirect: "follow",
      headers: { Accept: "text/csv,text/plain;q=0.9,*/*;q=0.1" },
    });
    if (!res.ok) {
      throw new Error(`Google Sheet HTTP ${res.status}`);
    }
    const text = await res.text();
    if (!text.trim()) {
      throw new Error("Google Sheet returned an empty CSV.");
    }
    // Google returns HTML sign-in page if the Sheet isn't shared/published publicly
    if (text.trimStart().startsWith("<!DOCTYPE") || text.trimStart().startsWith("<html")) {
      throw new Error(
        "Google Sheet returned HTML instead of CSV. Make sure you used File -> Share -> Publish to web -> CSV.",
      );
    }
    return text;
  } finally {
    clearTimeout(timer);
  }
}

export function parseFaqCsv(csvContent: string): FaqItem[] {
  const records = parse(csvContent, {
    columns: true,
    skip_empty_lines: true,
    trim: true,
  }) as Array<Record<string, string>>;

  const items: FaqItem[] = [];
  for (const raw of records) {
    const keywords = (raw.keywords ?? "")
      .split("|")
      .map((s) => s.trim())
      .filter(Boolean);
    const parsed = FaqItemSchema.safeParse({
      id: raw.id,
      question_en: raw.question_en,
      question_hi: raw.question_hi,
      answer_en: raw.answer_en,
      answer_hi: raw.answer_hi,
      keywords,
    });
    if (parsed.success) items.push(parsed.data);
  }
  if (items.length === 0) {
    throw new Error("FAQ sheet contained no valid rows.");
  }
  return items;
}

export function parseListingGuideCsv(csvContent: string): ListingGuideData {
  const records = parse(csvContent, {
    columns: true,
    skip_empty_lines: true,
    trim: true,
  }) as Array<Record<string, string>>;

  const steps: ListingGuideStepItem[] = [];
  for (const raw of records) {
    const parsed = ListingGuideStepItemSchema.safeParse({
      step: Number(raw.step),
      title_en: raw.title_en,
      title_hi: raw.title_hi,
      detail_en: raw.detail_en,
      detail_hi: raw.detail_hi,
    });
    if (parsed.success) steps.push(parsed.data);
  }
  if (steps.length === 0) {
    throw new Error("ListingGuide sheet contained no valid rows.");
  }
  steps.sort((a, b) => a.step - b.step);

  return {
    title_en: defaultListingGuideData.title_en,
    title_hi: defaultListingGuideData.title_hi,
    disclaimer_en: defaultListingGuideData.disclaimer_en,
    disclaimer_hi: defaultListingGuideData.disclaimer_hi,
    steps,
  };
}

function getCacheTtlMs(): number {
  const envSec = Number(process.env.SHEETS_CACHE_TTL_SECONDS ?? "");
  if (Number.isFinite(envSec) && envSec >= 10 && envSec <= 3600) {
    return envSec * 1000;
  }
  return DEFAULT_TTL_MS;
}

/**
 * Ensures Prices, FAQs, and Listing Guide are synced from Google Sheets if
 * their CSV URLs are configured. Falls back cleanly to local data/ files on
 * missing URL, network error, or validation failure (never invents data).
 */
export async function ensureSheetDataFresh(force = false): Promise<AllSheetStatus> {
  const ttlMs = getCacheTtlMs();
  statusState.cacheTtlSeconds = Math.round(ttlMs / 1000);

  const pricesUrl = process.env.PRICES_SHEET_CSV_URL?.trim() || "";
  const faqsUrl = process.env.FAQS_SHEET_CSV_URL?.trim() || "";
  const guideUrl = process.env.LISTING_GUIDE_SHEET_CSV_URL?.trim() || "";

  statusState.prices.urlConfigured = Boolean(pricesUrl);
  statusState.faqs.urlConfigured = Boolean(faqsUrl);
  statusState.listingGuide.urlConfigured = Boolean(guideUrl);

  const now = Date.now();
  if (!force && now - lastSyncEpoch < ttlMs && lastSyncEpoch > 0) {
    return statusState;
  }

  // Sync all configured tabs in parallel
  const tasks: Promise<void>[] = [];

  if (pricesUrl) {
    tasks.push(
      fetchSheetCsv(pricesUrl)
        .then((csvText) => {
          const { rows, report } = parseAndValidatePriceCsv(csvText);
          if (!report.valid) {
            throw new Error(
              `Invalid Prices sheet: ${report.errors.slice(0, 2).join("; ")}`,
            );
          }
          setDynamicPriceRows(rows, csvText);
          statusState.prices = {
            source: "google_sheet",
            urlConfigured: true,
            rowCount: rows.length,
            lastSyncedAt: new Date().toISOString(),
            lastError: null,
          };
        })
        .catch((err) => {
          // Retain last known valid rows (or local CSV) — never wipe valid pricing on a transient error
          statusState.prices.lastError =
            err instanceof Error ? err.message : "Prices sheet sync failed.";
        }),
    );
  } else {
    clearDynamicPriceRows();
    try {
      const localCsv = fs.readFileSync(
        path.join(process.cwd(), "data/scrap_prices.csv"),
        "utf-8",
      );
      const { report } = parseAndValidatePriceCsv(localCsv);
      statusState.prices = {
        source: "local_fallback",
        urlConfigured: false,
        rowCount: report.totalRows,
        lastSyncedAt: null,
        lastError: null,
      };
    } catch {
      // ignore
    }
  }

  if (faqsUrl) {
    tasks.push(
      fetchSheetCsv(faqsUrl)
        .then((csvText) => {
          const items = parseFaqCsv(csvText);
          activeFaqs = items;
          statusState.faqs = {
            source: "google_sheet",
            urlConfigured: true,
            rowCount: items.length,
            lastSyncedAt: new Date().toISOString(),
            lastError: null,
          };
        })
        .catch((err) => {
          statusState.faqs.lastError =
            err instanceof Error ? err.message : "FAQs sheet sync failed.";
        }),
    );
  } else {
    activeFaqs = defaultFaqData;
    statusState.faqs = {
      source: "local_fallback",
      urlConfigured: false,
      rowCount: defaultFaqData.length,
      lastSyncedAt: null,
      lastError: null,
    };
  }

  if (guideUrl) {
    tasks.push(
      fetchSheetCsv(guideUrl)
        .then((csvText) => {
          const guide = parseListingGuideCsv(csvText);
          activeListingGuide = guide;
          statusState.listingGuide = {
            source: "google_sheet",
            urlConfigured: true,
            rowCount: guide.steps.length,
            lastSyncedAt: new Date().toISOString(),
            lastError: null,
          };
        })
        .catch((err) => {
          statusState.listingGuide.lastError =
            err instanceof Error
              ? err.message
              : "ListingGuide sheet sync failed.";
        }),
    );
  } else {
    activeListingGuide = defaultListingGuideData;
    statusState.listingGuide = {
      source: "local_fallback",
      urlConfigured: false,
      rowCount: defaultListingGuideData.steps.length,
      lastSyncedAt: null,
      lastError: null,
    };
  }

  await Promise.all(tasks);
  lastSyncEpoch = Date.now();
  return statusState;
}

export function getActiveFaqs(): FaqItem[] {
  return activeFaqs;
}

export function getActiveListingGuide(): ListingGuideData {
  return activeListingGuide;
}

export function getSheetStatus(): AllSheetStatus {
  return statusState;
}

function escapeCsvCell(value: string | number): string {
  const s = String(value);
  if (/[",\n\r]/.test(s)) {
    return `"${s.replace(/"/g, '""')}"`;
  }
  return s;
}

export function exportTabAsCsv(
  tab: "prices" | "prices_simple" | "faqs" | "listing_guide",
): string {
  if (tab === "prices") {
    return getRawPriceCsv();
  }
  if (tab === "prices_simple") {
    const header = "name,trade_name,grade_or_condition,unit,price_band_inr";
    const rows = loadPriceRows().map((r) =>
      [
        r.material_name,
        r.trade_name,
        r.grade,
        r.unit,
        r.min_price_inr === r.max_price_inr
          ? String(r.min_price_inr)
          : `${r.min_price_inr}-${r.max_price_inr}`,
      ]
        .map(escapeCsvCell)
        .join(","),
    );
    return [header, ...rows].join("\n");
  }
  if (tab === "faqs") {
    const header = "id,question_en,question_hi,answer_en,answer_hi,keywords";
    const rows = activeFaqs.map((f) =>
      [
        f.id,
        f.question_en,
        f.question_hi,
        f.answer_en,
        f.answer_hi,
        f.keywords.join("|"),
      ]
        .map(escapeCsvCell)
        .join(","),
    );
    return [header, ...rows].join("\n");
  }
  const header = "step,title_en,title_hi,detail_en,detail_hi";
  const rows = activeListingGuide.steps.map((s) =>
    [s.step, s.title_en, s.title_hi, s.detail_en, s.detail_hi]
      .map(escapeCsvCell)
      .join(","),
  );
  return [header, ...rows].join("\n");
}

