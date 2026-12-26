import fs from "fs";
import path from "path";
import { parse } from "csv-parse/sync";
import {
  PriceCard,
  PriceRow,
  PriceRowSchema,
  ScrapCategory,
  ScrapUnit,
  Language,
} from "./schemas";
import { getConditionLabel, getPriceDisclaimer } from "./responseTemplates";

export const ALIAS_DELIMITER = "|";
export const CSV_RELATIVE_PATH = "data/scrap_prices.csv";

export interface MaterialCatalogEntry {
  material_id: string;
  material_name: string;
  category: ScrapCategory;
  trade_names: string[];
  aliases: string[];
  hindi_aliases: string[];
  conditions: string[];
  units: Array<"kg" | "piece">;
  rows: PriceRow[];
}

export interface ValidationReport {
  valid: boolean;
  totalRows: number;
  distinctMaterials: number;
  categories: Record<ScrapCategory, number>;
  errors: string[];
  warnings: string[];
}

const REQUIRED_COLUMNS = [
  "row_id",
  "material_id",
  "material_name",
  "category",
  "trade_name",
  "aliases",
  "hindi_aliases",
  "grade",
  "condition",
  "unit",
  "min_price_inr",
  "max_price_inr",
  "source_url",
  "source_date",
  "accessed_date",
  "geography",
  "notes",
] as const;

let cachedRows: PriceRow[] | null = null;
let cachedCatalog: MaterialCatalogEntry[] | null = null;
let dynamicRawCsv: string | null = null;
let usingDynamicRows = false;

export function setDynamicPriceRows(rows: PriceRow[], rawCsv: string): void {
  cachedRows = rows;
  cachedCatalog = null;
  dynamicRawCsv = rawCsv;
  usingDynamicRows = true;
}

export function clearDynamicPriceRows(): void {
  cachedRows = null;
  cachedCatalog = null;
  dynamicRawCsv = null;
  usingDynamicRows = false;
}

export function isUsingDynamicPrices(): boolean {
  return usingDynamicRows;
}

function splitAliases(raw: string): string[] {
  return raw
    .split(ALIAS_DELIMITER)
    .map((s) => s.trim())
    .filter(Boolean);
}

function slugifyId(raw: string): string {
  return raw
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "")
    .slice(0, 48);
}

function inferCategoryFromName(name: string): ScrapCategory {
  const lower = name.toLowerCase();
  if (/(cardboard|occ|paper|newspaper|raddi|book|magazine|carton)/.test(lower)) {
    return "paper";
  }
  if (/(plastic|pet|hdpe|ldpe|pp\b|pvc|polythene|film)/.test(lower)) {
    return "plastic";
  }
  if (/(pcb|circuit|mobile|phone|cpu|battery|e-?waste|electronic|laptop|computer)/.test(lower)) {
    return "e_waste";
  }
  return "metal";
}

function parsePriceBand(raw: string): { min: number; max: number } | null {
  const cleaned = raw
    .replace(/[₹,\s]/g, "")
    .replace(/inr|rs\.?|\/kg|\/piece|\/pc|perkg|perpiece/gi, "")
    .replace(/[–—to]+/gi, "-")
    .trim();
  if (!cleaned) return null;
  const parts = cleaned.split("-").filter(Boolean);
  if (parts.length === 1) {
    const val = Number(parts[0]);
    if (!Number.isFinite(val) || val < 0) return null;
    return { min: val, max: val };
  }
  if (parts.length === 2) {
    const min = Number(parts[0]);
    const max = Number(parts[1]);
    if (!Number.isFinite(min) || !Number.isFinite(max) || min < 0 || max < 0) {
      return null;
    }
    return { min, max };
  }
  return null;
}

function buildLocalReferenceRows(): PriceRow[] {
  try {
    const fullPath = path.join(process.cwd(), CSV_RELATIVE_PATH);
    const content = fs.readFileSync(fullPath, "utf-8");
    const recs = parse(content, {
      columns: true,
      skip_empty_lines: true,
      trim: true,
    }) as Array<Record<string, string>>;
    return recs
      .map((r) => ({
        row_id: r.row_id ?? "",
        material_id: r.material_id ?? "",
        material_name: r.material_name ?? "",
        category: (r.category as ScrapCategory) || "metal",
        trade_name: r.trade_name ?? "",
        aliases: splitAliases(r.aliases ?? ""),
        hindi_aliases: splitAliases(r.hindi_aliases ?? ""),
        grade: r.grade ?? "",
        condition: r.condition ?? "",
        unit: (r.unit === "piece" ? "piece" : "kg") as "kg" | "piece",
        min_price_inr: Number(r.min_price_inr),
        max_price_inr: Number(r.max_price_inr),
        source_url: r.source_url ?? "",
        source_date: r.source_date ?? "",
        accessed_date: r.accessed_date ?? "",
        geography: r.geography ?? "",
        notes: r.notes ?? "",
      }))
      .filter((r) => r.row_id && r.material_id);
  } catch {
    return [];
  }
}

export function parseAndValidatePriceCsv(csvContent: string): {
  rows: PriceRow[];
  report: ValidationReport;
} {
  const errors: string[] = [];
  const warnings: string[] = [];

  const records = parse(csvContent, {
    columns: (headers: string[]) =>
      headers.map((h) => h.trim().toLowerCase().replace(/\s+/g, "_")),
    skip_empty_lines: true,
    trim: true,
  }) as Array<Record<string, string>>;

  if (records.length === 0) {
    errors.push("CSV contains no data rows.");
    return {
      rows: [],
      report: {
        valid: false,
        totalRows: 0,
        distinctMaterials: 0,
        categories: { paper: 0, plastic: 0, metal: 0, e_waste: 0 },
        errors,
        warnings,
      },
    };
  }

  const headerKeys = Object.keys(records[0]);
  const isSimplifiedFormat =
    !headerKeys.includes("min_price_inr") &&
    (headerKeys.includes("price_band_inr") ||
      headerKeys.includes("indicative_price_band") ||
      headerKeys.includes("price_band") ||
      headerKeys.includes("indicative_price"));

  const rows: PriceRow[] = [];
  const seenRowIds = new Set<string>();
  const seenMaterialCondition = new Set<string>();

  if (isSimplifiedFormat) {
    const localRefs = buildLocalReferenceRows();
    records.forEach((raw, idx) => {
      const lineNum = idx + 2;
      const name = (raw.name ?? raw.material_name ?? "").trim();
      const tradeName = (raw.trade_name ?? raw.common_trade_names ?? name).trim();
      const gradeOrCondition = (
        raw.grade_or_condition ??
        raw.grade ??
        raw.condition ??
        "Standard"
      ).trim();
      const unitRaw = (raw.unit ?? "kg").toLowerCase().trim();
      const unit: "kg" | "piece" =
        unitRaw.includes("piece") || unitRaw === "pc" || unitRaw === "unit"
          ? "piece"
          : "kg";
      const bandRaw =
        raw.price_band_inr ??
        raw.indicative_price_band ??
        raw.price_band ??
        raw.indicative_price ??
        "";
      const band = parsePriceBand(bandRaw);

      if (!name) {
        errors.push(`Line ${lineNum}: Missing name.`);
        return;
      }
      if (!band) {
        errors.push(`Line ${lineNum} (${name}): Invalid price band "${bandRaw}". Use format like 4-10.`);
        return;
      }
      if (band.min > band.max) {
        errors.push(`Line ${lineNum} (${name}): min_price_inr must be <= max_price_inr`);
        return;
      }

      // Match existing reference row (by trade name, or name + grade) to inherit verified IDs & multilingual aliases seamlessly
      const refMatch =
        localRefs.find(
          (r) => r.trade_name.toLowerCase() === tradeName.toLowerCase(),
        ) ??
        localRefs.find(
          (r) =>
            r.material_name.toLowerCase() === name.toLowerCase() &&
            (r.grade.toLowerCase() === gradeOrCondition.toLowerCase() ||
              r.condition.toLowerCase() === gradeOrCondition.toLowerCase()),
        ) ??
        localRefs.find(
          (r) => r.material_name.toLowerCase() === name.toLowerCase(),
        );

      const materialId = refMatch ? refMatch.material_id : slugifyId(name);
      const conditionSlug =
        refMatch &&
        (refMatch.trade_name.toLowerCase() === tradeName.toLowerCase() ||
          refMatch.grade.toLowerCase() === gradeOrCondition.toLowerCase())
          ? refMatch.condition
          : slugifyId(gradeOrCondition) || "standard";

      let rowId =
        refMatch &&
        refMatch.trade_name.toLowerCase() === tradeName.toLowerCase() &&
        !seenRowIds.has(refMatch.row_id)
          ? refMatch.row_id
          : `GS_${slugifyId(name).toUpperCase().slice(0, 6)}_${String(idx + 1).padStart(2, "0")}`;
      if (seenRowIds.has(rowId)) {
        rowId = `${rowId}_${idx + 1}`;
      }
      seenRowIds.add(rowId);

      const comboKey = `${materialId}::${conditionSlug}`;
      if (seenMaterialCondition.has(comboKey)) {
        // Deduplicate condition slug uniquely if two rows share the same material + label
        const uniqueCond = `${conditionSlug}_${idx + 1}`;
        seenMaterialCondition.add(`${materialId}::${uniqueCond}`);
        rows.push({
          row_id: rowId,
          material_id: materialId,
          material_name: name,
          category: refMatch?.category ?? inferCategoryFromName(name),
          trade_name: tradeName,
          aliases: refMatch?.aliases ?? [name.toLowerCase(), tradeName.toLowerCase()],
          hindi_aliases: refMatch?.hindi_aliases ?? [name],
          grade: gradeOrCondition,
          condition: uniqueCond,
          unit,
          min_price_inr: band.min,
          max_price_inr: band.max,
          source_url: "",
          source_date: "",
          accessed_date: "",
          geography: "",
          notes: "Loaded live from simplified Google Sheet.",
        });
        return;
      }
      seenMaterialCondition.add(comboKey);

      rows.push({
        row_id: rowId,
        material_id: materialId,
        material_name: name,
        category: refMatch?.category ?? inferCategoryFromName(name),
        trade_name: tradeName,
        aliases: refMatch?.aliases ?? [name.toLowerCase(), tradeName.toLowerCase()],
        hindi_aliases: refMatch?.hindi_aliases ?? [name],
        grade: gradeOrCondition,
        condition: conditionSlug,
        unit,
        min_price_inr: band.min,
        max_price_inr: band.max,
        source_url: "",
        source_date: "",
        accessed_date: "",
        geography: "",
        notes: "Loaded live from simplified Google Sheet.",
      });
    });
  } else {
    for (const col of REQUIRED_COLUMNS) {
      if (!headerKeys.includes(col)) {
        errors.push(`Missing required column: ${col}`);
      }
    }

    records.forEach((raw, idx) => {
      const lineNum = idx + 2; // 1-based + header
      const rowId = raw.row_id ?? "";
      if (seenRowIds.has(rowId)) {
        errors.push(`Line ${lineNum}: Duplicate row_id "${rowId}"`);
      }
      seenRowIds.add(rowId);

      const minPrice = Number(raw.min_price_inr);
      const maxPrice = Number(raw.max_price_inr);

      const parsed = PriceRowSchema.safeParse({
        row_id: rowId,
        material_id: raw.material_id,
        material_name: raw.material_name,
        category: raw.category,
        trade_name: raw.trade_name,
        aliases: splitAliases(raw.aliases ?? ""),
        hindi_aliases: splitAliases(raw.hindi_aliases ?? ""),
        grade: raw.grade,
        condition: raw.condition,
        unit: raw.unit,
        min_price_inr: minPrice,
        max_price_inr: maxPrice,
        source_url: raw.source_url,
        source_date: raw.source_date,
        accessed_date: raw.accessed_date,
        geography: raw.geography,
        notes: raw.notes,
      });

      if (!parsed.success) {
        for (const issue of parsed.error.issues) {
          errors.push(
            `Line ${lineNum} (${rowId || "unknown"}): ${issue.path.join(".")} - ${issue.message}`,
          );
        }
        return;
      }

      const comboKey = `${parsed.data.material_id}::${parsed.data.condition}`;
      if (seenMaterialCondition.has(comboKey)) {
        errors.push(
          `Line ${lineNum}: Duplicate (material_id, condition) pair "${comboKey}"`,
        );
      }
      seenMaterialCondition.add(comboKey);

      if (parsed.data.source_date.toLowerCase().includes("not stated")) {
        warnings.push(
          `${parsed.data.row_id}: Source page did not state a publication/rate date.`,
        );
      }

      rows.push(parsed.data);
    });
  }

  const materialIds = new Set(rows.map((r) => r.material_id));
  if (materialIds.size < 15) {
    errors.push(
      `At least 15 distinct materials required, found ${materialIds.size}.`,
    );
  }

  const categories: Record<ScrapCategory, number> = {
    paper: 0,
    plastic: 0,
    metal: 0,
    e_waste: 0,
  };
  const materialCategorySeen = new Set<string>();
  for (const row of rows) {
    if (!materialCategorySeen.has(row.material_id)) {
      materialCategorySeen.add(row.material_id);
      categories[row.category] += 1;
    }
  }

  return {
    rows,
    report: {
      valid: errors.length === 0,
      totalRows: rows.length,
      distinctMaterials: materialIds.size,
      categories,
      errors,
      warnings,
    },
  };
}

export function loadPriceRows(forceReload = false): PriceRow[] {
  if (cachedRows && !forceReload) return cachedRows;
  if (usingDynamicRows && cachedRows) return cachedRows;
  const fullPath = path.join(process.cwd(), CSV_RELATIVE_PATH);
  const content = fs.readFileSync(fullPath, "utf-8");
  const { rows, report } = parseAndValidatePriceCsv(content);
  if (!report.valid) {
    throw new Error(
      `Invalid scrap price CSV:\n${report.errors.join("\n")}`,
    );
  }
  cachedRows = rows;
  cachedCatalog = null;
  return rows;
}

export function getRawPriceCsv(): string {
  if (usingDynamicRows && dynamicRawCsv) return dynamicRawCsv;
  const fullPath = path.join(process.cwd(), CSV_RELATIVE_PATH);
  return fs.readFileSync(fullPath, "utf-8");
}

export function getMaterialCatalog(): MaterialCatalogEntry[] {
  if (cachedCatalog) return cachedCatalog;
  const rows = loadPriceRows();
  const map = new Map<string, MaterialCatalogEntry>();

  for (const row of rows) {
    const existing = map.get(row.material_id);
    if (!existing) {
      map.set(row.material_id, {
        material_id: row.material_id,
        material_name: row.material_name,
        category: row.category,
        trade_names: [row.trade_name],
        aliases: [...row.aliases],
        hindi_aliases: [...row.hindi_aliases],
        conditions: [row.condition],
        units: [row.unit],
        rows: [row],
      });
    } else {
      if (!existing.trade_names.includes(row.trade_name)) {
        existing.trade_names.push(row.trade_name);
      }
      for (const a of row.aliases) {
        if (!existing.aliases.includes(a)) existing.aliases.push(a);
      }
      for (const ha of row.hindi_aliases) {
        if (!existing.hindi_aliases.includes(ha)) existing.hindi_aliases.push(ha);
      }
      if (!existing.conditions.includes(row.condition)) {
        existing.conditions.push(row.condition);
      }
      if (!existing.units.includes(row.unit)) {
        existing.units.push(row.unit);
      }
      existing.rows.push(row);
    }
  }

  cachedCatalog = Array.from(map.values());
  return cachedCatalog;
}

export function getAllowedMaterialIds(): string[] {
  return getMaterialCatalog().map((m) => m.material_id);
}

export function getAllowedConditions(): string[] {
  const set = new Set<string>();
  for (const row of loadPriceRows()) {
    set.add(row.condition);
  }
  return Array.from(set);
}

export function getMaterialById(
  materialId: string,
): MaterialCatalogEntry | null {
  return (
    getMaterialCatalog().find((m) => m.material_id === materialId) ?? null
  );
}

export function getRowsForMaterial(materialId: string): PriceRow[] {
  return loadPriceRows().filter((r) => r.material_id === materialId);
}

export function findExactPriceRow(
  materialId: string,
  condition: string,
): PriceRow | null {
  return (
    loadPriceRows().find(
      (r) => r.material_id === materialId && r.condition === condition,
    ) ?? null
  );
}

export function formatINR(amount: number): string {
  const hasFraction = Math.abs(amount - Math.round(amount)) > 0.005;
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    minimumFractionDigits: hasFraction ? 2 : 0,
    maximumFractionDigits: hasFraction ? 2 : 0,
  }).format(amount);
}

export interface QuantityConversionResult {
  ok: boolean;
  quantityInRowUnits: number | null;
  convertedNote: string | null;
  errorCode:
    | "none"
    | "invalid_quantity"
    | "missing_unit"
    | "incompatible_unit_piece_to_kg"
    | "incompatible_unit_mass_to_piece";
}

export function convertQuantityForRow(
  quantity: number | null,
  unit: ScrapUnit | null,
  rowUnit: "kg" | "piece",
  language: Language,
): QuantityConversionResult {
  if (quantity === null) {
    return {
      ok: true,
      quantityInRowUnits: null,
      convertedNote: null,
      errorCode: "none",
    };
  }

  if (!Number.isFinite(quantity) || quantity <= 0) {
    return {
      ok: false,
      quantityInRowUnits: null,
      convertedNote: null,
      errorCode: "invalid_quantity",
    };
  }

  if (rowUnit === "kg") {
    if (!unit || unit === "kg") {
      return {
        ok: true,
        quantityInRowUnits: quantity,
        convertedNote: null,
        errorCode: "none",
      };
    }
    if (unit === "tonne") {
      const converted = quantity * 1000;
      return {
        ok: true,
        quantityInRowUnits: converted,
        convertedNote:
          language === "hi"
            ? `${quantity} टन = ${new Intl.NumberFormat("en-IN").format(converted)} किग्रा`
            : `${quantity} tonne${quantity === 1 ? "" : "s"} = ${new Intl.NumberFormat("en-IN").format(converted)} kg`,
        errorCode: "none",
      };
    }
    // piece cannot be converted to kg without verified weight
    return {
      ok: false,
      quantityInRowUnits: null,
      convertedNote: null,
      errorCode: "incompatible_unit_piece_to_kg",
    };
  }

  // rowUnit === "piece"
  if (unit === "piece" || !unit) {
    return {
      ok: true,
      quantityInRowUnits: quantity,
      convertedNote: null,
      errorCode: "none",
    };
  }

  return {
    ok: false,
    quantityInRowUnits: null,
    convertedNote: null,
    errorCode: "incompatible_unit_mass_to_piece",
  };
}

export function buildPriceCard(
  row: PriceRow,
  quantity: number | null,
  unit: ScrapUnit | null,
  language: Language,
): { card: PriceCard; conversion: QuantityConversionResult } {
  const conversion = convertQuantityForRow(quantity, unit, row.unit, language);
  const qty =
    conversion.ok && conversion.quantityInRowUnits !== null
      ? conversion.quantityInRowUnits
      : null;

  const totalMin = qty !== null ? qty * row.min_price_inr : null;
  const totalMax = qty !== null ? qty * row.max_price_inr : null;

  return {
    conversion,
    card: {
      row_id: row.row_id,
      material_id: row.material_id,
      material_name: row.material_name,
      trade_name: row.trade_name,
      category: row.category,
      grade: row.grade,
      condition: row.condition,
      condition_label: getConditionLabel(row.condition, language),
      unit: row.unit,
      min_price_inr: row.min_price_inr,
      max_price_inr: row.max_price_inr,
      quantity_original: qty !== null ? quantity : null,
      unit_original: qty !== null ? (unit ?? row.unit) : null,
      quantity_in_row_units: qty,
      total_min_inr: totalMin,
      total_max_inr: totalMax,
      converted_note: conversion.convertedNote,
      source_url: row.source_url,
      source_date: row.source_date,
      accessed_date: row.accessed_date,
      geography: row.geography,
      notes: row.notes,
      disclaimer: getPriceDisclaimer(language),
    },
  };
}

