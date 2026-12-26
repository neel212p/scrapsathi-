import { getMaterialCatalog, loadPriceRows } from "@/lib/priceEngine";
import { ensureSheetDataFresh, getActiveFaqs } from "@/lib/sheetData";
import { ChatInterface } from "@/components/ChatInterface";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  await ensureSheetDataFresh();

  const catalog = getMaterialCatalog().map((m) => ({
    material_id: m.material_id,
    material_name: m.material_name,
    category: m.category,
    conditions: m.rows.map((r) => ({
      condition: r.condition,
      grade: r.grade,
      unit: r.unit,
    })),
  }));

  const totalRows = loadPriceRows().length;

  const faqs = getActiveFaqs().map((f) => ({
    id: f.id,
    question_en: f.question_en,
    question_hi: f.question_hi,
    answer_en: f.answer_en,
    answer_hi: f.answer_hi,
  }));

  return (
    <ChatInterface
      catalog={catalog}
      faqs={faqs}
      totalRows={totalRows}
      distinctMaterials={catalog.length}
    />
  );
}
