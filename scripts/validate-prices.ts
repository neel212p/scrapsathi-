import fs from "fs";
import path from "path";
import { parseAndValidatePriceCsv } from "../lib/priceEngine";

const csvPath = path.join(process.cwd(), "data/scrap_prices.csv");
const content = fs.readFileSync(csvPath, "utf-8");
const { rows, report } = parseAndValidatePriceCsv(content);

console.log("=== ScrapSaathi Price Sheet Validation ===");
console.log(`File: data/scrap_prices.csv`);
console.log(`Total rows: ${report.totalRows}`);
console.log(`Distinct materials: ${report.distinctMaterials}`);
console.log(`Categories:`, report.categories);
console.log(`Warnings: ${report.warnings.length}`);

if (report.errors.length > 0) {
  console.error("ERRORS:");
  for (const err of report.errors) {
    console.error(`  - ${err}`);
  }
  process.exit(1);
}

const units = Array.from(new Set(rows.map((r) => r.unit)));
console.log(`Units present: ${units.join(", ")}`);
console.log("STATUS: VALID");

