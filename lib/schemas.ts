import { z } from "zod";

export const LanguageSchema = z.enum(["en", "hi"]);
export type Language = z.infer<typeof LanguageSchema>;

export const IndicLangCodeSchema = z.enum([
  "en-IN",
  "hi-IN",
  "mr-IN",
  "gu-IN",
  "ta-IN",
  "te-IN",
  "bn-IN",
  "kn-IN",
  "ml-IN",
  "pa-IN",
  "od-IN",
]);
export type IndicLangCode = z.infer<typeof IndicLangCodeSchema>;

export const IntentSchema = z.enum([
  "IDENTIFY_MATERIAL",
  "PRICE_QUERY",
  "VALUE_ESTIMATION",
  "SELLING_GUIDANCE",
  "FAQ",
  "LEAD_CAPTURE",
  "GREETING",
  "OTHER",
]);
export type Intent = z.infer<typeof IntentSchema>;

export const UnitSchema = z.enum(["kg", "tonne", "piece"]);
export type ScrapUnit = z.infer<typeof UnitSchema>;

export const MatchStatusSchema = z.enum([
  "matched",
  "ambiguous",
  "unsupported",
  "unspecified",
]);
export type MatchStatus = z.infer<typeof MatchStatusSchema>;

export const PendingQuestionSchema = z.enum([
  "none",
  "material",
  "condition",
  "quantity",
  "mixed_pick_first",
  "confirm_photo_material",
]);
export type PendingQuestion = z.infer<typeof PendingQuestionSchema>;

export const CategorySchema = z.enum(["paper", "plastic", "metal", "e_waste"]);
export type ScrapCategory = z.infer<typeof CategorySchema>;

export const PriceRowSchema = z
  .object({
    row_id: z.string().min(1),
    material_id: z.string().min(1),
    material_name: z.string().min(1),
    category: CategorySchema,
    trade_name: z.string().min(1),
    aliases: z.array(z.string().min(1)).min(1),
    hindi_aliases: z.array(z.string().min(1)).min(1),
    grade: z.string().min(1),
    condition: z.string().min(1),
    unit: z.enum(["kg", "piece"]),
    min_price_inr: z.number().finite().nonnegative(),
    max_price_inr: z.number().finite().nonnegative(),
    source_url: z.union([z.string().url(), z.literal("")]),
    source_date: z.string(),
    accessed_date: z.union([z.string().regex(/^\d{4}-\d{2}-\d{2}$/), z.literal("")]),
    geography: z.string(),
    notes: z.string(),
  })
  .refine((row) => row.min_price_inr <= row.max_price_inr, {
    message: "min_price_inr must be <= max_price_inr",
  });
export type PriceRow = z.infer<typeof PriceRowSchema>;

export const ConversationStateSchema = z.object({
  language: LanguageSchema.default("en"),
  material_id: z.string().nullable().default(null),
  condition: z.string().nullable().default(null),
  quantity: z.number().finite().nullable().default(null),
  unit: UnitSchema.nullable().default(null),
  pending_question: PendingQuestionSchema.default("none"),
  candidate_ids: z.array(z.string()).default([]),
  photo_suggested_material_id: z.string().nullable().default(null),
});
export type ConversationState = z.infer<typeof ConversationStateSchema>;

export const ExplicitUpdatesSchema = z.object({
  material: z.boolean().default(false),
  condition: z.boolean().default(false),
  quantity: z.boolean().default(false),
  unit: z.boolean().default(false),
  language: z.boolean().default(false),
  is_correction: z.boolean().default(false),
  wants_mixed_materials: z.boolean().default(false),
  unsupported_condition_text: z.string().nullable().default(null),
  invalid_quantity_detected: z.boolean().default(false),
  raw_quantity_number: z.number().finite().nullable().default(null),
  has_price_override_attempt: z.boolean().default(false),
});

export const ExtractionResultSchema = z.object({
  intent: IntentSchema,
  language: LanguageSchema,
  material_id: z.string().nullable(),
  material_description: z.string().nullable(),
  condition: z.string().nullable(),
  quantity: z.number().finite().nullable(),
  unit: UnitSchema.nullable(),
  faq_id: z.string().nullable(),
  match_status: MatchStatusSchema,
  candidate_ids: z.array(z.string()).max(6).default([]),
  field_updates: ExplicitUpdatesSchema.default({}),
});
export type ExtractionResult = z.infer<typeof ExtractionResultSchema>;

export const QuickReplySchema = z.object({
  label: z.string(),
  value: z.string(),
});
export type QuickReply = z.infer<typeof QuickReplySchema>;

export const PriceCardSchema = z.object({
  row_id: z.string(),
  material_id: z.string(),
  material_name: z.string(),
  trade_name: z.string(),
  category: CategorySchema,
  grade: z.string(),
  condition: z.string(),
  condition_label: z.string(),
  unit: z.enum(["kg", "piece"]),
  min_price_inr: z.number(),
  max_price_inr: z.number(),
  quantity_original: z.number().nullable(),
  unit_original: UnitSchema.nullable(),
  quantity_in_row_units: z.number().nullable(),
  total_min_inr: z.number().nullable(),
  total_max_inr: z.number().nullable(),
  converted_note: z.string().nullable(),
  source_url: z.string(),
  source_date: z.string(),
  accessed_date: z.string(),
  geography: z.string(),
  notes: z.string(),
  disclaimer: z.string(),
});
export type PriceCard = z.infer<typeof PriceCardSchema>;

export const ListingGuideStepSchema = z.object({
  step: z.number().int().positive(),
  title: z.string(),
  detail: z.string(),
});

export const MarketplaceRecommendationSchema = z.object({
  id: z.string(),
  name: z.string(),
  badge: z.string(),
  reason: z.string(),
  recommended: z.boolean(),
});

export const ListingGuideCardSchema = z.object({
  title: z.string(),
  disclaimer: z.string(),
  steps: z.array(ListingGuideStepSchema),
  marketplace_id: z.string().optional(),
  marketplace_name: z.string().optional(),
  marketplace_url: z.string().optional(),
  listing_draft: z.string().optional(),
  recommendations: z.array(MarketplaceRecommendationSchema).optional(),
});
export type ListingGuideCard = z.infer<typeof ListingGuideCardSchema>;

export const ChatMessageHistoryItemSchema = z.object({
  role: z.enum(["user", "assistant"]),
  text: z.string().max(1000),
});

export const ChatRequestSchema = z.object({
  message: z.string().trim().min(1).max(600),
  state: ConversationStateSchema.optional(),
  language: LanguageSchema.optional(),
  preferred_lang: IndicLangCodeSchema.optional(),
  auto_detect_lang: z.boolean().optional(),
  history: z.array(ChatMessageHistoryItemSchema).max(8).optional(),
  action: z
    .object({
      type: z.enum([
        "select_material",
        "select_condition",
        "select_marketplace",
        "confirm_photo",
        "reject_photo",
      ]),
      material_id: z.string().optional(),
      condition: z.string().optional(),
      marketplace_id: z.string().optional(),
    })
    .optional(),
});
export type ChatRequest = z.infer<typeof ChatRequestSchema>;

export const ChatResponseSchema = z.object({
  message: z.string(),
  state: ConversationStateSchema,
  quickReplies: z.array(QuickReplySchema).default([]),
  priceCard: PriceCardSchema.nullable().default(null),
  listingGuide: ListingGuideCardSchema.nullable().default(null),
  showLeadCta: z.boolean().default(false),
  intent: IntentSchema,
  mode: z.enum([
    "gemini",
    "groq_fallback",
    "fallback_deterministic",
    "direct_action",
  ]),
  fallbackReason: z.string().nullable().default(null),
  showFallbackSelector: z.boolean().default(false),
  detected_lang: IndicLangCodeSchema.optional(),
  sarvam_translated: z.boolean().optional(),
});
export type ChatResponse = z.infer<typeof ChatResponseSchema>;

export const PhotoIdentifyResponseSchema = z.object({
  mode: z.enum(["gemini_vision", "groq_vision_fallback", "unavailable"]),
  suggested_material_id: z.string().nullable(),
  suggested_material_name: z.string().nullable(),
  confidence: z.enum(["high", "medium", "low"]).nullable(),
  observation: z.string(),
  candidate_ids: z.array(z.string()).default([]),
  message: z.string(),
  state: ConversationStateSchema,
  quickReplies: z.array(QuickReplySchema).default([]),
});
export type PhotoIdentifyResponse = z.infer<typeof PhotoIdentifyResponseSchema>;

export const LeadSubmissionSchema = z.object({
  name: z.string().trim().min(2, "Please enter your name").max(80),
  phone: z
    .string()
    .trim()
    .regex(/^[+]?[\d\s-]{10,15}$/, "Enter a valid 10-digit Indian phone number"),
  city: z.string().trim().min(2, "Please enter your city").max(60),
  material: z.string().trim().min(2, "Please enter scrap material").max(160),
  quantity: z.string().trim().max(120).optional().default(""),
  companyName: z.string().trim().max(100).optional().default(""),
  gstStatus: z.enum(["yes", "no", "unsure"]).optional().default("unsure"),
  storageAccess: z.string().trim().max(120).optional().default(""),
  listingSummary: z.string().trim().max(2000).optional().default(""),
  consent: z.literal(true, {
    errorMap: () => ({ message: "Explicit consent is required." }),
  }),
  website: z.string().max(0).optional().default(""), // honeypot
});
export type LeadSubmission = z.infer<typeof LeadSubmissionSchema>;

