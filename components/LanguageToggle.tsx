"use client";

import { Globe } from "lucide-react";
import { IndicLangCode } from "@/lib/schemas";

const LANGUAGE_OPTIONS: Array<{
  code: IndicLangCode;
  nativeLabel: string;
  englishName: string;
}> = [
  { code: "en-IN", nativeLabel: "English", englishName: "English" },
  { code: "hi-IN", nativeLabel: "हिंदी", englishName: "Hindi" },
  { code: "mr-IN", nativeLabel: "मराठी", englishName: "Marathi" },
  { code: "gu-IN", nativeLabel: "ગુજરાતી", englishName: "Gujarati" },
  { code: "ta-IN", nativeLabel: "தமிழ்", englishName: "Tamil" },
  { code: "te-IN", nativeLabel: "తెలుగు", englishName: "Telugu" },
  { code: "bn-IN", nativeLabel: "বাংলা", englishName: "Bengali" },
  { code: "kn-IN", nativeLabel: "ಕನ್ನಡ", englishName: "Kannada" },
  { code: "ml-IN", nativeLabel: "മലയാളം", englishName: "Malayalam" },
  { code: "pa-IN", nativeLabel: "ਪੰਜਾਬੀ", englishName: "Punjabi" },
  { code: "od-IN", nativeLabel: "ଓଡ଼ିଆ", englishName: "Odia" },
];

interface LanguageToggleProps {
  selectedLang: IndicLangCode;
  onChange: (code: IndicLangCode) => void;
}

export function LanguageToggle({ selectedLang, onChange }: LanguageToggleProps) {
  return (
    <div className="relative inline-flex items-center">
      <Globe
        className="pointer-events-none absolute left-2.5 w-3.5 h-3.5 text-[#c7ebd5]"
        aria-hidden="true"
      />
      <label htmlFor="header-lang-select" className="sr-only">
        Select language
      </label>
      <select
        id="header-lang-select"
        value={selectedLang}
        onChange={(e) => onChange(e.target.value as IndicLangCode)}
        className="h-8 rounded-full border border-white/25 bg-white/10 pl-7 pr-6 text-xs font-medium text-white hover:bg-white/20 transition-colors cursor-pointer appearance-none focus:bg-[var(--brand-forest)]"
        aria-label="Select chat language"
      >
        {LANGUAGE_OPTIONS.map((opt) => (
          <option
            key={opt.code}
            value={opt.code}
            className="bg-[var(--brand-forest)] text-white"
          >
            {opt.nativeLabel}
          </option>
        ))}
      </select>
      <span
        aria-hidden="true"
        className="pointer-events-none absolute right-2.5 text-[10px] text-[#c7ebd5]"
      >
        ▾
      </span>
    </div>
  );
}
