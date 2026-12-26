import { z } from "zod";
import { ConversationState, ExtractionResult } from "./schemas";
import {
  EXTRACTION_SYSTEM_PROMPT,
  PHOTO_IDENTIFY_SYSTEM_PROMPT,
  buildExtractionUserPrompt,
  buildPhotoIdentifyPrompt,
} from "./prompts";
import { getAllowedMaterialIds } from "./priceEngine";
import { validateAndSanitizeExtraction } from "./extractionGuard";

const GROQ_API_URL = "https://api.groq.com/openai/v1/chat/completions";
const DEFAULT_GROQ_MODEL = "openai/gpt-oss-120b";
const DEFAULT_GROQ_VISION_MODEL = "qwen/qwen3.8-27b";
const REQUEST_TIMEOUT_MS = 12000;

export function getGroqConfig(): {
  apiKey: string | null;
  model: string;
  visionModel: string;
} {
  return {
    apiKey: process.env.GROQ_API_KEY?.trim() || null,
    model: process.env.GROQ_MODEL?.trim() || DEFAULT_GROQ_MODEL,
    visionModel:
      process.env.GROQ_VISION_MODEL?.trim() || DEFAULT_GROQ_VISION_MODEL,
  };
}

export type GroqExtractOutcome =
  | { ok: true; extraction: ExtractionResult; model: string }
  | {
      ok: false;
      reason: "missing_key" | "timeout" | "quota" | "invalid_json" | "api_error";
      detail: string;
    };

const EXTRACTION_JSON_SCHEMA = {
  name: "scrap_extraction",
  strict: true,
  schema: {
    type: "object",
    additionalProperties: false,
    properties: {
      intent: {
        type: "string",
        enum: [
          "IDENTIFY_MATERIAL",
          "PRICE_QUERY",
          "VALUE_ESTIMATION",
          "SELLING_GUIDANCE",
          "FAQ",
          "LEAD_CAPTURE",
          "GREETING",
          "OTHER",
        ],
      },
      language: { type: "string", enum: ["en", "hi"] },
      material_id: { type: ["string", "null"] },
      material_description: { type: ["string", "null"] },
      condition: { type: ["string", "null"] },
      quantity: { type: ["number", "null"] },
      unit: { type: ["string", "null"], enum: ["kg", "tonne", "piece", null] },
      faq_id: { type: ["string", "null"] },
      match_status: {
        type: "string",
        enum: ["matched", "ambiguous", "unsupported", "unspecified"],
      },
      candidate_ids: {
        type: "array",
        items: { type: "string" },
      },
      field_updates: {
        type: "object",
        additionalProperties: false,
        properties: {
          material: { type: "boolean" },
          condition: { type: "boolean" },
          quantity: { type: "boolean" },
          unit: { type: "boolean" },
          language: { type: "boolean" },
          is_correction: { type: "boolean" },
          wants_mixed_materials: { type: "boolean" },
          unsupported_condition_text: { type: ["string", "null"] },
          invalid_quantity_detected: { type: "boolean" },
          raw_quantity_number: { type: ["number", "null"] },
          has_price_override_attempt: { type: "boolean" },
        },
        required: [
          "material",
          "condition",
          "quantity",
          "unit",
          "language",
          "is_correction",
          "wants_mixed_materials",
          "unsupported_condition_text",
          "invalid_quantity_detected",
          "raw_quantity_number",
          "has_price_override_attempt",
        ],
      },
    },
    required: [
      "intent",
      "language",
      "material_id",
      "material_description",
      "condition",
      "quantity",
      "unit",
      "faq_id",
      "match_status",
      "candidate_ids",
      "field_updates",
    ],
  },
};

export async function extractWithGroq(
  message: string,
  state: ConversationState,
): Promise<GroqExtractOutcome> {
  const { apiKey, model } = getGroqConfig();
  if (!apiKey) {
    return {
      ok: false,
      reason: "missing_key",
      detail: "GROQ_API_KEY is not configured.",
    };
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);

  try {
    const res = await fetch(GROQ_API_URL, {
      method: "POST",
      signal: controller.signal,
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey}`,
        "User-Agent": "ScrapSaathi/1.0",
      },
      body: JSON.stringify({
        model,
        temperature: 0,
        messages: [
          { role: "system", content: EXTRACTION_SYSTEM_PROMPT },
          { role: "user", content: buildExtractionUserPrompt(message, state) },
        ],
        response_format: {
          type: "json_schema",
          json_schema: EXTRACTION_JSON_SCHEMA,
        },
      }),
    });

    if (res.status === 429) {
      return { ok: false, reason: "quota", detail: "Groq rate limit reached (429)." };
    }
    if (!res.ok) {
      const errText = await res.text().catch(() => "");
      return {
        ok: false,
        reason: "api_error",
        detail: `Groq HTTP ${res.status}: ${errText.slice(0, 200)}`,
      };
    }

    const data = (await res.json()) as {
      choices?: Array<{ message?: { content?: string | null } }>;
    };
    const rawContent = data.choices?.[0]?.message?.content;
    const validated = validateAndSanitizeExtraction(rawContent);

    if (!validated.ok) {
      return { ok: false, reason: "invalid_json", detail: validated.detail };
    }

    return { ok: true, extraction: validated.extraction, model };
  } catch (err) {
    if (err instanceof Error && err.name === "AbortError") {
      return {
        ok: false,
        reason: "timeout",
        detail: `Groq extraction timed out after ${REQUEST_TIMEOUT_MS}ms`,
      };
    }
    return {
      ok: false,
      reason: "api_error",
      detail: err instanceof Error ? err.message : String(err),
    };
  } finally {
    clearTimeout(timer);
  }
}

const PhotoResultSchema = z.object({
  suggested_material_id: z.string().nullable(),
  confidence: z.enum(["high", "medium", "low"]),
  observation: z.string().min(1).max(300),
  candidate_ids: z.array(z.string()).max(4).default([]),
});

export type GroqPhotoOutcome =
  | {
      ok: true;
      suggested_material_id: string | null;
      confidence: "high" | "medium" | "low";
      observation: string;
      candidate_ids: string[];
      model: string;
    }
  | { ok: false; reason: string };

export async function identifyScrapPhotoWithGroq(
  base64Data: string,
  mimeType: "image/jpeg" | "image/png" | "image/webp",
): Promise<GroqPhotoOutcome> {
  const { apiKey, visionModel } = getGroqConfig();
  if (!apiKey) {
    return { ok: false, reason: "GROQ_API_KEY is not configured." };
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);

  try {
    const res = await fetch(GROQ_API_URL, {
      method: "POST",
      signal: controller.signal,
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey}`,
        "User-Agent": "ScrapSaathi/1.0",
      },
      body: JSON.stringify({
        model: visionModel,
        temperature: 0.1,
        messages: [
          { role: "system", content: PHOTO_IDENTIFY_SYSTEM_PROMPT },
          {
            role: "user",
            content: [
              { type: "text", text: buildPhotoIdentifyPrompt() },
              {
                type: "image_url",
                image_url: { url: `data:${mimeType};base64,${base64Data}` },
              },
            ],
          },
        ],
        response_format: {
          type: "json_schema",
          json_schema: {
            name: "scrap_photo_identify",
            strict: true,
            schema: {
              type: "object",
              additionalProperties: false,
              properties: {
                suggested_material_id: { type: ["string", "null"] },
                confidence: { type: "string", enum: ["high", "medium", "low"] },
                observation: { type: "string" },
                candidate_ids: { type: "array", items: { type: "string" } },
              },
              required: [
                "suggested_material_id",
                "confidence",
                "observation",
                "candidate_ids",
              ],
            },
          },
        },
      }),
    });

    if (!res.ok) {
      return { ok: false, reason: `Groq vision HTTP ${res.status}` };
    }

    const data = (await res.json()) as {
      choices?: Array<{ message?: { content?: string | null } }>;
    };
    const rawText = data.choices?.[0]?.message?.content;
    if (!rawText) return { ok: false, reason: "Empty Groq vision response." };

    const parsed = PhotoResultSchema.safeParse(JSON.parse(rawText));
    if (!parsed.success) return { ok: false, reason: "Invalid Groq vision JSON schema." };

    const allowed = new Set(getAllowedMaterialIds());
    const suggested =
      parsed.data.suggested_material_id &&
      allowed.has(parsed.data.suggested_material_id)
        ? parsed.data.suggested_material_id
        : null;
    const candidates = parsed.data.candidate_ids
      .filter((id) => allowed.has(id))
      .slice(0, 4);

    return {
      ok: true,
      suggested_material_id: suggested,
      confidence: parsed.data.confidence,
      observation: parsed.data.observation,
      candidate_ids: candidates,
      model: visionModel,
    };
  } catch (err) {
    return {
      ok: false,
      reason: err instanceof Error ? err.message : "Groq vision error",
    };
  } finally {
    clearTimeout(timer);
  }
}

