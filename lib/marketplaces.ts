import { Language, ListingGuideCard, ScrapCategory } from "./schemas";

export type MarketplaceId =
  | "recykal"
  | "indiamart"
  | "scrapo"
  | "local_aggregator"
  | "ewaste_authorized";

export interface MarketplaceMeta {
  id: MarketplaceId;
  name: string;
  url: string;
  best_for_en: string;
  best_for_hi: string;
  steps_en: Array<{ step: number; title: string; detail: string }>;
  steps_hi: Array<{ step: number; title: string; detail: string }>;
  disclaimer_en: string;
  disclaimer_hi: string;
}

export const MARKETPLACES: MarketplaceMeta[] = [
  {
    id: "recykal",
    name: "Recykal.Market",
    url: "https://recykal.market",
    best_for_en: "Sorted B2B lots — register first; facilitates buyer matching & collection",
    best_for_hi: "छांटे हुए B2B लॉट — पहले रजिस्टर करें; खरीदार मिलान और संग्रह की सुविधा",
    steps_en: [
      {
        step: 1,
        title: "Prepare your listing inside ScrapSaathi",
        detail:
          "Use 'Create Listing' to enter your material, grade/condition, quantity, packaging, city, and pickup access, then click Copy Listing Details.",
      },
      {
        step: 2,
        title: "Register as a Seller on Recykal.Market",
        detail:
          "Open recykal.market and complete seller registration (name, company, phone, material category, and GST details if applicable).",
      },
      {
        step: 3,
        title: "Complete business verification",
        detail:
          "You may need to complete business/compliance verification before creating material listings on the marketplace.",
      },
      {
        step: 4,
        title: "Submit your material details through Recykal's process",
        detail:
          "Paste your copied listing details along with 3–5 clear photos showing lot volume and material quality.",
      },
      {
        step: 5,
        title: "Buyer matching, collection & payment terms",
        detail:
          "Recykal.Market facilitates buyer matching and collection; confirm weighing, GST/invoices, and payout terms per the platform deal.",
      },
    ],
    steps_hi: [
      {
        step: 1,
        title: "ScrapSaathi में लिस्टिंग विवरण तैयार करें",
        detail:
          "'Create Listing' से सामग्री, ग्रेड, मात्रा, पैकेजिंग, शहर और पिकअप विवरण भरें, फिर Copy Listing Details पर क्लिक करें।",
      },
      {
        step: 2,
        title: "Recykal.Market पर सेलर के रूप में रजिस्टर करें",
        detail:
          "recykal.market खोलें और नाम, कंपनी, फोन, सामग्री श्रेणी और (लागू हो तो) GST जानकारी के साथ रजिस्टर करें।",
      },
      {
        step: 3,
        title: "बिजनेस वेरिफिकेशन पूरा करें",
        detail:
          "मार्केटप्लेस पर लिस्टिंग बनाने से पहले बिजनेस/अनुपालन वेरिफिकेशन पूरा करना पड़ सकता है।",
      },
      {
        step: 4,
        title: "Recykal की प्रक्रिया से सामग्री विवरण जमा करें",
        detail:
          "कॉपी किया गया विवरण और माल की मात्रा व गुणवत्ता की 3–5 साफ फोटो जोड़ें।",
      },
      {
        step: 5,
        title: "खरीदार मिलान, संग्रह और भुगतान शर्तें",
        detail:
          "Recykal.Market खरीदार मिलान और संग्रह की सुविधा देता है; तौल, GST/बिल और भुगतान शर्तों की पुष्टि करें।",
      },
    ],
    disclaimer_en:
      "Recykal states that sellers register before creating listings and the marketplace facilitates buyer matching & collection. ScrapSaathi does not publish directly to Recykal — this is an independent prototype.",
    disclaimer_hi:
      "Recykal के अनुसार सेलर लिस्टिंग से पहले रजिस्टर करते हैं और मार्केटप्लेस खरीदार मिलान व संग्रह की सुविधा देता है। ScrapSaathi सीधे Recykal पर पब्लिश नहीं करता — यह एक स्वतंत्र प्रोटोटाइप है।",
  },
  {
    id: "indiamart",
    name: "IndiaMART",
    url: "https://www.indiamart.com",
    best_for_en: "Wide pan-India B2B inquiries from traders, mills & factories",
    best_for_hi: "पूरे भारत के ट्रेडर्स, मिलों और फैक्ट्रियों से B2B पूछताछ",
    steps_en: [
      {
        step: 1,
        title: "Create a free seller profile",
        detail:
          "Sign up on IndiaMART with your business/shop name, mobile number, city, and GST details if available.",
      },
      {
        step: 2,
        title: "Add product using the trade name",
        detail:
          "Title your listing with the standard scrap trade name (e.g., 'Baled OCC Cardboard Scrap' instead of 'waste boxes').",
      },
      {
        step: 3,
        title: "Upload clear lot photos & specs",
        detail:
          "Add 3–5 real photos, grade/moisture notes, packaging type (loose/baled), and minimum order quantity (MOQ).",
      },
      {
        step: 4,
        title: "Set unit & indicative asking range",
        detail:
          "Choose INR/kg or INR/piece clearly, note whether GST and freight are extra, and list your dispatch location.",
      },
      {
        step: 5,
        title: "Screen buyer inquiries safely",
        detail:
          "Compare multiple buyer quotes, verify buyer location/reputation, and agree on weighing & payment terms before loading.",
      },
    ],
    steps_hi: [
      {
        step: 1,
        title: "फ्री सेलर प्रोफाइल बनाएं",
        detail:
          "IndiaMART पर अपने बिजनेस/दुकान के नाम, मोबाइल नंबर, शहर और उपलब्ध हो तो GST विवरण के साथ साइन अप करें।",
      },
      {
        step: 2,
        title: "मानक ट्रेड नाम से लिस्टिंग जोड़ें",
        detail:
          "सामान्य शब्दों की जगह मानक नाम लिखें (जैसे 'Baled OCC Cardboard Scrap')।",
      },
      {
        step: 3,
        title: "साफ फोटो और स्पेसिफिकेशन अपलोड करें",
        detail:
          "3–5 असली फोटो, ग्रेड/नमी की जानकारी, पैकेजिंग (खुला/बेल) और न्यूनतम मात्रा (MOQ) जोड़ें।",
      },
      {
        step: 4,
        title: "यूनिट और अनुमानित भाव बताएं",
        detail:
          "INR/kg या INR/piece साफ लिखें, GST व परिवहन खर्च अलग है या शामिल, यह स्पष्ट करें।",
      },
      {
        step: 5,
        title: "खरीदार पूछताछ की सुरक्षित जांच करें",
        detail:
          "कई कोटेशन की तुलना करें, खरीदार की विश्वसनीयता जांचें और लोडिंग से पहले तौल व भुगतान शर्तें तय करें।",
      },
    ],
    disclaimer_en:
      "General listing guide based on public B2B directory patterns — check IndiaMART directly for current fees, policies & requirements.",
    disclaimer_hi:
      "सार्वजनिक B2B डायरेक्टरी पैटर्न पर आधारित सामान्य मार्गदर्शन — वर्तमान शुल्क व नियमों के लिए सीधे IndiaMART देखें।",
  },
  {
    id: "scrapo",
    name: "Scrapo",
    url: "https://scrapo.com",
    best_for_en: "Bulk sorted plastic polymers (PET, HDPE, PP, LDPE, PVC)",
    best_for_hi: "बल्क छांटे हुए प्लास्टिक पॉलिमर (PET, HDPE, PP, LDPE, PVC)",
    steps_en: [
      {
        step: 1,
        title: "Identify exact polymer & form",
        detail:
          "Label clearly whether your lot is PET, HDPE, PP, LDPE, or PVC and its form (bales, flakes, regrind, film, or rigid).",
      },
      {
        step: 2,
        title: "Document purity, color & moisture",
        detail:
          "Note color mix (clear/natural/mixed), washed vs. unwashed status, and any labels or contamination.",
      },
      {
        step: 3,
        title: "Post an offer on the marketplace",
        detail:
          "Upload clear photos, bale/bag count, total available tonnage/kg, and loading city.",
      },
      {
        step: 4,
        title: "Specify pickup/dispatch terms",
        detail:
          "State Ex-Works (buyer pickup) or delivered basis, packing weight per bale, and recurring monthly supply if any.",
      },
      {
        step: 5,
        title: "Confirm sample check & settlement",
        detail:
          "Bulk polymer buyers often request a small sample check before finalizing grade, dispatch, and payment terms.",
      },
    ],
    steps_hi: [
      {
        step: 1,
        title: "सटीक प्लास्टिक प्रकार व रूप पहचानें",
        detail:
          "स्पष्ट लिखें कि माल PET, HDPE, PP, LDPE या PVC है और किस रूप में है (बेल, फ्लेक्स, ग्राइंडिंग, फिल्म)।",
      },
      {
        step: 2,
        title: "शुद्धता, रंग और नमी नोट करें",
        detail:
          "रंग (साफ/प्राकृतिक/मिश्रित), धुला या बिना धुला और लेबल/अशुद्धि की जानकारी दें।",
      },
      {
        step: 3,
        title: "मार्केटप्लेस पर ऑफर पोस्ट करें",
        detail:
          "साफ फोटो, बेल/बोरी संख्या, कुल वजन (kg/tonne) और लोडिंग शहर जोड़ें।",
      },
      {
        step: 4,
        title: "पिकअप और डिस्पैच शर्तें बताएं",
        detail:
          "Ex-Works (खरीदार पिकअप) या डिलीवर्ड आधार, प्रति बेल वजन और नियमित सप्लाई (यदि हो) बताएं।",
      },
      {
        step: 5,
        title: "सैंपल जांच और भुगतान पुष्टि करें",
        detail:
          "बल्क खरीदार अक्सर अंतिम ग्रेड और भुगतान से पहले छोटे सैंपल की जांच मांगते हैं।",
      },
    ],
    disclaimer_en:
      "General polymer-marketplace listing guidance — verify current account, shipping & verification terms directly on Scrapo.",
    disclaimer_hi:
      "सामान्य प्लास्टिक मार्केटप्लेस मार्गदर्शन — वर्तमान नियम और शर्तों के लिए सीधे Scrapo देखें।",
  },
  {
    id: "local_aggregator",
    name: "Local Aggregator / Doorstep (e.g., The Kabadiwala, Reuze)",
    url: "https://www.thekabadiwala.com/scrap-rates",
    best_for_en: "Small shop, office or household lots (under ~50 kg)",
    best_for_hi: "छोटी दुकान, ऑफिस या घरेलू लॉट (~50 किग्रा से कम)",
    steps_en: [
      {
        step: 1,
        title: "Bundle & keep material dry",
        detail:
          "Tie newspapers and flatten cardboard boxes; empty and rinse plastic bottles; separate iron from brass/copper.",
      },
      {
        step: 2,
        title: "Check if your city/pin code is covered",
        detail:
          "Open a local doorstep pickup service app/website or call a nearby aggregator to confirm service availability in your area.",
      },
      {
        step: 3,
        title: "Share photos & approximate weight",
        detail:
          "Send 2–3 photos and a rough estimate (e.g., 25 kg cardboard, 10 kg newspaper) to confirm pickup feasibility.",
      },
      {
        step: 4,
        title: "Verify digital weighing & rate card",
        detail:
          "Ask to weigh each category separately on a digital scale and confirm the day's rate before handover.",
      },
      {
        step: 5,
        title: "Take receipt & confirm payment",
        detail:
          "Confirm UPI/cash/bank payment on the spot and keep a basic weighing receipt for your records.",
      },
    ],
    steps_hi: [
      {
        step: 1,
        title: "सामान को सूखा व बंडल में रखें",
        detail:
          "अखबार बांधकर रखें, गत्ते के डिब्बे चपटे करें, प्लास्टिक बोतलें खाली कर अलग रखें और लोहा/तांबा अलग रखें।",
      },
      {
        step: 2,
        title: "अपने शहर/पिन कोड की उपलब्धता जांचें",
        detail:
          "स्थानीय पिकअप ऐप/वेबसाइट या नजदीकी एग्रीगेटर से अपने क्षेत्र में सेवा की पुष्टि करें।",
      },
      {
        step: 3,
        title: "फोटो और अनुमानित वजन भेजें",
        detail:
          "2–3 फोटो और अनुमानित वजन (जैसे 25 kg गत्ता, 10 kg अखबार) साझा करें।",
      },
      {
        step: 4,
        title: "डिजिटल तौल और रेट जांचें",
        detail:
          "हर श्रेणी को डिजिटल कांटे पर अलग-अलग तुलवाएं और सौंपने से पहले उस दिन का भाव तय करें।",
      },
      {
        step: 5,
        title: "रसीद और भुगतान की पुष्टि करें",
        detail:
          "UPI/नकद/बैंक भुगतान की पुष्टि करें और रिकॉर्ड के लिए तौल रसीद लें।",
      },
    ],
    disclaimer_en:
      "General doorstep-pickup guidance — availability, minimum weight & rates vary by city and collector.",
    disclaimer_hi:
      "सामान्य डोरस्टेप पिकअप मार्गदर्शन — उपलब्धता, न्यूनतम वजन और भाव शहर व कबाड़ी के अनुसार बदलते हैं।",
  },
  {
    id: "ewaste_authorized",
    name: "CPCB/SPCB-Authorized E-Waste Recycler",
    url: "https://eprewastecpcb.in",
    best_for_en: "Safe & legal disposal of PCBs, phones, batteries & IT scrap",
    best_for_hi: "PCB, मोबाइल, बैटरी और IT ई-कचरे का सुरक्षित व कानूनी निपटान",
    steps_en: [
      {
        step: 1,
        title: "Keep devices intact — do NOT dismantle or burn",
        detail:
          "Never break circuit boards, burn wires, or puncture lithium/lead-acid batteries. Store them dry away from heat.",
      },
      {
        step: 2,
        title: "Wipe all personal or business data",
        detail:
          "Factory-reset phones/laptops and remove or securely erase hard drives/storage before handover.",
      },
      {
        step: 3,
        title: "Inventory quantities accurately",
        detail:
          "Count whole units (pieces) for phones/CPUs and estimate weight (kg) for loose circuit boards or mixed e-waste.",
      },
      {
        step: 4,
        title: "Verify CPCB/SPCB authorization",
        detail:
          "Confirm the recycler or collection center holds valid e-waste recycling authorization before scheduling pickup.",
      },
      {
        step: 5,
        title: "Collect handover & recycling certificate",
        detail:
          "For offices/factories/bulk generators, request a signed manifest or Form/recycling certificate for compliance.",
      },
    ],
    steps_hi: [
      {
        step: 1,
        title: "डिवाइस साबुत रखें — न खोलें, न जलाएं",
        detail:
          "सर्किट बोर्ड न तोड़ें, तार न जलाएं और लिथियम/एसिड बैटरी को पंचर न करें। इन्हें गर्मी व नमी से दूर रखें।",
      },
      {
        step: 2,
        title: "सभी निजी व बिजनेस डेटा मिटाएं",
        detail:
          "सौंपने से पहले फोन/लैपटॉप फैक्ट्री रीसेट करें और हार्ड ड्राइव से डेटा सुरक्षित रूप से हटा दें।",
      },
      {
        step: 3,
        title: "मात्रा की सही सूची बनाएं",
        detail:
          "मोबाइल/CPU के लिए पीस संख्या (pieces) और PCB/मिक्स ई-कचरे के लिए वजन (kg) नोट करें।",
      },
      {
        step: 4,
        title: "CPCB/SPCB अनुमति की पुष्टि करें",
        detail:
          "पिकअप तय करने से पहले जांचें कि रीसाइक्लर के पास वैध ई-कचरा प्राधिकरण है।",
      },
      {
        step: 5,
        title: "हैंडओवर रसीद और सर्टिफिकेट लें",
        detail:
          "ऑफिस/फैक्ट्री या बल्क जनरेटर को अनुपालन के लिए हस्ताक्षरित रसीद या रीसाइक्लिंग सर्टिफिकेट लेना चाहिए।",
      },
    ],
    disclaimer_en:
      "Safety & compliance guidance only — verify recycler authorization directly on CPCB/SPCB portals before handover.",
    disclaimer_hi:
      "सुरक्षा व अनुपालन मार्गदर्शन — सौंपने से पहले CPCB/SPCB पोर्टल पर रीसाइक्लर के प्राधिकरण की पुष्टि करें।",
  },
];

export interface MarketplaceRecommendation {
  id: MarketplaceId;
  name: string;
  badge: string;
  reason: string;
  recommended: boolean;
}

export function normalizeQuantityToKg(
  quantity: number | null,
  unit: "kg" | "tonne" | "piece" | null,
): number | null {
  if (quantity === null || !Number.isFinite(quantity) || quantity <= 0) {
    return null;
  }
  if (unit === "tonne") return quantity * 1000;
  if (unit === "kg" || unit === null) return quantity;
  return null; // piece count isn't mass
}

export function recommendMarketplaces(params: {
  category: ScrapCategory | null;
  quantityKg: number | null;
  language: Language;
}): MarketplaceRecommendation[] {
  const { category, quantityKg, language } = params;
  const isHi = language === "hi";
  const isSmallLot = quantityKg !== null && quantityKg < 50;
  const isBulkLot = quantityKg !== null && quantityKg >= 500;
  const isEwaste = category === "e_waste";
  const isPlastic = category === "plastic";

  const recIds = new Set<MarketplaceId>();
  if (isEwaste) {
    recIds.add("ewaste_authorized");
    if (!isSmallLot) recIds.add("recykal");
  } else if (isSmallLot) {
    recIds.add("local_aggregator");
  } else if (isPlastic && isBulkLot) {
    recIds.add("scrapo");
    recIds.add("recykal");
  } else if (isBulkLot) {
    recIds.add("recykal");
    recIds.add("indiamart");
  } else if (isPlastic) {
    recIds.add("scrapo");
    recIds.add("indiamart");
  } else {
    recIds.add("recykal");
    recIds.add("indiamart");
  }

  const candidates = isEwaste
    ? MARKETPLACES.filter((m) => m.id !== "scrapo")
    : isPlastic
      ? MARKETPLACES.filter((m) => m.id !== "ewaste_authorized")
      : MARKETPLACES.filter((m) => m.id !== "scrapo" && m.id !== "ewaste_authorized");

  return candidates
    .map((m) => ({
      id: m.id,
      name: m.name,
      recommended: recIds.has(m.id),
      badge: recIds.has(m.id)
        ? isHi
          ? "सर्वोत्तम विकल्प"
          : "Best Fit"
        : isHi
          ? "विकल्प"
          : "Option",
      reason: isHi ? m.best_for_hi : m.best_for_en,
    }))
    .sort((a, b) => {
      if (isEwaste) {
        if (a.id === "ewaste_authorized") return -1;
        if (b.id === "ewaste_authorized") return 1;
      }
      return Number(b.recommended) - Number(a.recommended);
    });
}

export function detectMarketplaceFromText(text: string): MarketplaceId | null {
  const lower = text.toLowerCase();
  if (/\brecykal\b/.test(lower)) return "recykal";
  if (/\bindiamart\b|\bindia\s*mart\b/.test(lower)) return "indiamart";
  if (/\bscrapo\b/.test(lower)) return "scrapo";
  if (/\b(kabadiwala|reuze|local\s*aggregator|doorstep|local\s*collector)\b/.test(lower)) {
    return "local_aggregator";
  }
  if (/\b(cpcb|spcb|authorized\s*(?:e-?waste)?\s*recycler|e-?waste\s*recycler)\b/.test(lower)) {
    return "ewaste_authorized";
  }
  return null;
}

export function buildListingDraft(params: {
  materialName: string | null;
  tradeName: string | null;
  conditionLabel: string | null;
  quantityText: string | null;
  marketplaceName: string;
  isEwaste: boolean;
  language: Language;
}): string {
  const matLine = params.tradeName
    ? `${params.materialName ?? "Scrap"} (${params.tradeName})`
    : params.materialName ?? "[Add material / trade name]";
  const gradeLine = params.conditionLabel ?? "[Add grade / condition, e.g., Dry & Loose]";
  const qtyLine = params.quantityText ?? "[Add quantity in kg / tonnes / pieces]";

  if (params.language === "hi") {
    return [
      `लिस्टिंग ड्राफ्ट (${params.marketplaceName})`,
      `सामग्री: ${matLine}`,
      `ग्रेड / स्थिति: ${gradeLine}`,
      `मात्रा: ${qtyLine}`,
      `शहर / पिन कोड: [अपना शहर और पिन कोड लिखें]`,
      `स्टोरेज / पिकअप: [अंदर/बाहर, टेम्पो/ट्रक पहुंच]`,
      `फोटो: [3–5 साफ फोटो संलग्न करें]`,
      ...(params.isEwaste
        ? [`अनुपालन नोट: डेटा मिटाया गया, साबुत यूनिट — केवल अधिकृत ई-कचरा रीसाइक्लर के लिए`]
        : []),
    ].join("\n");
  }

  return [
    `Listing Draft (${params.marketplaceName})`,
    `Material: ${matLine}`,
    `Grade / Condition: ${gradeLine}`,
    `Quantity: ${qtyLine}`,
    `City / Pin Code: [Add your city & pin code]`,
    `Storage / Pickup: [Indoor/outdoor, tempo/truck access]`,
    `Photos: [Attach 3–5 clear photos]`,
    ...(params.isEwaste
      ? [`Compliance Note: Data wiped, intact units — authorized e-waste recyclers only`]
      : []),
  ].join("\n");
}

export function buildMarketplaceGuideCard(params: {
  marketplaceId: MarketplaceId;
  language: Language;
  materialName: string | null;
  tradeName: string | null;
  conditionLabel: string | null;
  quantityText: string | null;
  isEwaste: boolean;
}): ListingGuideCard {
  const meta =
    MARKETPLACES.find((m) => m.id === params.marketplaceId) ?? MARKETPLACES[0];
  const isHi = params.language === "hi";
  return {
    title: isHi
      ? `${meta.name} पर लिस्टिंग के आसान कदम`
      : `How to List on ${meta.name}`,
    disclaimer: isHi ? meta.disclaimer_hi : meta.disclaimer_en,
    steps: isHi ? meta.steps_hi : meta.steps_en,
    marketplace_id: meta.id,
    marketplace_name: meta.name,
    marketplace_url: meta.url,
    listing_draft: buildListingDraft({
      materialName: params.materialName,
      tradeName: params.tradeName,
      conditionLabel: params.conditionLabel,
      quantityText: params.quantityText,
      marketplaceName: meta.name,
      isEwaste: params.isEwaste,
      language: params.language,
    }),
  };
}
