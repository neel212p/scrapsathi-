import { describe, expect, it } from "vitest";
import fs from "fs";
import path from "path";
import {
  buildPriceCard,
  convertQuantityForRow,
  findExactPriceRow,
  formatINR,
  loadPriceRows,
  parseAndValidatePriceCsv,
} from "@/lib/priceEngine";
import { mergeConversationState, createInitialState } from "@/lib/conversationState";
import { extractDeterministicFallback } from "@/lib/materialMatcher";
import { sanitizeForSheet } from "@/lib/security";
import {
  parseFaqCsv,
  parseListingGuideCsv,
  exportTabAsCsv,
  normalizeGoogleSheetCsvUrl,
} from "@/lib/sheetData";

describe("Price Sheet CSV validation", () => {
  it("loads and validates data/scrap_prices.csv with >= 15 distinct materials", () => {
    const csv = fs.readFileSync(path.join(process.cwd(), "data/scrap_prices.csv"), "utf-8");
    const { rows, report } = parseAndValidatePriceCsv(csv);
    expect(report.valid).toBe(true);
    expect(report.errors).toHaveLength(0);
    expect(report.distinctMaterials).toBeGreaterThanOrEqual(15);
    expect(rows.length).toBeGreaterThanOrEqual(20);
  });

  it("rejects duplicate row_id and min > max", () => {
    const badCsv = `row_id,material_id,material_name,category,trade_name,aliases,hindi_aliases,grade,condition,unit,min_price_inr,max_price_inr,source_url,source_date,accessed_date,geography,notes
DUP_1,iron_scrap,Iron,metal,Iron,iron,लोहा,Std,mixed_general,kg,30,20,https://example.com,Not stated,2026-12-23,India,test
DUP_1,iron_scrap,Iron,metal,Iron,iron,लोहा,Std,heavy_melting,kg,20,30,https://example.com,Not stated,2026-12-23,India,test`;
    const { report } = parseAndValidatePriceCsv(badCsv);
    expect(report.valid).toBe(false);
    expect(report.errors.some((e) => e.includes("Duplicate row_id"))).toBe(true);
    expect(report.errors.some((e) => e.includes("min_price_inr must be <= max_price_inr"))).toBe(true);
  });
});

describe("Deterministic price calculations & unit conversion", () => {
  it("converts tonnes to kg for kg-priced rows", () => {
    const conv = convertQuantityForRow(2, "tonne", "kg", "en");
    expect(conv.ok).toBe(true);
    expect(conv.quantityInRowUnits).toBe(2000);
    expect(conv.convertedNote).toContain("2,000 kg");
  });

  it("rejects piece-to-kg and kg-to-piece conversions", () => {
    const p2k = convertQuantityForRow(10, "piece", "kg", "en");
    expect(p2k.ok).toBe(false);
    expect(p2k.errorCode).toBe("incompatible_unit_piece_to_kg");

    const k2p = convertQuantityForRow(5, "kg", "piece", "en");
    expect(k2p.ok).toBe(false);
    expect(k2p.errorCode).toBe("incompatible_unit_mass_to_piece");
  });

  it("rejects negative, zero, and non-finite quantities", () => {
    expect(convertQuantityForRow(-10, "kg", "kg", "en").ok).toBe(false);
    expect(convertQuantityForRow(0, "kg", "kg", "en").ok).toBe(false);
    expect(convertQuantityForRow(Number.NaN, "kg", "kg", "en").ok).toBe(false);
    expect(convertQuantityForRow(Number.POSITIVE_INFINITY, "kg", "kg", "en").ok).toBe(false);
  });

  it("calculates exact min/max totals and formats INR in Indian numbering", () => {
    const row = findExactPriceRow("iron_scrap", "heavy_melting");
    expect(row).not.toBeNull();
    const { card, conversion } = buildPriceCard(row!, 2, "tonne", "en");
    expect(conversion.ok).toBe(true);
    expect(card.total_min_inr).toBe(2000 * row!.min_price_inr);
    expect(card.total_max_inr).toBe(2000 * row!.max_price_inr);
    expect(formatINR(125000)).toBe("₹1,25,000");
  });

  it("ensures every row in CSV can be looked up by material_id + condition", () => {
    const rows = loadPriceRows();
    for (const r of rows) {
      expect(findExactPriceRow(r.material_id, r.condition)?.row_id).toBe(r.row_id);
    }
  });
});

describe("Conversation state merging", () => {
  it("resets stale condition and quantity when switching materials", () => {
    const prev = {
      ...createInitialState("en"),
      material_id: "occ_cardboard",
      condition: "dry_loose",
      quantity: 100,
      unit: "kg" as const,
    };
    const ext = extractDeterministicFallback("What is the price of newspaper?", "en", true);
    const next = mergeConversationState(prev, ext);
    expect(next.material_id).toBe("newspaper");
    expect(next.condition).toBeNull();
    expect(next.quantity).toBeNull();
  });

  it("preserves confirmed material and quantity when only condition is supplied", () => {
    const prev = {
      ...createInitialState("en"),
      material_id: "occ_cardboard",
      condition: null,
      quantity: 100,
      unit: "kg" as const,
    };
    const ext = extractDeterministicFallback("dry and loose", "en", true);
    const next = mergeConversationState(prev, ext);
    expect(next.material_id).toBe("occ_cardboard");
    expect(next.condition).toBe("dry_loose");
    expect(next.quantity).toBe(100);
    expect(next.unit).toBe("kg");
  });

  it("replaces quantity on explicit correction while keeping material and condition", () => {
    const prev = {
      ...createInitialState("en"),
      material_id: "pet_bottles",
      condition: "clean_sorted",
      quantity: 200,
      unit: "kg" as const,
    };
    const ext = extractDeterministicFallback("Actually make it 350 kg", "en", true);
    const next = mergeConversationState(prev, ext);
    expect(next.material_id).toBe("pet_bottles");
    expect(next.condition).toBe("clean_sorted");
    expect(next.quantity).toBe(350);
  });
});

describe("Lead spreadsheet formula-injection sanitization", () => {
  it("prefixes dangerous spreadsheet formula starters with single quote", () => {
    expect(sanitizeForSheet("=CMD|' /C calc'!A0")).toBe("'=CMD|' /C calc'!A0");
    expect(sanitizeForSheet("+919876543210")).toBe("'+919876543210");
    expect(sanitizeForSheet("-100")).toBe("'-100");
    expect(sanitizeForSheet("@SUM(A1)")).toBe("'@SUM(A1)");
    expect(sanitizeForSheet("Ramesh Patel")).toBe("Ramesh Patel");
  });
});

describe("3-tab Google Sheet CSV parsers & round-trip export", () => {
  it("round-trips FAQs and Listing Guide CSV cleanly", () => {
    const faqsCsv = exportTabAsCsv("faqs");
    const parsedFaqs = parseFaqCsv(faqsCsv);
    expect(parsedFaqs.length).toBeGreaterThanOrEqual(5);
    expect(parsedFaqs.some((f) => f.id === "pickup")).toBe(true);

    const guideCsv = exportTabAsCsv("listing_guide");
    const parsedGuide = parseListingGuideCsv(guideCsv);
    expect(parsedGuide.steps.length).toBe(6);
    expect(parsedGuide.steps[0].step).toBe(1);
  });

  it("normalizes share/edit and pubhtml Google Sheets links to CSV export URLs", () => {
    expect(
      normalizeGoogleSheetCsvUrl(
        "https://docs.google.com/spreadsheets/d/ABC123/edit?usp=sharing#gid=42",
      ),
    ).toBe("https://docs.google.com/spreadsheets/d/ABC123/export?format=csv&gid=42");

    expect(
      normalizeGoogleSheetCsvUrl(
        "https://docs.google.com/spreadsheets/d/e/2PACX-xyz/pubhtml?gid=0&single=true",
      ),
    ).toBe(
      "https://docs.google.com/spreadsheets/d/e/2PACX-xyz/pub?gid=0&single=true&output=csv",
    );
  });

  it("parses the simplified 5-column Google Sheet CSV format cleanly", () => {
    const simpleCsv = exportTabAsCsv("prices_simple");
    const { rows, report } = parseAndValidatePriceCsv(simpleCsv);
    expect(report.valid).toBe(true);
    expect(report.totalRows).toBe(39);
    expect(report.distinctMaterials).toBe(25);
    expect(rows.find((r) => r.row_id === "ROW_OCC_02")?.min_price_inr).toBe(15);
    expect(rows.find((r) => r.row_id === "ROW_OCC_02")?.max_price_inr).toBe(18);
  });
});
