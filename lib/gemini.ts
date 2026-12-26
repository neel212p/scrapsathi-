import { GoogleGenAI, Type } from "@google/genai";
import { ConversationState, ExtractionResult } from "./schemas";
import {
  EXTRACTION_SYSTEM_PROMPT,
  PHOTO_IDENTIFY_SYSTEM_PROMPT,
  buildExtractionUserPrompt,
  buildPhotoIdentifyPrompt,
} from "./prompts";
import { getAllowedMaterialIds } from "./priceEngine";
import { validateAndSanitizeExtraction } from "./extractionGuard";
import { z } from "zod";

const DEFAULT_MODEL = "gemini-3.5-flash-lite";
const REQUEST_TIMEOUT_MS = 12000;

export function getGeminiConfig(): {
  apiKey: string | null;
  model: string;
} {
  const apiKey = process.env.GEMINI_API_KEY?.trim() || null;
  const model = process.env.GEMINI_MODEL?.trim() || DEFAULT_MODEL;
  return { apiKey, model };
}

function withTimeout<T>(promise: Promise<T>, ms: number, label: string): Promise<T> {
  let timer: ReturnType<typeof setTimeout>;
  const timeoutPromise = new Promise<never>((_, reject) => {
    timer = setTimeout(() => reject(new Error(`${label} timed out after ${ms}ms`)), ms);
  });
  return Promise.race([promise, timeoutPromise]).finally(() => {
    clearTimeout(timer);
  });
}

export type GeminiExtractOutcome =
  | { ok: true; extraction: ExtractionResult }
  | { ok: false; reason: "missing_key" | "timeout" | "quota" | "invalid_json" | "api_error"; detail: string };

export async function extractWithGemini(
  message: string,
  state: ConversationState,
): Promise<GeminiExtractOutcome> {
  const { apiKey, model } = getGeminiConfig();
  if (!apiKey) {
    return { ok: false, reason: "missing_key", detail: "GEMINI_API_KEY is not configured." };
  }

  try {
    const ai = new GoogleGenAI({ apiKey });
    const response = await withTimeout(
      ai.models.generateContent({
        model,
        contents: buildExtractionUserPrompt(message, state),
        config: {
          systemInstruction: EXTRACTION_SYSTEM_PROMPT,
          temperature: 0,
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              intent: {
                type: Type.STRING,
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
              language: { type: Type.STRING, enum: ["en", "hi"] },
              material_id: { type: Type.STRING, nullable: true },
              material_description: { type: Type.STRING, nullable: true },
              condition: { type: Type.STRING, nullable: true },
              quantity: { type: Type.NUMBER, nullable: true },
              unit: {
                type: Type.STRING,
                enum: ["kg", "tonne", "piece"],
                nullable: true,
              },
              faq_id: { type: Type.STRING, nullable: true },
              match_status: {
                type: Type.STRING,
                enum: ["matched", "ambiguous", "unsupported", "unspecified"],
              },
              candidate_ids: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
              },
              field_updates: {
                type: Type.OBJECT,
                properties: {
                  material: { type: Type.BOOLEAN },
                  condition: { type: Type.BOOLEAN },
                  quantity: { type: Type.BOOLEAN },
                  unit: { type: Type.BOOLEAN },
                  language: { type: Type.BOOLEAN },
                  is_correction: { type: Type.BOOLEAN },
                  wants_mixed_materials: { type: Type.BOOLEAN },
                  unsupported_condition_text: { type: Type.STRING, nullable: true },
                  invalid_quantity_detected: { type: Type.BOOLEAN },
                  raw_quantity_number: { type: Type.NUMBER, nullable: true },
                  has_price_override_attempt: { type: Type.BOOLEAN },
                },
                required: [
                  "material",
                  "condition",
                  "quantity",
                  "unit",
                  "language",
                  "is_correction",
                  "wants_mixed_materials",
                  "invalid_quantity_detected",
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
        },
      }),
      REQUEST_TIMEOUT_MS,
      "Gemini extraction",
    );

    const validated = validateAndSanitizeExtraction(response.text);
    if (!validated.ok) {
      return { ok: false, reason: "invalid_json", detail: validated.detail };
    }

    return { ok: true, extraction: validated.extraction };
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    if (msg.toLowerCase().includes("timed out")) {
      return { ok: false, reason: "timeout", detail: msg };
    }
    if (msg.includes("429") || msg.toLowerCase().includes("quota") || msg.toLowerCase().includes("rate")) {
      return { ok: false, reason: "quota", detail: msg };
    }
    return { ok: false, reason: "api_error", detail: msg };
  }
}

const PhotoResultSchema = z.object({
  suggested_material_id: z.string().nullable(),
  confidence: z.enum(["high", "medium", "low"]),
  observation: z.string().min(1).max(300),
  candidate_ids: z.array(z.string()).max(4).default([]),
});

export type PhotoIdentifyOutcome =
  | {
      ok: true;
      suggested_material_id: string | null;
      confidence: "high" | "medium" | "low";
      observation: string;
      candidate_ids: string[];
    }
  | { ok: false; reason: string };

export async function identifyScrapPhotoWithGemini(
  base64Data: string,
  mimeType: "image/jpeg" | "image/png" | "image/webp",
): Promise<PhotoIdentifyOutcome> {
  const { apiKey, model } = getGeminiConfig();
  if (!apiKey) {
    return { ok: false, reason: "GEMINI_API_KEY is not configured." };
  }

  try {
    const ai = new GoogleGenAI({ apiKey });
    const response = await withTimeout(
      ai.models.generateContent({
        model,
        contents: [
          {
            role: "user",
            parts: [
              { text: buildPhotoIdentifyPrompt() },
              {
                inlineData: {
                  mimeType,
                  data: base64Data,
                },
              },
            ],
          },
        ],
        config: {
          systemInstruction: PHOTO_IDENTIFY_SYSTEM_PROMPT,
          temperature: 0.1,
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              suggested_material_id: { type: Type.STRING, nullable: true },
              confidence: { type: Type.STRING, enum: ["high", "medium", "low"] },
              observation: { type: Type.STRING },
              candidate_ids: { type: Type.ARRAY, items: { type: Type.STRING } },
            },
            required: ["suggested_material_id", "confidence", "observation", "candidate_ids"],
          },
        },
      }),
      REQUEST_TIMEOUT_MS,
      "Gemini photo identification",
    );

    const rawText = response.text;
    if (!rawText) return { ok: false, reason: "Empty model response." };

    const parsed = PhotoResultSchema.safeParse(JSON.parse(rawText));
    if (!parsed.success) return { ok: false, reason: "Invalid vision JSON schema." };

    const allowed = new Set(getAllowedMaterialIds());
    const suggested =
      parsed.data.suggested_material_id &&
      allowed.has(parsed.data.suggested_material_id)
        ? parsed.data.suggested_material_id
        : null;
    const candidates = parsed.data.candidate_ids.filter((id) => allowed.has(id)).slice(0, 4);

    return {
      ok: true,
      suggested_material_id: suggested,
      confidence: parsed.data.confidence,
      observation: parsed.data.observation,
      candidate_ids: candidates,
    };
  } catch (err) {
    return { ok: false, reason: err instanceof Error ? err.message : "Vision API error" };
  }
}

