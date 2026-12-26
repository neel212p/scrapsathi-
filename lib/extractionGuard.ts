import {
  ExtractionResult,
  ExtractionResultSchema,
} from "./schemas";
import {
  getAllowedConditions,
  getAllowedMaterialIds,
  getRowsForMaterial,
} from "./priceEngine";
import { getActiveFaqs } from "./sheetData";

export type ExtractionValidateOutcome =
  | { ok: true; extraction: ExtractionResult }
  | { ok: false; detail: string };

/**
 * Shared server-side Zod + allow-list enforcement applied identically to
 * Gemini AND Groq extraction outputs. Never trusts arbitrary IDs, conditions,
 * FAQ IDs, or non-positive quantities.
 */
export function validateAndSanitizeExtraction(
  rawText: string | undefined | null,
): ExtractionValidateOutcome {
  if (!rawText) {
    return { ok: false, detail: "Empty response from AI extractor." };
  }

  let parsedJson: unknown;
  try {
    parsedJson = JSON.parse(rawText);
  } catch {
    return { ok: false, detail: "Model returned malformed JSON." };
  }

  const validated = ExtractionResultSchema.safeParse(parsedJson);
  if (!validated.success) {
    return {
      ok: false,
      detail: `Schema validation failed: ${validated.error.issues[0]?.message ?? "unknown"}`,
    };
  }

  const allowedMaterials = new Set(getAllowedMaterialIds());
  const allowedConditions = new Set(getAllowedConditions());
  const allowedFaqIds = new Set(getActiveFaqs().map((f) => f.id));
  const ext: ExtractionResult = {
    ...validated.data,
    field_updates: { ...validated.data.field_updates },
  };

  if (ext.material_id && !allowedMaterials.has(ext.material_id)) {
    ext.material_id = null;
    ext.match_status = "unsupported";
  }

  ext.candidate_ids = ext.candidate_ids
    .filter((id) => allowedMaterials.has(id))
    .slice(0, 6);

  if (ext.condition && !allowedConditions.has(ext.condition)) {
    ext.field_updates.unsupported_condition_text =
      ext.field_updates.unsupported_condition_text ?? ext.condition;
    ext.condition = null;
  }

  if (ext.material_id && ext.condition) {
    const matConds = new Set(
      getRowsForMaterial(ext.material_id).map((r) => r.condition),
    );
    if (!matConds.has(ext.condition)) {
      ext.field_updates.unsupported_condition_text =
        ext.field_updates.unsupported_condition_text ?? ext.condition;
      ext.condition = null;
    }
  }

  if (ext.faq_id && !allowedFaqIds.has(ext.faq_id)) {
    ext.faq_id = null;
  }

  if (
    ext.quantity !== null &&
    (!Number.isFinite(ext.quantity) || ext.quantity <= 0)
  ) {
    ext.field_updates.invalid_quantity_detected = true;
    ext.field_updates.raw_quantity_number = ext.quantity;
    ext.quantity = null;
  }

  return { ok: true, extraction: ext };
}

