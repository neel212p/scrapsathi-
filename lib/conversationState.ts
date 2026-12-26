import { ConversationState, ExtractionResult, Language } from "./schemas";
import { getAllowedMaterialIds, getRowsForMaterial } from "./priceEngine";

export function createInitialState(language: Language = "en"): ConversationState {
  return {
    language,
    material_id: null,
    condition: null,
    quantity: null,
    unit: null,
    pending_question: "none",
    candidate_ids: [],
    photo_suggested_material_id: null,
  };
}

export function sanitizeState(
  rawState?: Partial<ConversationState>,
  explicitLanguage?: Language,
): ConversationState {
  const allowedMaterials = new Set(getAllowedMaterialIds());
  const materialId =
    rawState?.material_id && allowedMaterials.has(rawState.material_id)
      ? rawState.material_id
      : null;

  let condition: string | null = null;
  if (materialId && rawState?.condition) {
    const validConditions = new Set(
      getRowsForMaterial(materialId).map((r) => r.condition),
    );
    if (validConditions.has(rawState.condition)) {
      condition = rawState.condition;
    }
  }

  const quantity =
    typeof rawState?.quantity === "number" &&
    Number.isFinite(rawState.quantity) &&
    rawState.quantity > 0
      ? rawState.quantity
      : null;

  const validUnits = new Set(["kg", "tonne", "piece"]);
  const unit =
    rawState?.unit && validUnits.has(rawState.unit) ? rawState.unit : null;

  const candidates = Array.isArray(rawState?.candidate_ids)
    ? rawState.candidate_ids.filter((id) => allowedMaterials.has(id)).slice(0, 6)
    : [];

  const photoSuggested =
    rawState?.photo_suggested_material_id &&
    allowedMaterials.has(rawState.photo_suggested_material_id)
      ? rawState.photo_suggested_material_id
      : null;

  return {
    language: explicitLanguage ?? rawState?.language ?? "en",
    material_id: materialId,
    condition,
    quantity,
    unit,
    pending_question: rawState?.pending_question ?? "none",
    candidate_ids: candidates,
    photo_suggested_material_id: photoSuggested,
  };
}

/**
 * Deterministic state merge rules:
 * - A new material resets stale condition & quantity unless explicitly supplied in the same turn.
 * - Corrections replace only the relevant field.
 * - Missing values in a new turn never overwrite previously confirmed fields.
 * - Only allowed material IDs and valid conditions for that material are accepted.
 */
export function mergeConversationState(
  prev: ConversationState,
  extraction: ExtractionResult,
): ConversationState {
  const allowedMaterials = new Set(getAllowedMaterialIds());
  const next: ConversationState = { ...prev };

  // Language: respect explicit switch or extracted language
  if (extraction.language) {
    next.language = extraction.language;
  }

  const incomingMaterialId =
    extraction.material_id && allowedMaterials.has(extraction.material_id)
      ? extraction.material_id
      : null;

  const incomingCandidates = (extraction.candidate_ids ?? [])
    .filter((id) => allowedMaterials.has(id))
    .slice(0, 6);

  // Mixed or ambiguous material replaces stale confirmation safely
  if (
    extraction.match_status === "ambiguous" &&
    incomingCandidates.length > 0 &&
    !incomingMaterialId
  ) {
    next.material_id = null;
    next.condition = null;
    next.candidate_ids = incomingCandidates;
    if (
      extraction.field_updates.quantity &&
      extraction.quantity !== null &&
      extraction.quantity > 0
    ) {
      next.quantity = extraction.quantity;
      next.unit = extraction.unit ?? next.unit;
    } else if (extraction.field_updates.material) {
      next.quantity = null;
      next.unit = null;
    }
    return next;
  }

  // Material change resets stale condition & quantity unless explicitly provided now
  if (incomingMaterialId && incomingMaterialId !== prev.material_id) {
    next.material_id = incomingMaterialId;
    next.candidate_ids = [];
    next.photo_suggested_material_id = null;
    next.condition = null;
    next.quantity = null;
    next.unit = null;

    if (extraction.condition) {
      const validConds = new Set(
        getRowsForMaterial(incomingMaterialId).map((r) => r.condition),
      );
      if (validConds.has(extraction.condition)) {
        next.condition = extraction.condition;
      }
    }
    if (
      typeof extraction.quantity === "number" &&
      Number.isFinite(extraction.quantity) &&
      extraction.quantity > 0
    ) {
      next.quantity = extraction.quantity;
      next.unit = extraction.unit ?? null;
    }
    return next;
  }

  // Same material or no material specified — preserve confirmed fields and apply updates
  if (incomingMaterialId) {
    next.material_id = incomingMaterialId;
    next.candidate_ids = [];
  }

  if (next.material_id && extraction.condition) {
    const validConds = new Set(
      getRowsForMaterial(next.material_id).map((r) => r.condition),
    );
    if (validConds.has(extraction.condition)) {
      next.condition = extraction.condition;
    }
  }

  if (
    typeof extraction.quantity === "number" &&
    Number.isFinite(extraction.quantity) &&
    extraction.quantity > 0
  ) {
    next.quantity = extraction.quantity;
    if (extraction.unit) {
      next.unit = extraction.unit;
    }
  } else if (extraction.unit && next.quantity !== null && !extraction.field_updates.invalid_quantity_detected) {
    next.unit = extraction.unit;
  }

  return next;
}

