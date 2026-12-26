"use client";

import { useState } from "react";
import {
  Search,
  ArrowRight,
  FilePlus2,
  ExternalLink,
  Copy,
  HelpCircle,
  ChevronDown,
  ChevronUp,
  Info,
  Store,
  ShieldAlert,
} from "lucide-react";
import { IndicLangCode, Language, ScrapCategory } from "@/lib/schemas";
import { getUiStrings } from "@/lib/uiTranslations";

export interface CatalogRowView {
  row_id: string;
  material_id: string;
  material_name: string;
  category: ScrapCategory;
  trade_name: string;
  grade: string;
  condition: string;
  unit: "kg" | "piece";
  min_price_inr: number;
  max_price_inr: number;
}

export interface FaqRowView {
  id: string;
  question_en: string;
  question_hi: string;
  answer_en: string;
  answer_hi: string;
}

interface PriceSheetTabProps {
  rows: CatalogRowView[];
  language: Language;
  selectedLang: IndicLangCode;
  onAskInChat: (promptText: string, displayLabel: string) => void;
}

export function PriceSheetTab({
  rows,
  selectedLang,
  onAskInChat,
}: PriceSheetTabProps) {
  const ui = getUiStrings(selectedLang);
  const [query, setQuery] = useState("");
  const [catFilter, setCatFilter] = useState<"all" | ScrapCategory>("all");

  const filtered = rows.filter((r) => {
    const matchesCat = catFilter === "all" || r.category === catFilter;
    const q = query.trim().toLowerCase();
    const matchesQuery =
      !q ||
      r.material_name.toLowerCase().includes(q) ||
      r.trade_name.toLowerCase().includes(q) ||
      r.grade.toLowerCase().includes(q) ||
      r.row_id.toLowerCase().includes(q);
    return matchesCat && matchesQuery;
  });

  const categories: Array<{ id: "all" | ScrapCategory; label: string }> = [
    { id: "all", label: ui.catAll },
    { id: "paper", label: ui.catPaper },
    { id: "plastic", label: ui.catPlastic },
    { id: "metal", label: ui.catMetal },
    { id: "e_waste", label: ui.catEwaste },
  ];

  return (
    <div className="space-y-3">
      <div className="flex items-start gap-2 rounded-xl border border-[var(--amber-border)] bg-[var(--amber-bg)] px-3 py-2 text-[11px] font-medium text-[var(--amber-text)]">
        <Info className="w-3.5 h-3.5 shrink-0 mt-0.5" />
        <span>{ui.sheetNotice}</span>
      </div>

      {/* Search & Category Filter */}
      <div className="space-y-2">
        <div className="relative">
          <Search className="w-4 h-4 text-[var(--text-muted)] absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={ui.searchPlaceholder}
            className="w-full h-10 rounded-xl border border-[var(--border-neutral)] bg-[var(--bg-surface)] pl-9 pr-3 text-sm"
          />
        </div>

        <div className="flex flex-wrap gap-1.5">
          {categories.map((c) => (
            <button
              key={c.id}
              type="button"
              onClick={() => setCatFilter(c.id)}
              className={`rounded-full px-3 py-1 text-xs font-semibold border transition-colors cursor-pointer ${
                catFilter === c.id
                  ? "bg-[var(--brand-forest)] border-[var(--brand-forest)] text-white"
                  : "bg-[var(--bg-surface)] border-[var(--border-neutral)] text-[var(--text-secondary)] hover:bg-[var(--brand-mint)]"
              }`}
            >
              {c.label}
            </button>
          ))}
        </div>
      </div>

      {/* Rows */}
      <div className="space-y-2">
        {filtered.length === 0 ? (
          <p className="rounded-xl border border-[var(--border-neutral)] bg-[var(--bg-surface)] p-4 text-center text-xs text-[var(--text-muted)]">
            {ui.noMatch}
          </p>
        ) : (
          filtered.map((row) => (
            <div
              key={row.row_id}
              className="rounded-xl border border-[var(--border-neutral)] bg-[var(--bg-surface)] p-3 flex items-center justify-between gap-3 hover:border-[var(--brand-mint-border)] transition-colors"
            >
              <div className="min-w-0">
                <div className="flex items-center gap-1.5 flex-wrap">
                  <span className="text-[10px] font-semibold uppercase tracking-wide text-[var(--brand-leaf)] bg-[var(--brand-mint)] px-1.5 py-0.5 rounded">
                    {row.category.replace("_", " ")}
                  </span>
                  <span className="text-[10px] text-[var(--text-muted)] font-mono">
                    {row.row_id}
                  </span>
                  {row.category === "e_waste" && (
                    <ShieldAlert className="w-3 h-3 text-amber-600" />
                  )}
                </div>
                <p className="text-sm font-bold text-[var(--text-primary)] mt-1 truncate">
                  {row.trade_name}
                </p>
                <p className="text-xs text-[var(--text-secondary)] truncate">
                  {row.grade}
                </p>
              </div>
              <div className="shrink-0 text-right space-y-1">
                <p className="text-sm font-bold text-[var(--brand-forest)] tabular-nums">
                  ₹{row.min_price_inr}–₹{row.max_price_inr}
                  <span className="text-[11px] font-normal text-[var(--text-muted)]">
                    /{row.unit}
                  </span>
                </p>
                <button
                  type="button"
                  onClick={() =>
                    onAskInChat(
                      `What is the price of ${row.grade} ${row.material_name}?`,
                      row.trade_name,
                    )
                  }
                  className="inline-flex items-center gap-1 rounded-lg bg-[var(--brand-mint)] px-2.5 py-1 text-[11px] font-semibold text-[var(--brand-forest)] hover:bg-[#d6ebdd] cursor-pointer"
                >
                  {ui.calculateBtn}
                  <ArrowRight className="w-3 h-3" />
                </button>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}

interface ListingHubTabProps {
  language: Language;
  selectedLang: IndicLangCode;
  hasPrefillMaterial: boolean;
  prefillSummary: string;
  onOpenBuilder: () => void;
  onCompareMarketplaces: () => void;
  onOpenLeadForm: () => void;
}

export function ListingHubTab({
  language,
  selectedLang,
  hasPrefillMaterial,
  prefillSummary,
  onOpenBuilder,
  onCompareMarketplaces,
  onOpenLeadForm,
}: ListingHubTabProps) {
  const isHi = language === "hi";
  const ui = getUiStrings(selectedLang);

  const journey = [
    {
      icon: <FilePlus2 className="w-4 h-4 text-[var(--brand-forest)]" />,
      title: ui.step1Title,
      desc: isHi
        ? "सामग्री, ग्रेड, मात्रा, पैकेजिंग, शहर, पिकअप पहुंच और GST स्थिति भरें।"
        : "Fill material, grade, quantity, packaging, city, pickup access, and GST status.",
    },
    {
      icon: <Copy className="w-4 h-4 text-[var(--brand-forest)]" />,
      title: ui.step2Title,
      desc: isHi
        ? "एक क्लिक में साफ, तैयार-से-पोस्ट B2B लिस्टिंग विवरण कॉपी करें।"
        : "One tap copies a clean, structured B2B listing summary ready to paste.",
    },
    {
      icon: <ExternalLink className="w-4 h-4 text-[var(--brand-forest)]" />,
      title: ui.step3Title,
      desc: isHi
        ? "सेलर पहले रजिस्टर करते हैं, बिजनेस वेरिफिकेशन पूरा करते हैं और फिर सामग्री विवरण जमा करते हैं।"
        : "Sellers register before creating listings, may complete business verification, and submit details through Recykal's process.",
    },
  ];

  return (
    <div className="space-y-4">
      <div className="rounded-2xl border border-[var(--brand-mint-border)] bg-[var(--brand-mint)]/55 p-4 space-y-2">
        <h2 className="text-base font-bold text-[var(--brand-forest)]">
          {ui.hubTitle}
        </h2>
        <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
          {ui.hubDesc}
        </p>
        {hasPrefillMaterial && (
          <p className="rounded-lg bg-white border border-[var(--brand-mint-border)] px-3 py-1.5 text-[11px] font-semibold text-[var(--brand-forest)]">
            {isHi ? "चैट से भरा गया:" : "Ready from your chat:"} {prefillSummary}
          </p>
        )}
      </div>

      {/* 3-step visual journey */}
      <div className="space-y-2.5">
        {journey.map((item) => (
          <div
            key={item.title}
            className="flex items-start gap-3 rounded-xl border border-[var(--border-neutral)] bg-[var(--bg-surface)] p-3.5"
          >
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-[var(--brand-mint)]">
              {item.icon}
            </div>
            <div>
              <h3 className="text-xs font-bold text-[var(--text-primary)]">
                {item.title}
              </h3>
              <p className="text-[11px] text-[var(--text-secondary)] mt-0.5 leading-relaxed">
                {item.desc}
              </p>
            </div>
          </div>
        ))}
      </div>

      {/* Primary Action Buttons */}
      <div className="space-y-2">
        <button
          type="button"
          onClick={onOpenBuilder}
          className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-[var(--brand-forest)] px-4 py-3 text-sm font-semibold text-white hover:bg-[var(--brand-forest-hover)] cursor-pointer"
        >
          <FilePlus2 className="w-4 h-4" />
          {ui.openBuilder}
        </button>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          <a
            href="https://recykal.market"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-[var(--brand-forest)] bg-white px-3 py-2.5 text-xs font-semibold text-[var(--brand-forest)] hover:bg-[var(--brand-mint)]"
          >
            {ui.registerRecykal}
            <ExternalLink className="w-3.5 h-3.5" />
          </a>
          <button
            type="button"
            onClick={onCompareMarketplaces}
            className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-[var(--border-neutral)] bg-[var(--bg-surface)] px-3 py-2.5 text-xs font-semibold text-[var(--text-primary)] hover:bg-[var(--bg-subtle)] cursor-pointer"
          >
            <Store className="w-3.5 h-3.5" />
            {ui.compareMarketplaces}
          </button>
        </div>

        <button
          type="button"
          onClick={onOpenLeadForm}
          className="w-full rounded-xl border border-dashed border-[var(--border-neutral)] bg-[var(--bg-canvas)] px-3 py-2 text-xs font-medium text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)] cursor-pointer"
        >
          {ui.optionalLead}
        </button>
      </div>

      <div className="flex items-start gap-2 rounded-xl border border-[var(--amber-border)] bg-[var(--amber-bg)] px-3 py-2 text-[11px] font-medium text-[var(--amber-text)]">
        <Info className="w-3.5 h-3.5 shrink-0 mt-0.5" />
        <span>
          {isHi
            ? "Recykal.Market खरीदार मिलान और संग्रह की सुविधा देता है। ScrapSaathi एक स्वतंत्र असाइनमेंट प्रोटोटाइप है, आधिकारिक Recykal सेवा नहीं।"
            : "Recykal explains that sellers register before listing and the marketplace facilitates buyer matching and collection. ScrapSaathi is an independent prototype — not an official Recykal service."}
        </span>
      </div>
    </div>
  );
}

interface FaqsTabProps {
  faqs: FaqRowView[];
  language: Language;
  selectedLang: IndicLangCode;
  onAskInChat: (promptText: string) => void;
}

export function FaqsTab({ faqs, language, selectedLang, onAskInChat }: FaqsTabProps) {
  const isHi = language === "hi";
  const ui = getUiStrings(selectedLang);
  const [openId, setOpenId] = useState<string | null>(faqs[0]?.id ?? null);

  return (
    <div className="space-y-3">
      <div className="flex items-center gap-2">
        <HelpCircle className="w-4 h-4 text-[var(--brand-forest)]" />
        <h2 className="text-sm font-bold text-[var(--brand-forest)]">
          {ui.faqsTitle}
        </h2>
      </div>

      <div className="space-y-2">
        {faqs.map((faq) => {
          const isOpen = openId === faq.id;
          const q = isHi ? faq.question_hi : faq.question_en;
          const a = isHi ? faq.answer_hi : faq.answer_en;
          return (
            <div
              key={faq.id}
              className="rounded-xl border border-[var(--border-neutral)] bg-[var(--bg-surface)] overflow-hidden"
            >
              <button
                type="button"
                onClick={() => setOpenId(isOpen ? null : faq.id)}
                className="w-full flex items-center justify-between gap-3 px-4 py-3 text-left text-xs sm:text-sm font-semibold text-[var(--text-primary)] hover:bg-[var(--bg-canvas)] cursor-pointer"
              >
                <span>{q}</span>
                {isOpen ? (
                  <ChevronUp className="w-4 h-4 shrink-0 text-[var(--brand-leaf)]" />
                ) : (
                  <ChevronDown className="w-4 h-4 shrink-0 text-[var(--text-muted)]" />
                )}
              </button>
              {isOpen && (
                <div className="px-4 pb-3 pt-1 text-xs text-[var(--text-secondary)] leading-relaxed border-t border-[var(--border-neutral)] bg-[var(--bg-canvas)]/50 space-y-2">
                  <p>{a}</p>
                  <button
                    type="button"
                    onClick={() => onAskInChat(q)}
                    className="inline-flex items-center gap-1 text-[11px] font-semibold text-[var(--brand-leaf)] hover:underline cursor-pointer"
                  >
                    {ui.askInChat}
                    <ArrowRight className="w-3 h-3" />
                  </button>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}

