import { NextRequest, NextResponse } from "next/server";
import { ChatRequestSchema, ChatResponse, IndicLangCode } from "@/lib/schemas";
import { processChatRequest } from "@/lib/chatOrchestrator";
import { ensureSheetDataFresh } from "@/lib/sheetData";
import {
  detectRegionalScriptFast,
  getLanguageMeta,
  identifyLanguageWithSarvam,
  isRegionalIndicLang,
  isSarvamConfigured,
  translateListWithSarvam,
  translateWithSarvam,
} from "@/lib/sarvam";
import { translateProseFallbackWithLlm } from "@/lib/llmResponder";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

async function resolveTargetLanguage(
  message: string,
  preferred?: IndicLangCode,
  isDirectAction = false,
): Promise<IndicLangCode> {
  // Explicit regional language selected by user in header dropdown
  if (preferred && isRegionalIndicLang(preferred)) {
    return preferred;
  }

  // Zero-cost Unicode script check catches Gujarati, Tamil, Telugu, Bengali, Kannada, Malayalam, Punjabi, Odia instantly
  if (!isDirectAction) {
    const scriptLang = detectRegionalScriptFast(message);
    if (scriptLang) return scriptLang;

    // If user didn't force English/Hindi specifically and Sarvam is available, check LID for Marathi/Devanagari/code-mixed text
    if (
      isSarvamConfigured() &&
      /[\u0900-\u097F]/.test(message) &&
      (!preferred || preferred === "hi-IN")
    ) {
      const lid = await identifyLanguageWithSarvam(message);
      if (lid === "mr-IN") return "mr-IN";
    }
  }

  if (preferred === "hi-IN") return "hi-IN";
  return "en-IN";
}

/**
 * Translates conversational text, quick replies, card labels & disclaimers into
 * the user's regional Indian language via Sarvam AI — while NEVER touching
 * numeric prices, totals, row_id, source URLs, or dates.
 */
async function translateResponseToRegional(
  response: ChatResponse,
  targetLang: IndicLangCode,
): Promise<{ response: ChatResponse; translated: boolean; usedSarvam: boolean }> {
  const sourceLang: IndicLangCode =
    response.state.language === "hi" ? "hi-IN" : "en-IN";
  const langMeta = getLanguageMeta(targetLang);

  // Try Sarvam AI first
  const [sarvamMsg, sarvamQuickLabels] = await Promise.all([
    translateWithSarvam(response.message, sourceLang, targetLang),
    translateListWithSarvam(
      response.quickReplies.map((q) => q.label),
      sourceLang,
      targetLang,
    ),
  ]);

  let usedSarvam = Boolean(sarvamMsg);
  let msgTranslated = sarvamMsg;
  let quickLabels = sarvamQuickLabels;

  // If Sarvam is out of credits (402) or unreachable, translate cleanly via free-tier Gemini/Groq fallback
  if (!msgTranslated) {
    msgTranslated = await translateProseFallbackWithLlm(
      response.message,
      `${langMeta.englishName} (${langMeta.nativeLabel})`,
    );
    usedSarvam = false;
    if (msgTranslated && response.quickReplies.length > 0) {
      const joined = response.quickReplies.map((q) => q.label).join(" || ");
      const transJoined = await translateProseFallbackWithLlm(
        joined,
        `${langMeta.englishName} (${langMeta.nativeLabel})`,
      );
      if (transJoined) {
        const parts = transJoined.split("||").map((p) => p.trim());
        if (parts.length === response.quickReplies.length) {
          quickLabels = parts;
        }
      }
    }
  }

  let nextPriceCard = response.priceCard;
  if (response.priceCard) {
    let condLabel = response.priceCard.condition_label;
    let disclaimer = response.priceCard.disclaimer;

    if (usedSarvam) {
      [condLabel, disclaimer] = await translateListWithSarvam(
        [condLabel, disclaimer],
        sourceLang,
        targetLang,
      );
    } else if (msgTranslated) {
      const joinedMeta = `${condLabel} || ${disclaimer}`;
      const transMeta = await translateProseFallbackWithLlm(
        joinedMeta,
        `${langMeta.englishName} (${langMeta.nativeLabel})`,
      );
      if (transMeta) {
        const parts = transMeta.split("||").map((p) => p.trim());
        if (parts.length === 2) {
          condLabel = parts[0];
          disclaimer = parts[1];
        }
      }
    }

    nextPriceCard = {
      ...response.priceCard,
      condition_label: condLabel,
      disclaimer,
      // Keep min_price_inr, max_price_inr, total_min_inr, total_max_inr, row_id, source_url, dates UNTOUCHED
    };
  }

  let nextGuide = response.listingGuide;
  if (response.listingGuide && usedSarvam) {
    const [title, disclaimer] = await translateListWithSarvam(
      [response.listingGuide.title, response.listingGuide.disclaimer],
      sourceLang,
      targetLang,
    );
    const stepTitles = await translateListWithSarvam(
      response.listingGuide.steps.map((s) => s.title),
      sourceLang,
      targetLang,
    );
    const stepDetails = await translateListWithSarvam(
      response.listingGuide.steps.map((s) => s.detail),
      sourceLang,
      targetLang,
    );
    nextGuide = {
      title,
      disclaimer,
      steps: response.listingGuide.steps.map((s, i) => ({
        step: s.step,
        title: stepTitles[i] ?? s.title,
        detail: stepDetails[i] ?? s.detail,
      })),
    };
  }

  return {
    translated: Boolean(msgTranslated),
    usedSarvam,
    response: {
      ...response,
      message: msgTranslated ?? response.message,
      quickReplies: response.quickReplies.map((q, i) => ({
        ...q,
        label: quickLabels[i] ?? q.label,
      })),
      priceCard: nextPriceCard,
      listingGuide: nextGuide,
      detected_lang: targetLang,
      sarvam_translated: usedSarvam,
    },
  };
}

export async function POST(request: NextRequest) {
  try {
    const contentLength = Number(request.headers.get("content-length") ?? "0");
    if (contentLength > 32 * 1024) {
      return NextResponse.json(
        { error: "Request payload too large." },
        { status: 413 },
      );
    }

    const body: unknown = await request.json();
    const parsed = ChatRequestSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        {
          error: "Invalid request payload.",
          details: parsed.error.issues.map((i) => ({
            path: i.path.join("."),
            message: i.message,
          })),
        },
        { status: 400 },
      );
    }

    await ensureSheetDataFresh();

    const isDirectAction = Boolean(parsed.data.action);
    const targetLang = await resolveTargetLanguage(
      parsed.data.message,
      parsed.data.preferred_lang,
      isDirectAction,
    );

    const needsSarvam = isRegionalIndicLang(targetLang);

    // Also ensure incoming Romanized regional replies (like clicking Gujarati quick replies) map back cleanly to English when Sarvam isn't translating
    let engineRequest = parsed.data;
    if (needsSarvam && !isDirectAction) {
      let translatedInput = isSarvamConfigured()
        ? await translateWithSarvam(parsed.data.message, targetLang, "en-IN")
        : null;
      if (!translatedInput) {
        translatedInput = await translateProseFallbackWithLlm(
          parsed.data.message,
          "English",
        );
      }
      if (translatedInput) {
        engineRequest = {
          ...parsed.data,
          message: translatedInput,
          language: "en",
          state: parsed.data.state
            ? { ...parsed.data.state, language: "en" }
            : undefined,
        };
      }
    }

    // Step 2: Run verified Gemini -> Groq -> Deterministic + Live Google Sheet engine
    const rawResult = await processChatRequest(engineRequest);

    // Step 3: Translate outgoing response back to regional language (keeping ALL prices/IDs/links deterministic!)
    // Uses Sarvam AI first, automatically falling back to Gemini/Groq free-tier translation if Sarvam is unset or out of credits (402).
    if (needsSarvam) {
      const { response } = await translateResponseToRegional(
        rawResult,
        targetLang,
      );
      return NextResponse.json(
        {
          ...response,
          state: { ...response.state, language: "en" },
          detected_lang: targetLang,
        },
        { status: 200 },
      );
    }

    return NextResponse.json(
      {
        ...rawResult,
        detected_lang: rawResult.state.language === "hi" ? "hi-IN" : "en-IN",
        sarvam_translated: false,
      },
      { status: 200 },
    );
  } catch (err) {
    console.error("[/api/chat] Unexpected error:", err);
    return NextResponse.json(
      { error: "Something went wrong while processing your message." },
      { status: 500 },
    );
  }
}
