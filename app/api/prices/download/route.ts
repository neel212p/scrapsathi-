import { NextResponse } from "next/server";
import { getRawPriceCsv, getMaterialCatalog } from "@/lib/priceEngine";
import { ensureSheetDataFresh } from "@/lib/sheetData";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  await ensureSheetDataFresh();
  const { searchParams } = new URL(request.url);
  const format = searchParams.get("format");

  if (format === "json") {
    const catalog = getMaterialCatalog().map((m) => ({
      material_id: m.material_id,
      material_name: m.material_name,
      category: m.category,
      conditions: m.rows.map((r) => ({
        row_id: r.row_id,
        condition: r.condition,
        grade: r.grade,
        trade_name: r.trade_name,
        unit: r.unit,
        min_price_inr: r.min_price_inr,
        max_price_inr: r.max_price_inr,
        source_url: r.source_url,
        source_date: r.source_date,
        accessed_date: r.accessed_date,
        geography: r.geography,
        notes: r.notes,
      })),
    }));
    return NextResponse.json({
      disclaimer:
        "Indicative sample prices for this assignment — not live rates or guaranteed offers.",
      alias_delimiter: "|",
      distinct_materials: catalog.length,
      materials: catalog,
    });
  }

  const csv = getRawPriceCsv();
  return new NextResponse(csv, {
    status: 200,
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": 'attachment; filename="scrapsathi_sample_prices.csv"',
      "Cache-Control": "no-store",
    },
  });
}

