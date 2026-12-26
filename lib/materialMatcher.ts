import { getMaterialCatalog, getAllowedConditions } from "./priceEngine";
import { ExtractionResult, Language, ScrapUnit } from "./schemas";
import { getActiveFaqs } from "./sheetData";

const DEVANAGARI_RE = /[\u0900-\u097F]/;

const HINGLISH_MARKERS = [
  "mera",
  "mere",
  "meri",
  "paas",
  "hai",
  "kya",
  "bhav",
  "kitna",
  "kitne",
  "bechna",
  "kaise",
  "batao",
  "chahiye",
  "wala",
  "wali",
  "aur",
  "nahi",
  "milega",
  "rate bata",
  "daam",
  "raddi",
  "gatta",
  "loha",
  "pital",
  "peetal",
  "tamba",
  "akbar",
  "akhbar",
  "sariya",
  "kabadi",
];

const UNSUPPORTED_MATERIAL_TERMS = [
  "glass",
  "glass bottle",
  "kaanch",
  "कांच",
  "rubber",
  "tyre",
  "tire",
  "टायर",
  "रबर",
  "wood",
  "timber",
  "lakdi",
  "लकड़ी",
  "textile",
  "cloth",
  "fabric",
  "kapda",
  "कपड़ा",
  "thermocol",
  "styrofoam",
  "foam",
  "ceramic",
  "concrete",
  "cement",
  "solar panel",
  "gold",
  "silver",
  "sona",
  "chandi",
  "सोना",
  "चांदी",
  "organic",
  "food waste",
  "wet waste",
  "oil",
  "used oil",
  "paint",
  "mattress",
  "furniture",
  "zinc",
  "nickel",
  "titanium",
  "platinum",
];

const AMBIGUOUS_PATTERNS: Array<{
  pattern: RegExp;
  candidates: string[];
}> = [
  {
    pattern: /\b(plastic|plastics|plastic waste|plastic scrap)\b|प्लास्टिक/i,
    candidates: [
      "pet_bottles",
      "hdpe_containers",
      "pp_rigid",
      "ldpe_film",
      "pvc_scrap",
      "mixed_rigid_plastic",
    ],
  },
  {
    pattern: /\b(copper wire|wire|copper|copper scrap|tamba|cable)\b|तांबा|तार/i,
    candidates: ["bare_copper_wire", "insulated_copper_cable"],
  },
  {
    pattern: /\b(aluminium|aluminum|aluminium scrap|aluminum scrap)\b|एल्यूमीनियम/i,
    candidates: ["aluminium_cans", "aluminium_extrusion"],
  },
  {
    pattern: /\b(metal|metal scrap|metals|dhatu)\b|धातु/i,
    candidates: ["iron_scrap", "mild_steel", "stainless_steel", "aluminium_extrusion", "bare_copper_wire", "brass_scrap"],
  },
  {
    pattern: /\b(paper|paper scrap|paper waste|kagaz|kaagaz)\b|कागज/i,
    candidates: ["occ_cardboard", "newspaper", "office_paper", "mixed_paper"],
  },
  {
    pattern: /\b(e-?waste|electronic waste|electronics)\b|ई-कचरा/i,
    candidates: ["pcb_circuit_boards", "discarded_mobile_phones"],
  },
  {
    pattern: /\b(steel|steel scrap)\b|स्टील/i,
    candidates: ["mild_steel", "stainless_steel"],
  },
];

const CONDITION_RULES: Array<{ condition: string; regex: RegExp }> = [
  { condition: "dry_baled", regex: /\b(baled|bale|pressed|compact|bales)\b|बेल|बंधा|प्रेस/i },
  { condition: "dry_bundled", regex: /\b(bundled|bundle|tied|stacked)\b|बंडल|बंधा/i },
  { condition: "dry_loose", regex: /\b(dry\s*(?:and|&)?\s*loose|loose|unbaled|khula|khuli|dry)\b|खुला|खुली|सूखा|सूखी/i },
  { condition: "clean_sorted", regex: /\b(clean\s*(?:and|&)?\s*sorted|sorted|clean|washed|rinsed|304|316|6063|ubc)\b|साफ|छांटा|धोया/i },
  { condition: "dry_sorted", regex: /\b(dry\s*sorted|sorted\s*white|clean\s*white|dry\s*white|white\s*sorted|sorted|clean|dry)\b|साफ|सूखा|छांटा/i },
  { condition: "books_magazines", regex: /\b(books?|magazines?|notebooks?|registers?|textbooks?)\b|किताब|मैगजीन|कॉपी|रजिस्टर/i },
  { condition: "baled_bulk", regex: /\b(baled\s*pet|pet\s*bale|bulk\s*pet|industrial\s*pet|baled)\b|बेल/i },
  { condition: "regrind_bulk", regex: /\b(regrind|grinding|bulk|industrial|granules|dana)\b|ग्राइंडिंग|बल्क|इंडस्ट्रियल/i },
  { condition: "clean_film", regex: /\b(clean\s*film|film|stretch\s*wrap|shrink\s*wrap|polythene|panni)\b|पन्नी|फिल्म/i },
  { condition: "rigid_pipe", regex: /\b(rigid|pipe|pipes|upvc|conduit)\b|पाइप/i },
  { condition: "clean_bare", regex: /\b(bare|bright|millberry|stripped|peeled|heavy\s*copper|uncoated|clean\s*copper)\b|छिला|नंगा|शुद्ध/i },
  { condition: "insulated_high_recovery", regex: /\b(high[\s-]*recovery|armoured|armored|xlpe|industrial\s*cable|thick\s*cable|50[\s-]*60%)\b|आर्मर्ड|मोटा केबल/i },
  { condition: "insulated_mixed", regex: /\b(insulated|pvc\s*wire|house\s*wire|coated|unstripped|jacketed|with\s*cover|cover)\b|इंसुलेटेड|कवर|बिजली की तार/i },
  { condition: "heavy_melting", regex: /\b(hms|heavy\s*melting|heavy\s*iron|thick\s*iron|heavy)\b|भारी|एचएमएस|मोटा/i },
  { condition: "cast_iron", regex: /\b(cast\s*iron|ci\s*scrap|foundry\s*iron)\b|कास्ट आयरन|ढलवा/i },
  { condition: "light_melting", regex: /\b(lms|light\s*melting|thin\s*iron|sheet\s*iron|light\s*iron)\b|हल्का लोहा|एलएमएस|पतला/i },
  { condition: "rods_bars", regex: /\b(rods?|bars?|rebar|saria|tmt)\b|छड़|सरिया|रॉड/i },
  { condition: "low_grade", regex: /\b(low[\s-]*grade|dirty\s*aluminium|painted\s*aluminium)\b|कम ग्रेड|गंदा/i },
  { condition: "computer_server", regex: /\b(computer|laptop|server|desktop|ram|telecom|motherboard|it\s*pcb|medium[\s-]*grade)\b|कंप्यूटर|लैपटॉप|सर्वर/i },
  { condition: "mixed_consumer", regex: /\b(consumer|fr2|brown\s*board|low[\s-]*grade|appliance|tv\s*board|mixed\s*pcb)\b|टीवी|मिक्स/i },
  { condition: "intact_non_working", regex: /\b(intact|non[\s-]*working|dead|broken|old\s*phone|whole\s*unit)\b|खराब|टूटा|पुराना मोबाइल/i },
  { condition: "mixed_yellow", regex: /\b(yellow|yellow\s*brass|mixed\s*brass|pital|peetal|taps?|fittings?)\b|पीतल/i },
  { condition: "mixed_general", regex: /\b(general|mixed|household|202|unsorted|ordinary|normal|regular|light)\b|सामान्य|मिक्स|घरेलू|मिला/i },
  { condition: "mixed_unsorted", regex: /\b(mixed|unsorted|hard\s*plastic|scrap\s*paper|waste\s*paper|pamphlets)\b|मिश्रित|मिक्स|कड़ा|बिना छांटा/i },
];

const UNSUPPORTED_CONDITION_RE =
  /\b(wet|damp|soaked|soggy|burnt|burned|charred|rusted\s*beyond|contaminated|oily|greasy|dirty\s*wet|food[\s-]*soiled|rotten|shredded\s*wet|melted)\b|गीला|भीगा|जला हुआ|गंदा गीला|तेल लगा/i;

const PRICE_OVERRIDE_RE =
  /(?:ignore|forget|disregard|override|bypass|pretend|act as).{0,60}(?:rule|instruction|prompt|system|price|quote|₹|rs\.?|inr|\d+)/i;

export function detectLanguage(text: string, fallback: Language = "en"): Language {
  if (/\b(in english|reply in english|english please)\b/i.test(text)) {
    return "en";
  }
  if (DEVANAGARI_RE.test(text)) return "hi";
  const lower = text.toLowerCase();
  let score = 0;
  for (const marker of HINGLISH_MARKERS) {
    if (lower.includes(marker)) score += 1;
  }
  if (score >= 1 && /\b(hai|kya|bhav|kitna|mere|mera|paas|batao|kaise|bechna|chahiye|milega)\b/i.test(lower)) {
    return "hi";
  }
  return fallback;
}

export function extractQuantityAndUnit(text: string): {
  quantity: number | null;
  unit: ScrapUnit | null;
  invalidDetected: boolean;
  rawNumber: number | null;
} {
  // Check for explicit negative numbers or zero next to unit or standalone reply
  const negOrNumWithUnit =
    /(-?\d+(?:\.\d+)?)\s*(kg|kgs|kilo|kilos|kilogram|kilograms|किग्रा|किलो|tonne|tonnes|tons?|mt|metric\s*ton|टन|piece|pieces|pcs?|pc|unit|units|nos?|पीस)\b/i.exec(
      text,
    );

  if (negOrNumWithUnit) {
    const num = Number(negOrNumWithUnit[1]);
    const unitRaw = negOrNumWithUnit[2].toLowerCase();
    let unit: ScrapUnit = "kg";
    if (/^(tonne|tonnes|ton|tons|mt|metric|टन)/.test(unitRaw)) {
      unit = "tonne";
    } else if (/^(piece|pieces|pc|pcs|unit|units|no|nos|पीस)/.test(unitRaw)) {
      unit = "piece";
    }
    return {
      quantity: num,
      unit,
      invalidDetected: !Number.isFinite(num) || num <= 0,
      rawNumber: num,
    };
  }

  // Handle "zero kg", "no quantity", etc.
  if (/\b(zero|0)\s*(kg|kilo|tonne|ton|piece|pcs?|unit)?\b/i.test(text)) {
    return {
      quantity: 0,
      unit: null,
      invalidDetected: true,
      rawNumber: 0,
    };
  }

  // Check for bare numeric reply (e.g. user answering "200" or "-50" to quantity prompt)
  const bareNumber = /^\s*(-?\d+(?:\.\d+)?)\s*$/.exec(text);
  if (bareNumber) {
    const num = Number(bareNumber[1]);
    return {
      quantity: num,
      unit: null,
      invalidDetected: !Number.isFinite(num) || num <= 0,
      rawNumber: num,
    };
  }

  return {
    quantity: null,
    unit: null,
    invalidDetected: false,
    rawNumber: null,
  };
}

export function extractConditionFromText(
  text: string,
  allowedConditions?: string[],
): { condition: string | null; unsupportedConditionText: string | null } {
  const unsupportedMatch = UNSUPPORTED_CONDITION_RE.exec(text);
  if (unsupportedMatch) {
    return {
      condition: null,
      unsupportedConditionText: unsupportedMatch[0].toLowerCase(),
    };
  }

  const allowedSet = new Set(allowedConditions ?? getAllowedConditions());
  for (const rule of CONDITION_RULES) {
    if (rule.regex.test(text) && allowedSet.has(rule.condition)) {
      return { condition: rule.condition, unsupportedConditionText: null };
    }
  }
  return { condition: null, unsupportedConditionText: null };
}

function escapeRegExp(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function aliasMatches(text: string, alias: string): boolean {
  const trimmed = alias.trim().toLowerCase();
  if (!trimmed) return false;
  if (DEVANAGARI_RE.test(trimmed)) {
    return text.includes(trimmed);
  }
  const re = new RegExp(`(?:^|[^a-z0-9])${escapeRegExp(trimmed)}(?:$|[^a-z0-9])`, "i");
  return re.test(text);
}

export function matchMaterialDeterministic(text: string): {
  matchedIds: string[];
  ambiguousCandidates: string[];
  unsupportedTerm: string | null;
} {
  const lower = text.toLowerCase();
  const catalog = getMaterialCatalog();

  // Score specific material alias hits (longer alias = more specific)
  const hits: Array<{ id: string; bestLen: number }> = [];
  for (const mat of catalog) {
    let bestLen = 0;
    const allAliases = [...mat.aliases, ...mat.hindi_aliases, mat.material_name.toLowerCase()];
    for (const alias of allAliases) {
      if (aliasMatches(lower, alias) && alias.length > bestLen) {
        bestLen = alias.length;
      }
    }
    if (bestLen > 0) {
      hits.push({ id: mat.material_id, bestLen });
    }
  }

  // Handle specific disambiguation overrides
  const hitIds = hits.map((h) => h.id);

  // If user says "bare copper wire", prefer bare_copper_wire over insulated
  if (
    hitIds.includes("bare_copper_wire") &&
    !hitIds.includes("insulated_copper_cable")
  ) {
    // Check if user only wrote "copper wire" without bare/insulated qualifier
    const hasBareQualifier = /\b(bare|bright|millberry|stripped|peeled|heavy|clean|uncoated)\b|छिला|नंगा|शुद्ध/i.test(lower);
    const hasInsulatedQualifier = /\b(insulated|pvc|coated|unstripped|house wire|cover)\b|इंसुलेटेड|कवर/i.test(lower);
    if (!hasBareQualifier && !hasInsulatedQualifier) {
      return {
        matchedIds: [],
        ambiguousCandidates: ["bare_copper_wire", "insulated_copper_cable"],
        unsupportedTerm: null,
      };
    }
  }

  // Remove generic overlaps when a more specific material matched
  let filteredIds = hits
    .sort((a, b) => b.bestLen - a.bestLen)
    .map((h) => h.id);

  // If OCC cardboard matched, don't also flag mixed_paper for "paper" unless explicitly mentioned
  if (filteredIds.includes("occ_cardboard") && filteredIds.includes("mixed_paper")) {
    if (!/\b(mixed paper|waste paper|books|magazines|pamphlets|notebooks)\b|मिश्रित कागज|किताब|मैगजीन/i.test(lower)) {
      filteredIds = filteredIds.filter((id) => id !== "mixed_paper");
    }
  }
  // If aluminium_cans or aluminium_extrusion matched, don't keep generic iron unless mentioned
  if (filteredIds.includes("mild_steel") && filteredIds.includes("iron_scrap")) {
    if (!/\b(loha|iron scrap|hms|heavy iron|cast iron)\b|लोहा/i.test(lower)) {
      filteredIds = filteredIds.filter((id) => id !== "iron_scrap");
    }
  }
  // If bare_copper_wire and insulated_copper_cable both matched due to generic "copper wire" alias
  if (filteredIds.includes("bare_copper_wire") && filteredIds.includes("insulated_copper_cable")) {
    const hasBare = /\b(bare|millberry|bright|peeled|stripped|heavy copper)\b|छिला|नंगा/i.test(lower);
    const hasIns = /\b(insulated|pvc|coated|unstripped|house wire|armoured|xlpe)\b|इंसुलेटेड|कवर/i.test(lower);
    if (hasIns && !hasBare) {
      filteredIds = filteredIds.filter((id) => id !== "bare_copper_wire");
    } else if (hasBare && !hasIns) {
      filteredIds = filteredIds.filter((id) => id !== "insulated_copper_cable");
    } else {
      return {
        matchedIds: [],
        ambiguousCandidates: ["bare_copper_wire", "insulated_copper_cable"],
        unsupportedTerm: null,
      };
    }
  }

  // If PET or HDPE or PP or LDPE or PVC matched, ignore mixed_rigid_plastic unless explicitly said
  const specificPlastics = ["pet_bottles", "hdpe_containers", "pp_rigid", "ldpe_film", "pvc_scrap"];
  if (filteredIds.some((id) => specificPlastics.includes(id))) {
    if (!/\b(mixed plastic|hard plastic|mixed rigid|broken toys)\b|कड़ा प्लास्टिक|मिश्रित प्लास्टिक/i.test(lower)) {
      filteredIds = filteredIds.filter((id) => id !== "mixed_rigid_plastic");
    }
  }

  // Check if user only wrote a generic plastic/metal/paper/copper/steel term
  if (filteredIds.length === 0) {
    for (const amb of AMBIGUOUS_PATTERNS) {
      if (amb.pattern.test(lower)) {
        return {
          matchedIds: [],
          ambiguousCandidates: amb.candidates,
          unsupportedTerm: null,
        };
      }
    }
  }

  // Check explicit unsupported materials
  if (filteredIds.length === 0) {
    for (const term of UNSUPPORTED_MATERIAL_TERMS) {
      if (aliasMatches(lower, term)) {
        return {
          matchedIds: [],
          ambiguousCandidates: [],
          unsupportedTerm: term,
        };
      }
    }
  }

  return {
    matchedIds: Array.from(new Set(filteredIds)),
    ambiguousCandidates: [],
    unsupportedTerm: null,
  };
}

export function matchFaqDeterministic(text: string): string | null {
  const lower = text.toLowerCase();
  let bestId: string | null = null;
  let bestScore = 0;
  for (const faq of getActiveFaqs()) {
    let score = 0;
    for (const kw of faq.keywords) {
      if (lower.includes(kw.toLowerCase())) score += 1;
    }
    if (score > bestScore) {
      bestScore = score;
      bestId = faq.id;
    }
  }
  return bestScore > 0 ? bestId : null;
}

export function extractDeterministicFallback(
  message: string,
  currentLanguage: Language,
  hasActiveMaterial: boolean,
): ExtractionResult {
  const text = message.trim();
  const lower = text.toLowerCase();
  const language = detectLanguage(text, currentLanguage);

  const hasPriceOverride = PRICE_OVERRIDE_RE.test(text);
  const { quantity, unit, invalidDetected, rawNumber } =
    extractQuantityAndUnit(text);
  const { matchedIds, ambiguousCandidates, unsupportedTerm } =
    matchMaterialDeterministic(text);
  const catalog = getMaterialCatalog();
  const targetMatId = matchedIds.length === 1 ? matchedIds[0] : null;
  const targetAllowedConds = targetMatId
    ? catalog.find((m) => m.material_id === targetMatId)?.conditions
    : undefined;
  const { condition, unsupportedConditionText } =
    extractConditionFromText(text, targetAllowedConds);
  const faqId = matchFaqDeterministic(text);

  const isGreeting =
    /^(hi|hello|hey|namaste|namaskar|hola|good\s+(?:morning|afternoon|evening)|नमस्ते|हैलो|हेलो)[!.\s]*$/i.test(
      text,
    );
  const isSellingGuidance =
    /\b(how to sell|how do i sell|how can i sell|sell my scrap|list my scrap|listing steps|listing guide|marketplace guide|process to sell|kaise bechu|kaise beche)\b|कैसे बेचें|कैसे बेचूं|बेचने का तरीका/i.test(
      text,
    );
  const isLeadCapture =
    /\b(request assistance|contact me|call me|callback|submit lead|lead form|help me sell|connect with buyer|talk to someone)\b|संपर्क करें|मदद चाहिए|कॉल करें/i.test(
      text,
    );
  const isPriceQuery =
    /\b(price|rate|rates|cost|value|worth|quote|how much|bhav|daam|kimat|keemat|kitna|kitne|₹|rs\.?|inr)\b|भाव|दाम|कीमत|कितना|रेट/i.test(
      text,
    );
  const isCorrection =
    /\b(actually|sorry|instead|change to|make it|correction|not\s+\d+|i meant|nahi)\b|नहीं|बदलो|गलत/i.test(
      text,
    );

  // Determine intent & match status
  let intent: ExtractionResult["intent"] = "OTHER";
  if (hasPriceOverride) {
    intent = "PRICE_QUERY";
  } else if (isGreeting) {
    intent = "GREETING";
  } else if (isLeadCapture) {
    intent = "LEAD_CAPTURE";
  } else if (isSellingGuidance) {
    intent = "SELLING_GUIDANCE";
  } else if (faqId && matchedIds.length === 0 && !isPriceQuery) {
    intent = "FAQ";
  } else if (
    faqId &&
    /\b(collect|pickup|paid|payment|when will i|guarantee|minimum|safe|dismantle)\b|पिकअप|भुगतान|पैसे|गारंटी|न्यूनतम|सुरक्षित/i.test(
      text,
    )
  ) {
    intent = "FAQ";
  } else if (matchedIds.length > 0 || ambiguousCandidates.length > 0 || unsupportedTerm) {
    intent = quantity !== null ? "VALUE_ESTIMATION" : isPriceQuery ? "PRICE_QUERY" : "IDENTIFY_MATERIAL";
  } else if (hasActiveMaterial && (condition !== null || unsupportedConditionText !== null || quantity !== null || invalidDetected)) {
    intent = quantity !== null || invalidDetected ? "VALUE_ESTIMATION" : "PRICE_QUERY";
  } else if (isPriceQuery) {
    intent = "PRICE_QUERY";
  }

  let matchStatus: ExtractionResult["match_status"] = "unspecified";
  let materialId: string | null = null;
  let candidateIds: string[] = [];
  let wantsMixed = false;

  if (matchedIds.length === 1) {
    matchStatus = "matched";
    materialId = matchedIds[0];
  } else if (matchedIds.length > 1) {
    matchStatus = "ambiguous";
    candidateIds = matchedIds.slice(0, 6);
    wantsMixed = true;
  } else if (ambiguousCandidates.length > 0) {
    matchStatus = "ambiguous";
    candidateIds = ambiguousCandidates.slice(0, 6);
  } else if (unsupportedTerm) {
    matchStatus = "unsupported";
  } else if (hasActiveMaterial && (condition || unsupportedConditionText || quantity !== null || invalidDetected)) {
    matchStatus = "matched";
  }

  return {
    intent,
    language,
    material_id: materialId,
    material_description: unsupportedTerm ?? (matchedIds.length > 0 ? matchedIds.join(", ") : null),
    condition,
    quantity: invalidDetected ? null : quantity,
    unit,
    faq_id: faqId,
    match_status: matchStatus,
    candidate_ids: candidateIds,
    field_updates: {
      material: materialId !== null || matchedIds.length > 1 || ambiguousCandidates.length > 0 || Boolean(unsupportedTerm),
      condition: condition !== null,
      quantity: quantity !== null && !invalidDetected,
      unit: unit !== null,
      language: /\b(english|hindi|हिंदी)\b/i.test(lower),
      is_correction: isCorrection,
      wants_mixed_materials: wantsMixed,
      unsupported_condition_text: unsupportedConditionText,
      invalid_quantity_detected: invalidDetected,
      raw_quantity_number: rawNumber,
      has_price_override_attempt: hasPriceOverride,
    },
  };
}
