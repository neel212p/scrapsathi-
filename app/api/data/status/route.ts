import { NextRequest, NextResponse } from "next/server";
import {
  ensureSheetDataFresh,
  exportTabAsCsv,
  getSheetStatus,
} from "@/lib/sheetData";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const refresh = searchParams.get("refresh") === "1";
  const exportTab = searchParams.get("export");

  await ensureSheetDataFresh(refresh);

  if (
    exportTab === "prices" ||
    exportTab === "prices_simple" ||
    exportTab === "faqs" ||
    exportTab === "listing_guide"
  ) {
    const csv = exportTabAsCsv(exportTab);
    return new NextResponse(csv, {
      status: 200,
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": `attachment; filename="scrapsathi_${exportTab}.csv"`,
        "Cache-Control": "no-store",
      },
    });
  }

  return NextResponse.json(getSheetStatus(), { status: 200 });
}

export async function POST() {
  const status = await ensureSheetDataFresh(true);
  return NextResponse.json(status, { status: 200 });
}

