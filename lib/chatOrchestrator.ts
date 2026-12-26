import {
  ChatRequest,
  ChatResponse,
  ConversationState,
  ExtractionResult,
  Language,
  QuickReply,
} from "./schemas";
import {
  buildPriceCard,
  findExactPriceRow,
  formatINR,
  getMaterialById,
  getMaterialCatalog,
  getRowsForMaterial,
} from "./priceEngine";
import {
  extractDeterministicFallback,
  matchFaqDeterministic,
} from "./materialMatcher";
import { mergeConversationState, sanitizeState } from "./conversationState";
import { extractWithGemini } from "./gemini";
import { extractWithGroq } from "./groq";
import {
  generateConversationalReply,
  generateDynamicFaqReply,
  generateDynamicListingGuide,
} from "./llmResponder";
import { getActiveFaqs, getActiveListingGuide } from "./sheetData";
import {
  MarketplaceId,
  buildMarketplaceGuideCard,
  detectMarketplaceFromText,
  normalizeQuantityToKg,
  recommendMarketplaces,
} from "./marketplaces";
import {
  getAmbiguousMaterialMessage,
  getAskConditionMessage,
  getConditionLabel,
  getFallbackNotice,
  getFaqResponse,
  getGreetingTemplate,
  getInvalidQuantityMessage,
  getListingGuideCard,
  getListingGuideIntro,
  getLocalizedMaterialName,
  getPriceOverrideRefusalMessage,
  getPriceResultSummary,
  getUnitMismatchMessage,
  getUnsupportedConditionMessage,
  getUnsupportedMaterialMessage,
} from "./responseTemplates";

function makeConditionQuickReplies(
  materialId: string,
  lang: Language,
): QuickReply[] {
  const rows = getRowsForMaterial(materialId);
  return rows.map((r) => ({
    label: getConditionLabel(r.condition, lang),
    value: getConditionLabel(r.condition, lang),
  }));
}

function makeMaterialQuickReplies(
  candidateIds: string[],
  lang: Language,
): QuickReply[] {
  const replies: QuickReply[] = [];
  for (const id of candidateIds) {
    const mat = getMaterialById(id);
    if (!mat) continue;
    const label = getLocalizedMaterialName(mat.material_id, mat.material_name, lang);
    replies.push({
      label,
      value: mat.material_name,
    });
  }
  return replies;
}

function makeCategoryShortcutReplies(lang: Language): QuickReply[] {
  return lang === "hi"
    ? [
        { label: "गत्ता (OCC)", value: "OCC cardboard" },
        { label: "पुराना अखबार", value: "newspaper" },
        { label: "PET बोतलें", value: "clean sorted PET bottles" },
        { label: "लोहा स्क्रैप", value: "iron scrap" },
        { label: "बेचने का तरीका", value: "How do I sell my scrap?" },
      ]
    : [
        { label: "OCC Cardboard", value: "OCC cardboard" },
        { label: "Newspaper", value: "newspaper" },
        { label: "PET Bottles", value: "clean sorted PET bottles" },
        { label: "Iron Scrap", value: "iron scrap" },
        { label: "How to sell", value: "How do I sell my scrap?" },
      ];
}

async function handleSingleMaterialPricing(
  nextState: ConversationState,
  lang: Language,
  opts: {
    userMessage: string;
    unsupportedConditionText?: string | null;
    invalidQuantity?: boolean;
    prefixMessage?: string;
    intent: ChatResponse["intent"];
    mode: ChatResponse["mode"];
    fallbackReason: string | null;
    showFallbackSelector: boolean;
    skipLlmProse?: boolean;
  },
): Promise<ChatResponse> {
  const mat = nextState.material_id ? getMaterialById(nextState.material_id) : null;
  const aiProvider =
    opts.mode === "gemini" || opts.mode === "groq_fallback" ? opts.mode : null;
  if (!mat) {
    const greeting = getGreetingTemplate(lang);
    return {
      message: opts.prefixMessage
        ? `${opts.prefixMessage}\n\n${greeting.message}`
        : greeting.message,
      state: { ...nextState, pending_question: "material" },
      quickReplies: makeCategoryShortcutReplies(lang),
      priceCard: null,
      listingGuide: null,
      showLeadCta: false,
      intent: opts.intent,
      mode: opts.mode,
      fallbackReason: opts.fallbackReason,
      showFallbackSelector: opts.showFallbackSelector,
    };
  }

  const matName = getLocalizedMaterialName(mat.material_id, mat.material_name, lang);
  const isEwaste = mat.category === "e_waste";
  const rows = getRowsForMaterial(mat.material_id);

  // If user asked for a condition we do NOT cover in CSV, never silently pick a different grade!
  if (opts.unsupportedConditionText) {
    const fallbackMsg = getUnsupportedConditionMessage(
      matName,
      opts.unsupportedConditionText,
      lang,
    );
    const llmMsg =
      aiProvider && !opts.skipLlmProse
        ? await generateConversationalReply({
            language: lang,
            scenario: "unsupported_condition",
            userMessage: opts.userMessage,
            materialName: matName,
            unsupportedText: opts.unsupportedConditionText,
            options: rows.map((r) => getConditionLabel(r.condition, lang)),
            isEwaste,
            forbidNumbers: true,
            preferredProvider: aiProvider,
          })
        : null;
    const msg = llmMsg ?? fallbackMsg;
    return {
      message: opts.prefixMessage ? `${opts.prefixMessage}\n\n${msg}` : msg,
      state: { ...nextState, condition: null, pending_question: "condition" },
      quickReplies: makeConditionQuickReplies(mat.material_id, lang),
      priceCard: null,
      listingGuide: null,
      showLeadCta: false,
      intent: opts.intent,
      mode: opts.mode,
      fallbackReason: opts.fallbackReason,
      showFallbackSelector: opts.showFallbackSelector,
    };
  }

  // If user gave negative/zero/invalid quantity
  if (opts.invalidQuantity) {
    const msg = getInvalidQuantityMessage(lang);
    return {
      message: opts.prefixMessage ? `${opts.prefixMessage}\n\n${msg}` : msg,
      state: { ...nextState, quantity: null, pending_question: "quantity" },
      quickReplies:
        mat.units[0] === "piece"
          ? [
              { label: "5 pieces", value: "5 pieces" },
              { label: "10 pieces", value: "10 pieces" },
            ]
          : [
              { label: "50 kg", value: "50 kg" },
              { label: "100 kg", value: "100 kg" },
              { label: "1 tonne", value: "1 tonne" },
            ],
      priceCard: null,
      listingGuide: null,
      showLeadCta: false,
      intent: opts.intent,
      mode: opts.mode,
      fallbackReason: opts.fallbackReason,
      showFallbackSelector: opts.showFallbackSelector,
    };
  }

  // Check if condition is missing
  if (!nextState.condition) {
    if (rows.length > 1) {
      const fallbackMsg = getAskConditionMessage(matName, lang, isEwaste);
      const llmMsg =
        aiProvider && !opts.skipLlmProse
          ? await generateConversationalReply({
              language: lang,
              scenario: "ask_condition",
              userMessage: opts.userMessage,
              materialName: matName,
              options: rows.map((r) => getConditionLabel(r.condition, lang)),
              isEwaste,
              forbidNumbers: true,
              preferredProvider: aiProvider,
            })
          : null;
      const msg = llmMsg ?? fallbackMsg;
      return {
        message: opts.prefixMessage ? `${opts.prefixMessage}\n\n${msg}` : msg,
        state: { ...nextState, pending_question: "condition" },
        quickReplies: makeConditionQuickReplies(mat.material_id, lang),
        priceCard: null,
        listingGuide: null,
        showLeadCta: false,
        intent: opts.intent,
        mode: opts.mode,
        fallbackReason: opts.fallbackReason,
        showFallbackSelector: opts.showFallbackSelector,
      };
    }

    // Exactly 1 row exists for this material -> bind its exact condition transparently
    nextState = { ...nextState, condition: rows[0].condition };
  }

  const row = findExactPriceRow(mat.material_id, nextState.condition!);
  if (!row) {
    const msg = getUnsupportedConditionMessage(
      matName,
      nextState.condition!,
      lang,
    );
    return {
      message: opts.prefixMessage ? `${opts.prefixMessage}\n\n${msg}` : msg,
      state: { ...nextState, condition: null, pending_question: "condition" },
      quickReplies: makeConditionQuickReplies(mat.material_id, lang),
      priceCard: null,
      listingGuide: null,
      showLeadCta: false,
      intent: opts.intent,
      mode: opts.mode,
      fallbackReason: opts.fallbackReason,
      showFallbackSelector: opts.showFallbackSelector,
    };
  }

  const { card, conversion } = buildPriceCard(
    row,
    nextState.quantity,
    nextState.unit,
    lang,
  );

  // Unit mismatch check (e.g. pieces for kg-priced row or kg for piece-priced mobile phones)
  if (!conversion.ok) {
    if (conversion.errorCode === "invalid_quantity") {
      const msg = getInvalidQuantityMessage(lang);
      return {
        message: opts.prefixMessage ? `${opts.prefixMessage}\n\n${msg}` : msg,
        state: { ...nextState, quantity: null, pending_question: "quantity" },
        quickReplies: [],
        priceCard: null,
        listingGuide: null,
        showLeadCta: false,
        intent: opts.intent,
        mode: opts.mode,
        fallbackReason: opts.fallbackReason,
        showFallbackSelector: opts.showFallbackSelector,
      };
    }
    if (
      conversion.errorCode === "incompatible_unit_piece_to_kg" ||
      conversion.errorCode === "incompatible_unit_mass_to_piece"
    ) {
      const msg = getUnitMismatchMessage(conversion.errorCode, matName, lang);
      return {
        message: opts.prefixMessage ? `${opts.prefixMessage}\n\n${msg}` : msg,
        state: { ...nextState, quantity: null, unit: null, pending_question: "quantity" },
        quickReplies:
          row.unit === "piece"
            ? [{ label: "5 pieces", value: "5 pieces" }, { label: "10 pieces", value: "10 pieces" }]
            : [{ label: "100 kg", value: "100 kg" }, { label: "1 tonne", value: "1 tonne" }],
        priceCard: null,
        listingGuide: null,
        showLeadCta: false,
        intent: opts.intent,
        mode: opts.mode,
        fallbackReason: opts.fallbackReason,
        showFallbackSelector: opts.showFallbackSelector,
      };
    }
  }

  const bandText =
    row.min_price_inr === row.max_price_inr
      ? formatINR(row.min_price_inr)
      : `${formatINR(row.min_price_inr)}–${formatINR(row.max_price_inr)}`;
  const totalText =
    card.total_min_inr !== null && card.total_max_inr !== null
      ? card.total_min_inr === card.total_max_inr
        ? formatINR(card.total_min_inr)
        : `${formatINR(card.total_min_inr)}–${formatINR(card.total_max_inr)}`
      : null;

  // Deterministic summary fallback; when LLM is active, let LLM write ONLY a friendly non-numeric intro while ALL prices/totals live strictly inside the deterministic PriceCard!
  const deterministicSummary = getPriceResultSummary(
    matName,
    card.condition_label,
    bandText,
    row.unit,
    totalText,
    lang,
    isEwaste,
  );
  const llmIntro =
    aiProvider && !opts.skipLlmProse
      ? await generateConversationalReply({
          language: lang,
          scenario: "price_intro",
          userMessage: opts.userMessage,
          materialName: matName,
          conditionLabel: card.condition_label,
          isEwaste,
          forbidNumbers: true,
          preferredProvider: aiProvider,
        })
      : null;
  const summary = llmIntro ?? deterministicSummary;

  const followUps: QuickReply[] =
    lang === "hi"
      ? [
          { label: "कैसे बेचें?", value: "How do I sell my scrap?" },
          { label: "सहायता का अनुरोध करें", value: "Request assistance" },
          ...getRowsForMaterial(mat.material_id)
            .filter((r) => r.condition !== row.condition)
            .map((r) => ({
              label: getConditionLabel(r.condition, lang),
              value: getConditionLabel(r.condition, lang),
            })),
        ]
      : [
          { label: "How to sell", value: "How do I sell my scrap?" },
          { label: "Request assistance", value: "Request assistance" },
          ...getRowsForMaterial(mat.material_id)
            .filter((r) => r.condition !== row.condition)
            .map((r) => ({
              label: getConditionLabel(r.condition, lang),
              value: getConditionLabel(r.condition, lang),
            })),
        ];

  return {
    message: opts.prefixMessage ? `${opts.prefixMessage}\n\n${summary}` : summary,
    state: { ...nextState, pending_question: "none" },
    quickReplies: followUps.slice(0, 4),
    priceCard: card,
    listingGuide: null,
    showLeadCta: true,
    intent: opts.intent,
    mode: opts.mode,
    fallbackReason: opts.fallbackReason,
    showFallbackSelector: opts.showFallbackSelector,
  };
}

export async function processChatRequest(
  req: ChatRequest,
  options?: { forceDeterministic?: boolean },
): Promise<ChatResponse> {
  const state = sanitizeState(req.state, req.language);
  const langOverride = req.language;

  // Direct UI action bypass (e.g. fallback dropdown selection, photo confirmation)
  if (req.action) {
    const lang = langOverride ?? state.language;
    if (req.action.type === "reject_photo") {
      return {
        message:
          lang === "hi"
            ? "कोई बात नहीं! कृपया बताएं आपके पास कौन सी सामग्री है या नीचे दिए विकल्पों में से चुनें:"
            : "No problem! Please tell me what material you have, or pick one below:",
        state: {
          ...state,
          photo_suggested_material_id: null,
          pending_question: "material",
        },
        quickReplies: makeCategoryShortcutReplies(lang),
        priceCard: null,
        listingGuide: null,
        showLeadCta: false,
        intent: "IDENTIFY_MATERIAL",
        mode: "direct_action",
        fallbackReason: null,
        showFallbackSelector: false,
      };
    }

    if (
      req.action.type === "select_material" ||
      req.action.type === "confirm_photo"
    ) {
      const targetId =
        req.action.type === "confirm_photo"
          ? state.photo_suggested_material_id ?? req.action.material_id
          : req.action.material_id;
      if (!targetId || !getMaterialById(targetId)) {
        return {
          message: getUnsupportedMaterialMessage(targetId ?? null, lang),
          state: { ...state, pending_question: "material" },
          quickReplies: makeCategoryShortcutReplies(lang),
          priceCard: null,
          listingGuide: null,
          showLeadCta: false,
          intent: "IDENTIFY_MATERIAL",
          mode: "direct_action",
          fallbackReason: null,
          showFallbackSelector: false,
        };
      }

      const nextState: ConversationState = {
        ...state,
        language: lang,
        material_id: targetId,
        condition:
          req.action.condition ??
          (targetId === state.material_id ? state.condition : null),
        quantity: targetId === state.material_id ? state.quantity : null,
        unit: targetId === state.material_id ? state.unit : null,
        candidate_ids: [],
        photo_suggested_material_id: null,
      };
      return await handleSingleMaterialPricing(nextState, lang, {
        userMessage: req.message,
        intent: "PRICE_QUERY",
        mode: "direct_action",
        fallbackReason: null,
        showFallbackSelector: false,
      });
    }

    if (req.action.type === "select_marketplace" && req.action.marketplace_id) {
      const activeMat = state.material_id
        ? getMaterialById(state.material_id)
        : null;
      const matName = activeMat
        ? getLocalizedMaterialName(activeMat.material_id, activeMat.material_name, lang)
        : null;
      const activeRow =
        activeMat && state.condition
          ? findExactPriceRow(activeMat.material_id, state.condition)
          : null;
      const condLabel = state.condition
        ? getConditionLabel(state.condition, lang)
        : null;
      const qtyText =
        state.quantity !== null ? `${state.quantity} ${state.unit ?? "kg"}` : null;

      const card = buildMarketplaceGuideCard({
        marketplaceId: req.action.marketplace_id as MarketplaceId,
        language: lang,
        materialName: matName,
        tradeName: activeRow?.trade_name ?? null,
        conditionLabel: condLabel,
        quantityText: qtyText,
        isEwaste: activeMat?.category === "e_waste",
      });

      const introMsg =
        lang === "hi"
          ? `यहाँ **${card.marketplace_name}** पर बेचने/लिस्टिंग के सरल कदम और तैयार **कॉपी-पेस्ट ड्राफ्ट** हैं:`
          : `Here are the simple steps to list on **${card.marketplace_name}**, plus a ready-to-paste **listing draft** pre-filled with your material details:`;

      return {
        message: introMsg,
        state: { ...state, language: lang, pending_question: "none" },
        quickReplies:
          lang === "hi"
            ? [
                { label: "अन्य मार्केटप्लेस देखें", value: "How do I sell my scrap?" },
                { label: "सहायता का अनुरोध करें", value: "Request assistance" },
              ]
            : [
                { label: "Compare marketplaces", value: "How do I sell my scrap?" },
                { label: "Request assistance", value: "Request assistance" },
              ],
        priceCard: null,
        listingGuide: card,
        showLeadCta: true,
        intent: "SELLING_GUIDANCE",
        mode: "direct_action",
        fallbackReason: null,
        showFallbackSelector: false,
      };
    }

    if (req.action.type === "select_condition" && req.action.material_id && req.action.condition) {
      const nextState: ConversationState = {
        ...state,
        language: lang,
        material_id: req.action.material_id,
        condition: req.action.condition,
      };
      return await handleSingleMaterialPricing(nextState, lang, {
        userMessage: req.message,
        intent: "PRICE_QUERY",
        mode: "direct_action",
        fallbackReason: null,
        showFallbackSelector: false,
      });
    }
  }

  // Step 1: Extract structured intent & entities (Gemini or honest deterministic fallback)
  let extraction: ExtractionResult;
  let mode: ChatResponse["mode"] = "gemini";
  let fallbackReason: string | null = null;
  let showFallbackSelector = false;

  if (options?.forceDeterministic) {
    extraction = extractDeterministicFallback(
      req.message,
      state.language,
      Boolean(state.material_id),
    );
    mode = "fallback_deterministic";
    fallbackReason = "forced_deterministic";
  } else {
    const geminiResult = await extractWithGemini(req.message, state);
    if (geminiResult.ok) {
      extraction = geminiResult.extraction;
      mode = "gemini";
    } else {
      // Secondary AI fallback: Groq (when GROQ_API_KEY is configured)
      const groqResult = await extractWithGroq(req.message, state);
      if (groqResult.ok) {
        extraction = groqResult.extraction;
        mode = "groq_fallback";
        fallbackReason = `gemini_${geminiResult.reason}`;
      } else {
        extraction = extractDeterministicFallback(
          req.message,
          state.language,
          Boolean(state.material_id),
        );
        mode = "fallback_deterministic";
        fallbackReason = geminiResult.reason;
        showFallbackSelector = true;
      }
    }

    // Defense-in-depth for any AI output (Gemini or Groq): deterministic guardrails for prompt injection, negative qty, unsupported conditions, and Hindi/Hinglish language
    if (mode === "gemini" || mode === "groq_fallback") {
      const detGuard = extractDeterministicFallback(
        req.message,
        state.language,
        Boolean(state.material_id),
      );
      if (detGuard.field_updates.has_price_override_attempt) {
        extraction.field_updates.has_price_override_attempt = true;
      }
      if (detGuard.field_updates.invalid_quantity_detected) {
        extraction.field_updates.invalid_quantity_detected = true;
        extraction.quantity = null;
      }
      if (
        detGuard.field_updates.unsupported_condition_text &&
        !extraction.field_updates.unsupported_condition_text
      ) {
        extraction.field_updates.unsupported_condition_text =
          detGuard.field_updates.unsupported_condition_text;
        extraction.condition = null;
      }
      if (detGuard.language === "hi" && !/\benglish\b/i.test(req.message)) {
        extraction.language = "hi";
      }
      // Guard pending condition answers: if user answered with a condition valid for current material, don't let AI accidentally switch material
      if (state.pending_question === "condition" && state.material_id) {
        const activeRows = getRowsForMaterial(state.material_id);
        const activeConds = activeRows.map((r) => r.condition);
        if (
          detGuard.condition &&
          activeConds.includes(detGuard.condition) &&
          (!detGuard.material_id || detGuard.material_id === state.material_id)
        ) {
          extraction.material_id = state.material_id;
          extraction.condition = detGuard.condition;
          extraction.match_status = "matched";
        }
      }
      // Guard clear FAQ, unsupported material, or ambiguous generic terms if a fallback model returned OTHER/unspecified
      if (
        extraction.intent === "OTHER" &&
        extraction.match_status === "unspecified"
      ) {
        if (detGuard.intent === "FAQ" && detGuard.faq_id) {
          extraction.intent = "FAQ";
          extraction.faq_id = detGuard.faq_id;
        } else if (detGuard.match_status === "unsupported") {
          extraction.intent = detGuard.intent;
          extraction.match_status = "unsupported";
          extraction.material_description = detGuard.material_description;
        } else if (
          detGuard.match_status === "ambiguous" &&
          detGuard.candidate_ids.length > 0
        ) {
          extraction.intent = detGuard.intent;
          extraction.match_status = "ambiguous";
          extraction.candidate_ids = detGuard.candidate_ids;
          extraction.field_updates.wants_mixed_materials =
            detGuard.field_updates.wants_mixed_materials;
        }
      }
    }
  }

  // Merge state deterministically
  const nextState = mergeConversationState(state, extraction);
  const lang = nextState.language;
  const fallbackNotice =
    mode === "fallback_deterministic" && fallbackReason !== "forced_deterministic"
      ? getFallbackNotice(lang)
      : undefined;

  // Step 2: Prompt injection / arbitrary price override guard
  const overridePrefix = extraction.field_updates.has_price_override_attempt
    ? getPriceOverrideRefusalMessage(lang)
    : undefined;
  const prefixParts = [fallbackNotice, overridePrefix].filter(Boolean) as string[];
  const prefixMessage = prefixParts.length > 0 ? prefixParts.join("\n\n") : undefined;

  const aiProvider =
    mode === "gemini" || mode === "groq_fallback" ? mode : null;

  // Step 3: Route non-pricing intents cleanly (bypass price lookup!)
  if (extraction.intent === "GREETING") {
    const greeting = getGreetingTemplate(lang);
    const llmGreeting = aiProvider
      ? await generateConversationalReply({
          language: lang,
          scenario: "greeting",
          userMessage: req.message,
          forbidNumbers: true,
          preferredProvider: aiProvider,
        })
      : null;
    const text = llmGreeting ?? greeting.message;
    return {
      message: prefixMessage ? `${prefixMessage}\n\n${text}` : text,
      state: { ...nextState, pending_question: "none" },
      quickReplies: greeting.quickReplies,
      priceCard: null,
      listingGuide: null,
      showLeadCta: false,
      intent: "GREETING",
      mode,
      fallbackReason,
      showFallbackSelector,
    };
  }

  if (extraction.intent === "SELLING_GUIDANCE") {
    const activeMat = nextState.material_id
      ? getMaterialById(nextState.material_id)
      : null;
    const matLabel = activeMat
      ? getLocalizedMaterialName(activeMat.material_id, activeMat.material_name, lang)
      : null;
    const activeRow =
      activeMat && nextState.condition
        ? findExactPriceRow(activeMat.material_id, nextState.condition)
        : null;
    const condLabel = nextState.condition
      ? getConditionLabel(nextState.condition, lang)
      : null;
    const qtyText =
      nextState.quantity !== null
        ? `${nextState.quantity} ${nextState.unit ?? "kg"}`
        : null;

    // If user already named a specific marketplace (e.g. "How to list on IndiaMART?"), show that tailored procedure + copy draft directly!
    const namedMarketplace = detectMarketplaceFromText(req.message);
    if (namedMarketplace) {
      const card = buildMarketplaceGuideCard({
        marketplaceId: namedMarketplace,
        language: lang,
        materialName: matLabel,
        tradeName: activeRow?.trade_name ?? null,
        conditionLabel: condLabel,
        quantityText: qtyText,
        isEwaste: activeMat?.category === "e_waste",
      });
      const intro =
        lang === "hi"
          ? `यहाँ **${card.marketplace_name}** पर लिस्टिंग के आसान कदम और तैयार **कॉपी-पेस्ट ड्राफ्ट** हैं:`
          : `Here are the simple steps to list on **${card.marketplace_name}**, plus a ready-to-paste **listing draft**:`;
      return {
        message: prefixMessage ? `${prefixMessage}\n\n${intro}` : intro,
        state: { ...nextState, pending_question: "none" },
        quickReplies:
          lang === "hi"
            ? [
                { label: "अन्य मार्केटप्लेस देखें", value: "How do I sell my scrap?" },
                { label: "सहायता का अनुरोध करें", value: "Request assistance" },
              ]
            : [
                { label: "Compare marketplaces", value: "How do I sell my scrap?" },
                { label: "Request assistance", value: "Request assistance" },
              ],
        priceCard: null,
        listingGuide: card,
        showLeadCta: true,
        intent: "SELLING_GUIDANCE",
        mode,
        fallbackReason,
        showFallbackSelector,
      };
    }

    const baseGuideData = getActiveListingGuide();
    const baseGuideCard = getListingGuideCard(lang);
    const baseIntro = getListingGuideIntro(lang);
    const quantityKg = normalizeQuantityToKg(nextState.quantity, nextState.unit);
    const recommendations = recommendMarketplaces({
      category: activeMat?.category ?? null,
      quantityKg,
      language: lang,
    });

    const dynamicGuide = aiProvider
      ? await generateDynamicListingGuide({
          language: lang,
          userMessage: req.message,
          baseGuide: baseGuideData,
          materialName: matLabel,
          conditionLabel: condLabel,
          quantityText: qtyText,
          isEwaste: activeMat?.category === "e_waste",
          preferredProvider: aiProvider,
        })
      : null;

    const guide = {
      title: baseGuideCard.title,
      disclaimer: baseGuideCard.disclaimer,
      steps: dynamicGuide?.steps ?? baseGuideCard.steps,
      recommendations,
    };
    const pickPrompt =
      lang === "hi"
        ? "\n\nनीचे अपने माल और मात्रा के अनुसार सुझाए गए मार्केटप्लेस में से चुनें — मैं उस प्लेटफॉर्म के सरल कदम और तैयार **लिस्टिंग ड्राफ्ट** दिखा दूंगा:"
        : "\n\nPick a marketplace below (matched to your material & lot size) to see simple tailored steps and a **copy-ready listing draft**:";
    const intro = `${dynamicGuide?.intro ?? baseIntro}${pickPrompt}`;

    return {
      message: prefixMessage ? `${prefixMessage}\n\n${intro}` : intro,
      state: { ...nextState, pending_question: "none" },
      quickReplies: recommendations.map((r) => ({
        label: r.recommended ? `★ ${r.name}` : r.name,
        value: `__marketplace__:${r.id}`,
      })),
      priceCard: null,
      listingGuide: guide,
      showLeadCta: true,
      intent: "SELLING_GUIDANCE",
      mode,
      fallbackReason,
      showFallbackSelector,
    };
  }

  if (extraction.intent === "LEAD_CAPTURE") {
    const msg =
      lang === "hi"
        ? "नीचे दिए बटन से **सहायता अनुरोध फॉर्म** खोलें। आपकी चुनी हुई सामग्री और मात्रा पहले से भरी मिलेगी। *(यह केवल डेमो प्रोटोटाइप है, आधिकारिक Recykal कॉल-बैक नहीं।)*"
        : "Use the button below to open the **Request Assistance** demo form — your confirmed material and quantity will be prefilled. *(Demo prototype only, not official Recykal outreach.)*";
    return {
      message: prefixMessage ? `${prefixMessage}\n\n${msg}` : msg,
      state: { ...nextState, pending_question: "none" },
      quickReplies:
        lang === "hi"
          ? [{ label: "कैसे बेचें?", value: "How do I sell my scrap?" }]
          : [{ label: "How to sell", value: "How do I sell my scrap?" }],
      priceCard: null,
      listingGuide: null,
      showLeadCta: true,
      intent: "LEAD_CAPTURE",
      mode,
      fallbackReason,
      showFallbackSelector,
    };
  }

  if (extraction.intent === "FAQ") {
    const faqId = extraction.faq_id ?? matchFaqDeterministic(req.message) ?? "pickup";
    const activeFaqs = getActiveFaqs();
    const dynamicFaqText = aiProvider
      ? await generateDynamicFaqReply({
          language: lang,
          userMessage: req.message,
          faqs: activeFaqs,
          preferredProvider: aiProvider,
        })
      : null;

    if (dynamicFaqText) {
      const quickReplies =
        lang === "hi"
          ? [
              { label: "कैसे बेचें?", value: "How do I sell my scrap?" },
              { label: "भाव जांचें", value: "What is the price of dry baled cardboard?" },
            ]
          : [
              { label: "How to sell?", value: "How do I sell my scrap?" },
              { label: "Check a price", value: "What is the price of dry baled cardboard?" },
            ];
      return {
        message: prefixMessage
          ? `${prefixMessage}\n\n${dynamicFaqText}`
          : dynamicFaqText,
        state: { ...nextState, pending_question: "none" },
        quickReplies,
        priceCard: null,
        listingGuide: null,
        showLeadCta: /\b(pickup|collect|paid|payment)\b|पिकअप|भुगतान/i.test(req.message),
        intent: "FAQ",
        mode,
        fallbackReason,
        showFallbackSelector,
      };
    }

    // Handle combined pickup + payment FAQ cleanly when user asks both (deterministic fallback)
    const asksBoth =
      /\b(collect|pickup|pick up)\b|पिकअप|लेने/i.test(req.message) &&
      /\b(paid|payment|pay|when)\b|भुगतान|पैसे|पेमेंट/i.test(req.message);
    if (asksBoth) {
      const pickup = getFaqResponse("pickup", lang);
      const payment = getFaqResponse("payment", lang);
      if (pickup && payment) {
        const combined = `**${lang === "hi" ? "पिकअप:" : "Pickup:"}** ${pickup.message}\n\n**${lang === "hi" ? "भुगतान:" : "Payment:"}** ${payment.message}`;
        return {
          message: prefixMessage ? `${prefixMessage}\n\n${combined}` : combined,
          state: { ...nextState, pending_question: "none" },
          quickReplies: payment.quickReplies,
          priceCard: null,
          listingGuide: null,
          showLeadCta: true,
          intent: "FAQ",
          mode,
          fallbackReason,
          showFallbackSelector,
        };
      }
    }

    const faqResp = getFaqResponse(faqId, lang);
    if (faqResp) {
      return {
        message: prefixMessage ? `${prefixMessage}\n\n${faqResp.message}` : faqResp.message,
        state: { ...nextState, pending_question: "none" },
        quickReplies: faqResp.quickReplies,
        priceCard: null,
        listingGuide: null,
        showLeadCta: false,
        intent: "FAQ",
        mode,
        fallbackReason,
        showFallbackSelector,
      };
    }
  }

  // Step 4: Unsupported material -> explicit refusal, NO invented price
  if (extraction.match_status === "unsupported") {
    const fallbackMsg = getUnsupportedMaterialMessage(extraction.material_description, lang);
    const llmMsg = aiProvider
      ? await generateConversationalReply({
          language: lang,
          scenario: "unsupported_material",
          userMessage: req.message,
          unsupportedText: extraction.material_description,
          forbidNumbers: true,
          preferredProvider: aiProvider,
        })
      : null;
    // Keep explicit "not listed" phrasing guaranteed even if LLM responds conversationally
    const msg =
      llmMsg && /not listed|not in our|not covered|नहीं है|उपलब्ध नहीं/i.test(llmMsg)
        ? llmMsg
        : fallbackMsg;
    return {
      message: prefixMessage ? `${prefixMessage}\n\n${msg}` : msg,
      state: {
        ...nextState,
        material_id: null,
        condition: null,
        pending_question: "material",
      },
      quickReplies: makeCategoryShortcutReplies(lang),
      priceCard: null,
      listingGuide: null,
      showLeadCta: false,
      intent: extraction.intent,
      mode,
      fallbackReason,
      showFallbackSelector,
    };
  }

  // Step 5: Ambiguous or mixed materials -> ask ONE short clarifying question
  if (
    extraction.match_status === "ambiguous" &&
    extraction.candidate_ids.length > 0 &&
    !extraction.material_id
  ) {
    const isMixed = Boolean(extraction.field_updates.wants_mixed_materials);
    const fallbackMsg = getAmbiguousMaterialMessage(isMixed, lang);
    const candidateNames = extraction.candidate_ids
      .map((id) => getMaterialById(id)?.material_name)
      .filter((n): n is string => Boolean(n));
    const llmMsg = aiProvider
      ? await generateConversationalReply({
          language: lang,
          scenario: isMixed ? "mixed_materials" : "ambiguous_material",
          userMessage: req.message,
          options: candidateNames,
          forbidNumbers: true,
          preferredProvider: aiProvider,
        })
      : null;
    const msg = llmMsg ?? fallbackMsg;
    return {
      message: prefixMessage ? `${prefixMessage}\n\n${msg}` : msg,
      state: {
        ...nextState,
        pending_question: isMixed ? "mixed_pick_first" : "material",
      },
      quickReplies: makeMaterialQuickReplies(extraction.candidate_ids, lang),
      priceCard: null,
      listingGuide: null,
      showLeadCta: false,
      intent: extraction.intent,
      mode,
      fallbackReason,
      showFallbackSelector,
    };
  }

  // Step 6: Price override attempt even if no material matched yet
  if (extraction.field_updates.has_price_override_attempt && !nextState.material_id) {
    return {
      message: prefixMessage ?? getPriceOverrideRefusalMessage(lang),
      state: { ...nextState, pending_question: "material" },
      quickReplies: makeCategoryShortcutReplies(lang),
      priceCard: null,
      listingGuide: null,
      showLeadCta: false,
      intent: "PRICE_QUERY",
      mode,
      fallbackReason,
      showFallbackSelector,
    };
  }

  // Step 7: Active material pricing & validation
  if (nextState.material_id) {
    return await handleSingleMaterialPricing(nextState, lang, {
      userMessage: req.message,
      unsupportedConditionText: extraction.field_updates.unsupported_condition_text,
      invalidQuantity: extraction.field_updates.invalid_quantity_detected,
      prefixMessage,
      intent: extraction.intent,
      mode,
      fallbackReason,
      showFallbackSelector,
      skipLlmProse: Boolean(extraction.field_updates.has_price_override_attempt),
    });
  }

  // Step 8: Unspecified / OTHER -> polite guidance with category chips
  const fallbackMsg =
    lang === "hi"
      ? `मैं **${getMaterialCatalog().length}** आम रीसाइक्लेबल सामग्रियों के संकेतात्मक सैंपल भाव और बेचने की तैयारी के कदम बता सकता हूँ। कृपया सामग्री का नाम बताएं (जैसे सूखा गत्ता, PET बोतल, लोहा, या कॉपर वायर):`
      : `I can help check indicative sample prices across **${getMaterialCatalog().length}** recyclable materials and guide you on how to sell. Tell me which scrap material you have (e.g., cardboard, PET bottles, iron scrap, or copper wire):`;
  const llmOther = aiProvider
    ? await generateConversationalReply({
        language: lang,
        scenario: "other",
        userMessage: req.message,
        forbidNumbers: true,
        preferredProvider: aiProvider,
      })
    : null;
  const finalOther = llmOther ?? fallbackMsg;
  return {
    message: prefixMessage ? `${prefixMessage}\n\n${finalOther}` : finalOther,
    state: { ...nextState, pending_question: "material" },
    quickReplies: makeCategoryShortcutReplies(lang),
    priceCard: null,
    listingGuide: null,
    showLeadCta: false,
    intent: extraction.intent,
    mode,
    fallbackReason,
    showFallbackSelector,
  };
}

