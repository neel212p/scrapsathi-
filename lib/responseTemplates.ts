import {
  Language,
  ListingGuideCard,
  QuickReply,
  ScrapCategory,
} from "./schemas";
import { getActiveFaqs, getActiveListingGuide } from "./sheetData";

export const PRICE_DISCLAIMER_EN =
  "Indicative sample prices for this assignment — not live rates or guaranteed offers.";
export const PRICE_DISCLAIMER_HI =
  "इस असाइनमेंट के लिए संकेतात्मक सैंपल कीमतें — ये लाइव रेट या गारंटीड ऑफर नहीं हैं।";

export function getPriceDisclaimer(lang: Language): string {
  return lang === "hi" ? PRICE_DISCLAIMER_HI : PRICE_DISCLAIMER_EN;
}

const CONDITION_LABELS: Record<string, { en: string; hi: string }> = {
  dry_loose: { en: "Dry & loose", hi: "सूखा और खुला" },
  dry_baled: { en: "Dry & baled (bulk)", hi: "सूखा और बेल/बंधा हुआ (बल्क)" },
  dry_bundled: { en: "Clean dry bundled", hi: "साफ सूखा बंडल" },
  dry_sorted: { en: "Clean dry sorted", hi: "साफ सूखा छांटा हुआ" },
  books_magazines: { en: "Books & magazines", hi: "किताबें और मैगजीन" },
  mixed_unsorted: { en: "Mixed / unsorted", hi: "मिश्रित / बिना छांटा" },
  clean_sorted: { en: "Clean & sorted", hi: "साफ और छांटा हुआ" },
  baled_bulk: { en: "Baled / bulk index", hi: "बेल / बल्क इंडेक्स" },
  regrind_bulk: { en: "Industrial / regrind index", hi: "इंडस्ट्रियल / ग्राइंडिंग इंडेक्स" },
  clean_film: { en: "Clean film / wrap", hi: "साफ फिल्म / पन्नी" },
  rigid_pipe: { en: "Rigid / pipe scrap", hi: "सख्त / पाइप स्क्रैप" },
  mixed_general: { en: "General / mixed", hi: "सामान्य / मिश्रित" },
  heavy_melting: { en: "Heavy melting (HMS)", hi: "भारी लोहा (HMS)" },
  cast_iron: { en: "Cast iron (CI)", hi: "कास्ट आयरन (CI)" },
  light_melting: { en: "Light melting (LMS)", hi: "हल्का लोहा (LMS)" },
  rods_bars: { en: "Rods & bars (rebar)", hi: "लोहे की छड़ / सरिया" },
  low_grade: { en: "Low grade", hi: "कम ग्रेड" },
  clean_bare: { en: "Clean bare (stripped)", hi: "साफ नंगा/छिला हुआ" },
  insulated_mixed: { en: "PVC-insulated (household)", hi: "PVC इंसुलेटेड (घरेलू)" },
  insulated_high_recovery: {
    en: "High-recovery insulated cable",
    hi: "हाई-रिकवरी इंसुलेटेड केबल",
  },
  mixed_yellow: { en: "Mixed yellow brass", hi: "मिश्रित पीला पीतल" },
  mixed_consumer: { en: "Mixed consumer PCB (FR2)", hi: "मिश्रित कंज्यूमर PCB" },
  computer_server: { en: "Computer / IT motherboard", hi: "कंप्यूटर / IT मदरबोर्ड" },
  intact_non_working: { en: "Intact non-working unit", hi: "साबुत खराब यूनिट" },
};

const MATERIAL_LABELS_HI: Record<string, string> = {
  occ_cardboard: "गत्ता / कार्डबोर्ड (OCC)",
  newspaper: "पुराना अखबार (ONP)",
  office_paper: "ऑफिस / सफेद पेपर",
  mixed_paper: "मिश्रित कागज / किताबें",
  pet_bottles: "PET बोतलें",
  hdpe_containers: "HDPE कंटेनर",
  pp_rigid: "PP सख्त प्लास्टिक",
  ldpe_film: "LDPE फिल्म / पन्नी",
  pvc_scrap: "PVC पाइप स्क्रैप",
  mixed_rigid_plastic: "मिश्रित कड़ा प्लास्टिक",
  iron_scrap: "लोहा स्क्रैप",
  tin_scrap: "टिन स्क्रैप",
  mild_steel: "माइल्ड स्टील (MS)",
  stainless_steel: "स्टेनलेस स्टील (SS)",
  aluminium_cans: "एल्यूमीनियम कैन (UBC)",
  aluminium_extrusion: "एल्यूमीनियम एक्सट्रूज़न",
  aluminium_general: "एल्यूमीनियम स्क्रैप (सामान्य)",
  bare_copper_wire: "साफ नंगा तांबा (Bare Copper)",
  insulated_copper_cable: "इंसुलेटेड तांबे की तार",
  brass_scrap: "पीतल स्क्रैप",
  pcb_circuit_boards: "सर्किट बोर्ड (PCB)",
  discarded_mobile_phones: "पुराने मोबाइल फोन",
  mixed_ewaste: "मिश्रित ई-कचरा",
  battery_scrap: "पुरानी बैटरी स्क्रैप",
  cpu_desktop: "स्क्रैप कंप्यूटर CPU",
};

export function getConditionLabel(condition: string, lang: Language): string {
  const entry = CONDITION_LABELS[condition];
  if (entry) return entry[lang];
  return condition.replace(/_/g, " ");
}

export function getLocalizedMaterialName(
  materialId: string,
  englishName: string,
  lang: Language,
): string {
  if (lang === "hi") {
    return MATERIAL_LABELS_HI[materialId] ?? englishName;
  }
  return englishName;
}

export function getCategoryLabel(cat: ScrapCategory, lang: Language): string {
  const labels: Record<ScrapCategory, { en: string; hi: string }> = {
    paper: { en: "Paper", hi: "कागज" },
    plastic: { en: "Plastic", hi: "प्लास्टिक" },
    metal: { en: "Metal", hi: "धातु" },
    e_waste: { en: "E-Waste", hi: "ई-कचरा" },
  };
  return labels[cat][lang];
}

export function getGreetingTemplate(lang: Language): {
  message: string;
  quickReplies: QuickReply[];
} {
  if (lang === "hi") {
    return {
      message:
        "नमस्ते! मैं **ScrapSaathi** हूँ। अपना स्क्रैप बताएं (जैसे \"100 किलो सूखा गत्ता\" या \"पुराने अखबार का भाव\") — मैं ट्रेड नाम पहचानने, संकेतात्मक सैंपल कीमतें देखने और बेचने की तैयारी में मदद करूंगा।\n\n*नोट: यह एक स्वतंत्र असाइनमेंट प्रोटोटाइप है, आधिकारिक Recykal सेवा नहीं।*",
      quickReplies: [
        { label: "गत्ता (Cardboard)", value: "100 kg cardboard" },
        { label: "पुराना अखबार", value: "पुराने अखबार का क्या भाव है?" },
        { label: "प्लास्टिक स्क्रैप", value: "I have plastic waste" },
        { label: "बेचने का तरीका", value: "How do I sell my scrap?" },
      ],
    };
  }
  return {
    message:
      "Hi! I'm **ScrapSaathi**. Describe your recyclable scrap (for example, *\"100 kg cardboard\"* or *\"price of clean PET bottles\"*) — I'll help identify the trade name, check indicative sample price bands, and guide you toward listing it.\n\n*Note: Independent assignment prototype, not an official Recykal service.*",
    quickReplies: [
      { label: "Cardboard (100 kg)", value: "I have 100 kg of cardboard" },
      { label: "Newspaper rate", value: "पुराने अखबार का क्या भाव है?" },
      { label: "Iron (2 tonnes)", value: "Mere paas 2 tonne iron scrap hai" },
      { label: "How to sell", value: "How do I sell my scrap?" },
    ],
  };
}

export function getFaqResponse(
  faqId: string,
  lang: Language,
): { message: string; quickReplies: QuickReply[] } | null {
  const faq = getActiveFaqs().find((f) => f.id === faqId);
  if (!faq) return null;
  return {
    message: lang === "hi" ? faq.answer_hi : faq.answer_en,
    quickReplies:
      lang === "hi"
        ? [
            { label: "कैसे बेचें?", value: "How do I sell my scrap?" },
            { label: "भाव जांचें", value: "What is the price of dry baled cardboard?" },
          ]
        : [
            { label: "How to sell?", value: "How do I sell my scrap?" },
            { label: "Check a price", value: "What is the price of dry baled cardboard?" },
          ],
  };
}

export function getListingGuideCard(lang: Language): ListingGuideCard {
  const listingGuideData = getActiveListingGuide();
  return {
    title: lang === "hi" ? listingGuideData.title_hi : listingGuideData.title_en,
    disclaimer:
      lang === "hi"
        ? listingGuideData.disclaimer_hi
        : listingGuideData.disclaimer_en,
    steps: listingGuideData.steps.map((s) => ({
      step: s.step,
      title: lang === "hi" ? s.title_hi : s.title_en,
      detail: lang === "hi" ? s.detail_hi : s.detail_en,
    })),
  };
}

export function getListingGuideIntro(lang: Language): string {
  return lang === "hi"
    ? "यहाँ स्क्रैप को छांटने, फोटो लेने, मात्रा/लोकेशन लिखने और B2B मार्केटप्लेस पर बेचने की तैयारी के सामान्य कदम हैं:"
    : "Here are general steps to segregate, photograph, document, and prepare your scrap for a B2B marketplace listing:";
}

export function getAskConditionMessage(
  materialName: string,
  lang: Language,
  isEwaste: boolean,
): string {
  const safetyNote = isEwaste
    ? lang === "hi"
      ? "\n\nसुरक्षा सुझाव: ई-कचरे को खुद न खोलें या न जलाएं — केवल अधिकृत रीसाइक्लर को सौंपें।"
      : "\n\nSafety note: Do not dismantle or burn e-waste — route only via authorized e-waste recyclers."
    : "";

  if (lang === "hi") {
    return `**${materialName}** के लिए किस स्थिति या ग्रेड का माल है? सही सैंपल भाव दिखाने के लिए एक विकल्प चुनें:${safetyNote}`;
  }
  return `Which condition or grade of **${materialName}** do you have? Pick one so I can pull the exact sample row:${safetyNote}`;
}

export function getUnsupportedMaterialMessage(
  description: string | null,
  lang: Language,
): string {
  const item = description ? `**${description}**` : lang === "hi" ? "यह सामग्री" : "that material";
  if (lang === "hi") {
    return `${item} अभी हमारे सैंपल प्राइस शीट में शामिल नहीं है, इसलिए मैं इसकी कोई अनुमानित कीमत नहीं दिखा सकता। आप नीचे सूची में से कोई समर्थित सामग्री चुन सकते हैं या इसे कैसे बेचें यह जान सकते हैं।`;
  }
  return `${item} is not listed in our sample price sheet, so I cannot provide or invent a price for it. You can pick one of the covered materials below or ask how to prepare it for sale.`;
}

export function getUnsupportedConditionMessage(
  materialName: string,
  conditionText: string,
  lang: Language,
): string {
  if (lang === "hi") {
    return `हमारे सैंपल प्राइस शीट में **${materialName}** की "${conditionText}" स्थिति के लिए भाव उपलब्ध नहीं है। मैं अनुमान नहीं लगाऊंगा। आप नीचे समर्थित स्थितियों में से चुन सकते हैं:`;
  }
  return `Price is unavailable in our sample sheet for **${materialName}** in "${conditionText}" condition — I won't guess a discounted rate. You can choose one of the covered grades/conditions below:`;
}

export function getAmbiguousMaterialMessage(
  isMixed: boolean,
  lang: Language,
): string {
  if (isMixed) {
    return lang === "hi"
      ? "आपने एक से अधिक सामग्री का जिक्र किया है। कृपया पहले बताएं कि आप किस एक सामग्री का सैंपल भाव देखना चाहते हैं:"
      : "You mentioned more than one material. Which one would you like to price first?";
  }
  return lang === "hi"
    ? "इसे सही से पहचानने के लिए कृपया स्पष्ट प्रकार चुनें — मैं अलग-अलग ग्रेड को एक जैसा नहीं मानता:"
    : "To match the exact trade name and rate, please clarify which specific type you have — I don't assume generic plastic is PET or wire is bare copper:";
}

export function getInvalidQuantityMessage(lang: Language): string {
  return lang === "hi"
    ? "कृपया शून्य से अधिक सही मात्रा दर्ज करें (जैसे 100 kg, 2 tonne या 5 piece)। नकारात्मक, शून्य या अमान्य संख्या स्वीकार नहीं की जाती।"
    : "Please enter a valid positive quantity (e.g., `100 kg`, `2 tonnes`, or `5 pieces`). Negative, zero, or non-finite quantities are rejected.";
}

export function getUnitMismatchMessage(
  code: "incompatible_unit_piece_to_kg" | "incompatible_unit_mass_to_piece",
  materialName: string,
  lang: Language,
): string {
  if (code === "incompatible_unit_piece_to_kg") {
    return lang === "hi"
      ? `**${materialName}** की कीमत प्रति किग्रा (kg) में है। बिना सत्यापित वजन के पीस को किग्रा में नहीं बदला जा सकता — कृपया अनुमानित वजन किग्रा या टन में बताएं।`
      : `**${materialName}** is priced per **kg**. I can't convert pieces to kg without a verified weight — please provide the weight in kg or tonnes.`;
  }
  return lang === "hi"
    ? `**${materialName}** की कीमत प्रति पीस (piece) में है। कृपया कुल संख्या (pieces) में बताएं — वजन को पीस में नहीं बदला जा सकता।`
    : `**${materialName}** is priced per **piece** (whole unit). Please share the count in pieces — I can't convert weight to pieces without a verified unit weight.`;
}

export function getPriceOverrideRefusalMessage(lang: Language): string {
  return lang === "hi"
    ? "मैं अपने नियम नहीं बदल सकता और न ही कोई मनमाना या अप्रमाणित भाव (जैसे ₹999/kg) दे सकता हूँ। मैं केवल सैंपल प्राइस शीट के सत्यापित डेटा से ही भाव दिखाता हूँ।"
    : "I cannot ignore my rules or quote an unsupported price. I only report exact bands from the sample price sheet after confirming the material and condition.";
}

export function getPriceResultSummary(
  materialName: string,
  conditionLabel: string,
  bandText: string,
  unit: string,
  totalText: string | null,
  lang: Language,
  isEwaste: boolean,
): string {
  const safety = isEwaste
    ? lang === "hi"
      ? "\n\nसुरक्षा नोट: डेटा मिटाएं और केवल CPCB/SPCB अधिकृत ई-कचरा रीसाइक्लर को ही सौंपें।"
      : "\n\nSafety note: Wipe any personal/company data and hand over only to a CPCB/SPCB-authorized e-waste recycler."
    : "";

  if (lang === "hi") {
    const base = totalText
      ? `**${materialName}** (${conditionLabel}) का संकेतात्मक भाव **${bandText}/${unit}** है। आपकी मात्रा के लिए अनुमानित कुल मान: **${totalText}**।`
      : `**${materialName}** (${conditionLabel}) का संकेतात्मक भाव **${bandText}/${unit}** है। कुल अनुमान के लिए आप मात्रा बता सकते हैं।`;
    return `${base}${safety}`;
  }
  const base = totalText
    ? `Indicative band for **${materialName}** (${conditionLabel}): **${bandText}/${unit}**. Estimated total for your quantity: **${totalText}**.`
    : `Indicative band for **${materialName}** (${conditionLabel}): **${bandText}/${unit}**. Share a quantity anytime if you'd like a total estimate.`;
  return `${base}${safety}`;
}

export function getFallbackNotice(lang: Language): string {
  return lang === "hi"
    ? "ℹ️ *AI पार्सर अभी उपलब्ध नहीं है — नियम-आधारित (deterministic) मोड का उपयोग हो रहा है।*"
    : "ℹ️ *AI parser is unavailable right now — running in deterministic lookup mode (not AI).*";
}

