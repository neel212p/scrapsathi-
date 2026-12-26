import { IndicLangCode } from "./schemas";

const SARVAM_BASE_URL = "https://api.sarvam.ai";
const SARVAM_TIMEOUT_MS = 7000;
const MAX_CACHE_ENTRIES = 300;

export interface SupportedLanguageMeta {
  code: IndicLangCode;
  nativeLabel: string;
  englishName: string;
  shortLabel: string;
}

export const SUPPORTED_INDIC_LANGUAGES: SupportedLanguageMeta[] = [
  { code: "en-IN", nativeLabel: "English", englishName: "English", shortLabel: "EN" },
  { code: "hi-IN", nativeLabel: "हिंदी", englishName: "Hindi", shortLabel: "HI" },
  { code: "mr-IN", nativeLabel: "मराठी", englishName: "Marathi", shortLabel: "MR" },
  { code: "gu-IN", nativeLabel: "ગુજરાતી", englishName: "Gujarati", shortLabel: "GU" },
  { code: "ta-IN", nativeLabel: "தமிழ்", englishName: "Tamil", shortLabel: "TA" },
  { code: "te-IN", nativeLabel: "తెలుగు", englishName: "Telugu", shortLabel: "TE" },
  { code: "bn-IN", nativeLabel: "বাংলা", englishName: "Bengali", shortLabel: "BN" },
  { code: "kn-IN", nativeLabel: "ಕನ್ನಡ", englishName: "Kannada", shortLabel: "KN" },
  { code: "ml-IN", nativeLabel: "മലയാളം", englishName: "Malayalam", shortLabel: "ML" },
  { code: "pa-IN", nativeLabel: "ਪੰਜਾਬੀ", englishName: "Punjabi", shortLabel: "PA" },
  { code: "od-IN", nativeLabel: "ଓଡ଼ିଆ", englishName: "Odia", shortLabel: "OR" },
];

const SUPPORTED_CODE_SET = new Set<string>(
  SUPPORTED_INDIC_LANGUAGES.map((l) => l.code),
);

// Fast Unicode script ranges for zero-cost local script detection (avoids extra LID calls!)
const SCRIPT_PATTERNS: Array<{ code: IndicLangCode; regex: RegExp }> = [
  { code: "gu-IN", regex: /[\u0A80-\u0AFF]/ }, // Gujarati
  { code: "pa-IN", regex: /[\u0A00-\u0A7F]/ }, // Gurmukhi (Punjabi)
  { code: "bn-IN", regex: /[\u0980-\u09FF]/ }, // Bengali
  { code: "od-IN", regex: /[\u0B00-\u0B7F]/ }, // Odia
  { code: "ta-IN", regex: /[\u0B80-\u0BFF]/ }, // Tamil
  { code: "te-IN", regex: /[\u0C00-\u0C7F]/ }, // Telugu
  { code: "kn-IN", regex: /[\u0C80-\u0CFF]/ }, // Kannada
  { code: "ml-IN", regex: /[\u0D00-\u0D7F]/ }, // Malayalam
];

// Unmistakable Romanized Gujarati (Gujlish) patterns for auto-detect when user hasn't picked the dropdown
const ROMANIZED_GUJ_RE =
  /\b(ketlo|ketli|ketlu|thase|che|chhe|lokhand|punthu|gatho|tamaru|tamari|tamara|maru|mari|mara)\b/i;

const translationCache = new Map<string, string>();

export function getSarvamApiKey(): string | null {
  return process.env.SARVAM_API_KEY?.trim() || null;
}

export function isSarvamConfigured(): boolean {
  return Boolean(getSarvamApiKey());
}

export function getLanguageMeta(code: IndicLangCode): SupportedLanguageMeta {
  return (
    SUPPORTED_INDIC_LANGUAGES.find((l) => l.code === code) ??
    SUPPORTED_INDIC_LANGUAGES[0]
  );
}

/**
 * Zero-cost Unicode script check for regional Indian scripts.
 * (Devanagari is shared by Hindi & Marathi, so Sarvam LID or user selection disambiguates it.)
 */
export function detectRegionalScriptFast(text: string): IndicLangCode | null {
  for (const entry of SCRIPT_PATTERNS) {
    if (entry.regex.test(text)) return entry.code;
  }
  const gujMatches = text.match(new RegExp(ROMANIZED_GUJ_RE.source, "gi"));
  if (gujMatches && gujMatches.length >= 2) {
    return "gu-IN";
  }
  return null;
}

export function isRegionalIndicLang(code: IndicLangCode): boolean {
  return code !== "en-IN" && code !== "hi-IN";
}

function cacheKey(text: string, source: string, target: string): string {
  return `${source}::${target}::${text}`;
}

function setCached(key: string, value: string): void {
  if (translationCache.size >= MAX_CACHE_ENTRIES) {
    const oldest = translationCache.keys().next().value;
    if (oldest) translationCache.delete(oldest);
  }
  translationCache.set(key, value);
}

export function clearSarvamCache(): void {
  translationCache.clear();
}

export async function identifyLanguageWithSarvam(
  text: string,
): Promise<IndicLangCode | null> {
  const apiKey = getSarvamApiKey();
  if (!apiKey) return null;

  const trimmed = text.trim().slice(0, 950);
  if (!trimmed) return null;

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), SARVAM_TIMEOUT_MS);

  try {
    const res = await fetch(`${SARVAM_BASE_URL}/text-lid`, {
      method: "POST",
      signal: controller.signal,
      headers: {
        "Content-Type": "application/json",
        "api-subscription-key": apiKey,
      },
      body: JSON.stringify({ input: trimmed }),
    });
    if (!res.ok) return null;

    const data = (await res.json()) as { language_code?: string | null };
    if (data.language_code && SUPPORTED_CODE_SET.has(data.language_code)) {
      return data.language_code as IndicLangCode;
    }
    return null;
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

export async function translateWithSarvam(
  text: string,
  sourceCode: IndicLangCode | "auto",
  targetCode: IndicLangCode,
): Promise<string | null> {
  const apiKey = getSarvamApiKey();
  if (!apiKey) return null;

  const trimmed = text.trim();
  if (!trimmed) return text;
  if (sourceCode !== "auto" && sourceCode === targetCode) return text;

  const key = cacheKey(trimmed, sourceCode, targetCode);
  const cached = translationCache.get(key);
  if (cached) return cached;

  const input = trimmed.slice(0, 950);
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), SARVAM_TIMEOUT_MS);

  try {
    const res = await fetch(`${SARVAM_BASE_URL}/translate`, {
      method: "POST",
      signal: controller.signal,
      headers: {
        "Content-Type": "application/json",
        "api-subscription-key": apiKey,
      },
      body: JSON.stringify({
        input,
        source_language_code: sourceCode,
        target_language_code: targetCode,
        model: "mayura:v1",
        enable_preprocessing: true,
      }),
    });
    if (!res.ok) return null;

    const data = (await res.json()) as { translated_text?: string | null };
    const translated = data.translated_text?.trim();
    if (!translated) return null;

    setCached(key, translated);
    return translated;
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

export async function translateListWithSarvam(
  items: string[],
  sourceCode: IndicLangCode | "auto",
  targetCode: IndicLangCode,
): Promise<string[]> {
  if (!isSarvamConfigured() || items.length === 0) return items;
  return Promise.all(
    items.map(async (item) => {
      const translated = await translateWithSarvam(item, sourceCode, targetCode);
      return translated ?? item;
    }),
  );
}

