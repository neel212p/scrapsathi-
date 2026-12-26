import { NextRequest, NextResponse } from "next/server";
import { ConversationStateSchema, LanguageSchema } from "@/lib/schemas";
import { identifyScrapPhotoWithGemini } from "@/lib/gemini";
import { identifyScrapPhotoWithGroq } from "@/lib/groq";
import { getMaterialById } from "@/lib/priceEngine";
import { sanitizeState } from "@/lib/conversationState";
import { getLocalizedMaterialName } from "@/lib/responseTemplates";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const ALLOWED_TYPES = new Set(["image/jpeg", "image/png", "image/webp"]);
const MAX_FILE_BYTES = 4 * 1024 * 1024; // 4 MB

export async function POST(request: NextRequest) {
  try {
    const formData = await request.formData();
    const file = formData.get("image");
    const rawLang = formData.get("language");
    const rawState = formData.get("state");

    const langParsed = LanguageSchema.safeParse(rawLang ?? "en");
    const lang = langParsed.success ? langParsed.data : "en";

    let parsedState = sanitizeState(undefined, lang);
    if (typeof rawState === "string" && rawState.length < 4096) {
      try {
        const s = ConversationStateSchema.safeParse(JSON.parse(rawState));
        if (s.success) parsedState = sanitizeState(s.data, lang);
      } catch {
        // ignore malformed state
      }
    }

    if (!(file instanceof File)) {
      return NextResponse.json(
        { error: "Please attach an image file (JPEG, PNG, or WebP)." },
        { status: 400 },
      );
    }
    if (!ALLOWED_TYPES.has(file.type)) {
      return NextResponse.json(
        { error: "Unsupported format. Allowed: JPEG, PNG, WebP." },
        { status: 400 },
      );
    }
    if (file.size === 0 || file.size > MAX_FILE_BYTES) {
      return NextResponse.json(
        { error: "Image must be under 4 MB." },
        { status: 400 },
      );
    }

    // Do NOT store images on disk or database — process in memory only
    const buffer = Buffer.from(await file.arrayBuffer());
    const base64Data = buffer.toString("base64");

    let outcome = await identifyScrapPhotoWithGemini(
      base64Data,
      file.type as "image/jpeg" | "image/png" | "image/webp",
    );
    let responseMode: "gemini_vision" | "groq_vision_fallback" = "gemini_vision";

    if (!outcome.ok) {
      const groqOutcome = await identifyScrapPhotoWithGroq(
        base64Data,
        file.type as "image/jpeg" | "image/png" | "image/webp",
      );
      if (groqOutcome.ok) {
        outcome = groqOutcome;
        responseMode = "groq_vision_fallback";
      }
    }

    if (!outcome.ok) {
      return NextResponse.json(
        {
          mode: "unavailable",
          suggested_material_id: null,
          suggested_material_name: null,
          confidence: null,
          observation: outcome.reason,
          candidate_ids: [],
          message:
            lang === "hi"
              ? "फोटो पहचान अभी उपलब्ध नहीं है (AI कुंजी कॉन्फ़िगर नहीं या सीमा समाप्त)। कृपया सामग्री का नाम टेक्स्ट में लिखें।"
              : "Photo identification is currently unavailable (AI API keys missing or unavailable). Please type your scrap material instead.",
          state: parsedState,
          quickReplies: [],
        },
        { status: 200 },
      );
    }

    if (!outcome.suggested_material_id) {
      return NextResponse.json(
        {
          mode: responseMode,
          suggested_material_id: null,
          suggested_material_name: null,
          confidence: outcome.confidence,
          observation: outcome.observation,
          candidate_ids: outcome.candidate_ids,
          message:
            lang === "hi"
              ? `इस फोटो से मैं किसी समर्थित सामग्री की पक्की पहचान नहीं कर सका। अवलोकन: ${outcome.observation}\n\nकृपया सामग्री का नाम लिखकर बताएं।`
              : `I couldn't confidently match this photo to a covered scrap material. Observation: ${outcome.observation}\n\nPlease tell me what material it is in text.`,
          state: { ...parsedState, pending_question: "material" },
          quickReplies: [],
        },
        { status: 200 },
      );
    }

    const mat = getMaterialById(outcome.suggested_material_id);
    const localizedName = mat
      ? getLocalizedMaterialName(mat.material_id, mat.material_name, lang)
      : outcome.suggested_material_id;

    // Require explicit user confirmation before any price lookup; never infer exact grade from photo alone
    return NextResponse.json(
      {
        mode: responseMode,
        suggested_material_id: outcome.suggested_material_id,
        suggested_material_name: localizedName,
        confidence: outcome.confidence,
        observation: outcome.observation,
        candidate_ids: outcome.candidate_ids,
        message:
          lang === "hi"
            ? `यह फोटो **${localizedName}** जैसी लग रही है (विश्वास स्तर: ${outcome.confidence})।\nअवलोकन: *${outcome.observation}*\n\nमैं फोटो से सटीक ग्रेड/शुद्धता तय नहीं करता। क्या आप **${localizedName}** की पुष्टि करना चाहते हैं?`
            : `This photo looks like **${localizedName}** (confidence: ${outcome.confidence}).\nObservation: *${outcome.observation}*\n\nI never infer exact grade or purity from a photo alone. Would you like to confirm **${localizedName}** before checking grades?`,
        state: {
          ...parsedState,
          photo_suggested_material_id: outcome.suggested_material_id,
          pending_question: "confirm_photo_material",
        },
        quickReplies:
          lang === "hi"
            ? [
                { label: `हाँ, ${localizedName} है`, value: "__confirm_photo__" },
                { label: "नहीं, यह कुछ और है", value: "__reject_photo__" },
              ]
            : [
                { label: `Yes, it's ${localizedName}`, value: "__confirm_photo__" },
                { label: "No, something else", value: "__reject_photo__" },
              ],
      },
      { status: 200 },
    );
  } catch (err) {
    console.error("[/api/identify] Error:", err);
    return NextResponse.json(
      { error: "Unable to analyze image right now." },
      { status: 500 },
    );
  }
}

