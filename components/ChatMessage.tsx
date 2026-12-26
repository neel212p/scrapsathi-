"use client";

import React, { useState } from "react";
import {
  Info,
  CheckCircle2,
  Copy,
  Check,
  ArrowRight,
  ExternalLink,
  Store,
  FilePlus2,
} from "lucide-react";
import {
  IndicLangCode,
  Language,
  ListingGuideCard,
  PriceCard as PriceCardType,
  QuickReply,
} from "@/lib/schemas";
import { PriceCard } from "./PriceCard";
import { QuickReplies } from "./QuickReplies";

export interface UIMessage {
  id: string;
  role: "user" | "assistant";
  text: string;
  priceCard?: PriceCardType | null;
  listingGuide?: ListingGuideCard | null;
  quickReplies?: QuickReply[];
  showLeadCta?: boolean;
  isFallback?: boolean;
  isError?: boolean;
  imagePreviewUrl?: string | null;
  aiMode?: "gemini" | "groq_fallback" | "fallback_deterministic" | "direct_action";
  sarvamTranslated?: boolean;
  detectedLang?: IndicLangCode;
}

interface ChatMessageProps {
  message: UIMessage;
  language: Language;
  selectedLang?: IndicLangCode;
  isLatest: boolean;
  disabled?: boolean;
  onQuickReply: (reply: QuickReply) => void;
  onSelectMarketplace?: (marketplaceId: string, name: string) => void;
  onCreateListing: (card?: PriceCardType) => void;
  onHowToSell: () => void;
  onRequestAssistance: () => void;
  onRetry?: () => void;
}

/**
 * Safe inline markdown renderer (bold, italic, inline code only) — zero dangerouslySetInnerHTML.
 */
function renderInlineMarkdown(text: string): React.ReactNode[] {
  const parts = text.split(/(\*\*[^*]+\*\*|\*[^*]+\*|`[^`]+`)/g);
  return parts.map((part, i) => {
    if (part.startsWith("**") && part.endsWith("**")) {
      return (
        <strong key={i} className="font-semibold text-[var(--text-primary)]">
          {part.slice(2, -2)}
        </strong>
      );
    }
    if (part.startsWith("*") && part.endsWith("*")) {
      return (
        <em key={i} className="italic">
          {part.slice(1, -1)}
        </em>
      );
    }
    if (part.startsWith("`") && part.endsWith("`")) {
      return (
        <code
          key={i}
          className="rounded bg-black/5 px-1 py-0.5 text-[0.88em] font-mono"
        >
          {part.slice(1, -1)}
        </code>
      );
    }
    return <React.Fragment key={i}>{part}</React.Fragment>;
  });
}

function renderMessageText(text: string, isUser: boolean): React.ReactNode {
  if (isUser) return <span className="whitespace-pre-wrap">{text}</span>;
  const paragraphs = text.split(/\n\n+/);
  return (
    <div className="space-y-2">
      {paragraphs.map((para, idx) => (
        <p key={idx} className="whitespace-pre-wrap leading-relaxed">
          {renderInlineMarkdown(para)}
        </p>
      ))}
    </div>
  );
}

export function ChatMessage({
  message,
  language,
  selectedLang,
  isLatest,
  disabled,
  onQuickReply,
  onSelectMarketplace,
  onCreateListing,
  onHowToSell,
  onRequestAssistance,
  onRetry,
}: ChatMessageProps) {
  const isUser = message.role === "user";
  const [copiedDraft, setCopiedDraft] = useState(false);

  async function handleCopyDraft(text: string) {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedDraft(true);
      setTimeout(() => setCopiedDraft(false), 2000);
    } catch {
      // Clipboard API fallback omitted gracefully
    }
  }

  return (
    <div
      className={`animate-fade-up flex w-full gap-2.5 ${isUser ? "justify-end" : "justify-start items-start"}`}
      data-role={message.role}
    >
      {/* Clean mini ScrapSaathi avatar for assistant messages */}
      {!isUser && (
        <div
          aria-hidden="true"
          className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-xl bg-[var(--brand-forest)] text-[#c7ebd5] shadow-xs"
        >
          <svg
            viewBox="0 0 24 24"
            className="w-4 h-4"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.1"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M12 3a9 9 0 0 1 7.8 4.5" />
            <polyline points="20 3 20 8 15 8" />
            <path d="M21 12a9 9 0 0 1-9 9c-3.8 0-7-2.4-8.3-5.7" />
            <path d="M7.5 14.5c2.2-4.8 6.5-5.5 8.5-5.5-0.2 3.2-2.2 6.8-6.5 7.5" />
          </svg>
        </div>
      )}

      <div
        className={`flex min-w-0 max-w-[88%] sm:max-w-[80%] flex-col ${
          isUser ? "items-end" : "items-start"
        }`}
      >
        <div
          className={`rounded-2xl px-4 py-3 text-[13.5px] leading-relaxed break-words ${
            isUser
              ? "bg-gradient-to-br from-[#1b4332] to-[#245740] text-white rounded-br-sm shadow-sm"
              : message.isError
                ? "bg-red-50 border border-red-200 text-red-900 rounded-tl-sm shadow-2xs"
                : "bg-[var(--bg-surface)] border border-[var(--border-neutral)] text-[var(--text-primary)] rounded-tl-sm elevated-card"
          }`}
        >
          {message.imagePreviewUrl && (
            <div className="mb-2 overflow-hidden rounded-xl border border-white/20 max-w-[200px]">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={message.imagePreviewUrl}
                alt="Uploaded scrap preview"
                className="h-32 w-full object-cover"
              />
            </div>
          )}
          {renderMessageText(message.text, isUser)}
          {message.isError && onRetry && (
            <button
              type="button"
              onClick={onRetry}
              className="mt-2 inline-flex items-center rounded-lg border border-red-300 bg-white px-2.5 py-1 text-xs font-semibold text-red-800 hover:bg-red-100 cursor-pointer"
            >
              {language === "hi" ? "पुनः प्रयास करें" : "Retry"}
            </button>
          )}
        </div>

        {/* Subtle transparent AI engine badge */}
        {!isUser && !message.isError && (message.aiMode || message.sarvamTranslated) && (
          <div className="mt-1 flex flex-wrap items-center gap-1.5">
            {message.aiMode && (
              <span
                className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-medium ${
                  message.aiMode === "gemini"
                    ? "bg-[var(--brand-mint)] text-[var(--brand-forest)] border border-[var(--brand-mint-border)]"
                    : message.aiMode === "groq_fallback"
                      ? "bg-sky-50 text-sky-800 border border-sky-200"
                      : message.aiMode === "fallback_deterministic"
                        ? "bg-amber-50 text-amber-800 border border-amber-200"
                        : "bg-[var(--bg-subtle)] text-[var(--text-muted)] border border-[var(--border-neutral)]"
                }`}
              >
                <span
                  className={`h-1.5 w-1.5 rounded-full ${
                    message.aiMode === "gemini"
                      ? "bg-emerald-600"
                      : message.aiMode === "groq_fallback"
                        ? "bg-sky-600"
                        : message.aiMode === "fallback_deterministic"
                          ? "bg-amber-600"
                          : "bg-neutral-400"
                  }`}
                />
                {message.aiMode === "gemini"
                  ? "Gemini AI"
                  : message.aiMode === "groq_fallback"
                    ? "Groq AI (Fallback)"
                    : message.aiMode === "fallback_deterministic"
                      ? "Rule Fallback (Not AI)"
                      : "Direct Lookup"}
              </span>
            )}
            {message.sarvamTranslated && message.detectedLang && (
              <span className="inline-flex items-center gap-1 rounded-full bg-purple-50 text-purple-800 border border-purple-200 px-2 py-0.5 text-[10px] font-medium">
                <span className="h-1.5 w-1.5 rounded-full bg-purple-600" />
                Sarvam AI · {message.detectedLang}
              </span>
            )}
          </div>
        )}

        {/* Price Card */}
        {message.priceCard && (
          <PriceCard
            card={message.priceCard}
            language={language}
            selectedLang={selectedLang}
            onHowToSell={onHowToSell}
            onCreateListing={(c) => onCreateListing(c)}
            onRequestAssistance={onRequestAssistance}
          />
        )}

        {/* Listing Guide Card */}
        {message.listingGuide && (
          <section
            aria-label={message.listingGuide.title}
            className="animate-fade-up mt-3 w-full max-w-md rounded-2xl border border-[var(--border-neutral)] bg-[var(--bg-surface)] p-4 elevated-card space-y-3"
          >
            <div className="flex items-center gap-2">
              <CheckCircle2 className="w-5 h-5 text-[var(--brand-leaf)] shrink-0" />
              <h3 className="text-sm font-bold text-[var(--brand-forest)]">
                {message.listingGuide.title}
              </h3>
            </div>
            <ol className="space-y-2.5">
              {message.listingGuide.steps.map((s) => (
                <li key={s.step} className="flex items-start gap-2.5 text-xs">
                  <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[var(--brand-mint)] text-[11px] font-bold text-[var(--brand-forest)] mt-0.5">
                    {s.step}
                  </span>
                  <div>
                    <p className="font-semibold text-[var(--text-primary)]">
                      {s.title}
                    </p>
                    <p className="text-[var(--text-secondary)] leading-relaxed mt-0.5">
                      {s.detail}
                    </p>
                  </div>
                </li>
              ))}
            </ol>

            {/* Copy-Ready B2B Listing Draft */}
            {message.listingGuide.listing_draft && (
              <div className="rounded-xl border border-[var(--brand-mint-border)] bg-[var(--bg-canvas)] p-3 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-bold text-[var(--brand-forest)]">
                    {language === "hi"
                      ? "कॉपी करने योग्य लिस्टिंग ड्राफ्ट"
                      : "Copy-Ready Listing Draft"}
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      handleCopyDraft(message.listingGuide!.listing_draft!)
                    }
                    className="inline-flex items-center gap-1 rounded-lg bg-[var(--brand-forest)] px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-[var(--brand-forest-hover)] transition-colors cursor-pointer"
                  >
                    {copiedDraft ? (
                      <>
                        <Check className="w-3 h-3" />
                        {language === "hi" ? "कॉपी हो गया" : "Copied!"}
                      </>
                    ) : (
                      <>
                        <Copy className="w-3 h-3" />
                        {language === "hi" ? "ड्राफ्ट कॉपी करें" : "Copy Draft"}
                      </>
                    )}
                  </button>
                </div>
                <pre className="whitespace-pre-wrap font-mono text-[11px] leading-relaxed text-[var(--text-primary)] bg-white rounded-lg border border-[var(--border-neutral)] p-2.5">
                  {message.listingGuide.listing_draft}
                </pre>
              </div>
            )}

            {/* Marketplace Recommendations Picker */}
            {message.listingGuide.recommendations &&
              message.listingGuide.recommendations.length > 0 && (
                <div className="space-y-2 pt-1 border-t border-[var(--border-neutral)]">
                  <p className="text-xs font-bold text-[var(--brand-forest)] flex items-center gap-1.5">
                    <Store className="w-3.5 h-3.5" />
                    {language === "hi"
                      ? "उपयुक्त मार्केटप्लेस चुनें (कदम देखने के लिए टैप करें)"
                      : "Choose a Marketplace (tap for tailored steps)"}
                  </p>
                  <div className="space-y-2">
                    {message.listingGuide.recommendations.map((rec) => (
                      <button
                        key={rec.id}
                        type="button"
                        disabled={disabled}
                        onClick={() => onSelectMarketplace?.(rec.id, rec.name)}
                        className={`w-full text-left rounded-xl border px-3 py-2.5 transition-all cursor-pointer disabled:opacity-50 ${
                          rec.recommended
                            ? "border-[var(--brand-mint-border)] bg-[var(--brand-mint)]/60 hover:bg-[var(--brand-mint)]"
                            : "border-[var(--border-neutral)] bg-[var(--bg-canvas)] hover:bg-[var(--bg-subtle)]"
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-bold text-[var(--brand-forest)]">
                            {rec.name}
                          </span>
                          <span
                            className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                              rec.recommended
                                ? "bg-[var(--brand-forest)] text-white"
                                : "bg-black/5 text-[var(--text-secondary)]"
                            }`}
                          >
                            {rec.badge}
                          </span>
                        </div>
                        <p className="text-[11px] text-[var(--text-secondary)] mt-0.5 flex items-center justify-between gap-2">
                          <span>{rec.reason}</span>
                          <ArrowRight className="w-3.5 h-3.5 shrink-0 text-[var(--brand-leaf)]" />
                        </p>
                      </button>
                    ))}
                  </div>
                </div>
              )}

            {/* Optional external marketplace link */}
            {message.listingGuide.marketplace_url && (
              <a
                href={message.listingGuide.marketplace_url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 text-[11px] font-semibold text-[var(--brand-leaf)] hover:underline"
              >
                {language === "hi"
                  ? `${message.listingGuide.marketplace_name ?? "मार्केटप्लेस"} खोलें`
                  : `Visit ${message.listingGuide.marketplace_name ?? "marketplace"}`}
                <ExternalLink className="w-3 h-3" />
              </a>
            )}
            {/* Primary Listing Builder & Recykal.Market Handoff */}
            <div className="flex flex-wrap gap-2 pt-1">
              <button
                type="button"
                onClick={() => onCreateListing()}
                className="flex-1 min-w-[160px] inline-flex items-center justify-center gap-1.5 rounded-xl bg-[var(--brand-forest)] px-3 py-2 text-xs font-semibold text-white hover:bg-[var(--brand-forest-hover)] transition-colors cursor-pointer"
              >
                <FilePlus2 className="w-3.5 h-3.5" />
                {language === "hi"
                  ? "पूरी लिस्टिंग तैयार करें"
                  : "Build Full Listing"}
              </button>
              <a
                href="https://recykal.market"
                target="_blank"
                rel="noopener noreferrer"
                className="flex-1 min-w-[170px] inline-flex items-center justify-center gap-1.5 rounded-xl border border-[var(--brand-forest)] bg-white px-3 py-2 text-xs font-semibold text-[var(--brand-forest)] hover:bg-[var(--brand-mint)] transition-colors"
              >
                {language === "hi"
                  ? "Recykal.Market पर रजिस्टर"
                  : "Register on Recykal.Market"}
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
            </div>

            <div className="flex items-start gap-1.5 rounded-lg bg-[var(--amber-bg)] border border-[var(--amber-border)] px-2.5 py-2 text-[11px] font-medium text-[var(--amber-text)]">
              <Info className="w-3.5 h-3.5 shrink-0 mt-0.5" />
              <span>{message.listingGuide.disclaimer}</span>
            </div>
          </section>
        )}

        {/* Standalone Lead CTA when no PriceCard is shown */}
        {!message.priceCard && message.showLeadCta && (
          <button
            type="button"
            onClick={onRequestAssistance}
            className="mt-2 inline-flex items-center gap-1.5 rounded-xl bg-[var(--brand-forest)] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[var(--brand-forest-hover)] transition-colors cursor-pointer"
          >
            {language === "hi"
              ? "सहायता अनुरोध फॉर्म खोलें (डेमो)"
              : "Open Request Assistance (Demo)"}
          </button>
        )}

        {/* Quick replies for latest assistant message */}
        {!isUser && isLatest && message.quickReplies && message.quickReplies.length > 0 && (
          <QuickReplies
            replies={message.quickReplies}
            onSelect={onQuickReply}
            disabled={disabled}
          />
        )}
      </div>
    </div>
  );
}

