"use client";

import { ExternalLink, Info, ArrowRight, FilePlus2, ShieldAlert } from "lucide-react";
import { IndicLangCode, Language, PriceCard as PriceCardType } from "@/lib/schemas";
import { getUiStrings } from "@/lib/uiTranslations";

interface PriceCardProps {
  card: PriceCardType;
  language: Language;
  selectedLang?: IndicLangCode;
  onHowToSell: () => void;
  onCreateListing: (card: PriceCardType) => void;
  onRequestAssistance: () => void;
}

function formatINRClient(amount: number): string {
  const hasFraction = Math.abs(amount - Math.round(amount)) > 0.005;
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    minimumFractionDigits: hasFraction ? 2 : 0,
    maximumFractionDigits: hasFraction ? 2 : 0,
  }).format(amount);
}

export function PriceCard({
  card,
  language,
  selectedLang,
  onHowToSell,
  onCreateListing,
}: PriceCardProps) {
  const ui = getUiStrings(selectedLang ?? (language === "hi" ? "hi-IN" : "en-IN"));
  const unitPriceBand =
    card.min_price_inr === card.max_price_inr
      ? formatINRClient(card.min_price_inr)
      : `${formatINRClient(card.min_price_inr)} – ${formatINRClient(card.max_price_inr)}`;

  const totalBand =
    card.total_min_inr !== null && card.total_max_inr !== null
      ? card.total_min_inr === card.total_max_inr
        ? formatINRClient(card.total_min_inr)
        : `${formatINRClient(card.total_min_inr)} – ${formatINRClient(card.total_max_inr)}`
      : null;

  const isEwaste = card.category === "e_waste";

  return (
    <article
      className="animate-fade-up mt-3 w-full max-w-md rounded-2xl border border-[var(--border-neutral)] bg-[var(--bg-surface)] elevated-card overflow-hidden"
      aria-label={`Price estimate card for ${card.material_name}`}
    >
      {/* Top gradient accent bar */}
      <div className="h-1 bg-gradient-to-r from-[#1b4332] via-[#2d6a4f] to-[#52b788]" />

      {/* Top strip */}
      <div className="bg-[var(--brand-mint)]/70 border-b border-[var(--brand-mint-border)]/70 px-4 py-3 flex items-start justify-between gap-2">
        <div className="min-w-0">
          <div className="flex items-center gap-1.5 flex-wrap">
            <span className="inline-flex items-center rounded-md bg-white/85 border border-[var(--brand-mint-border)] px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-[var(--brand-leaf)]">
              {card.category.replace("_", " ")}
            </span>
            <span className="text-[10px] font-mono text-[var(--text-muted)]">
              {card.row_id}
            </span>
          </div>
          <h3 className="text-[15px] font-bold text-[var(--brand-forest)] leading-snug mt-1">
            {card.trade_name}
          </h3>
          <p className="text-xs text-[var(--text-secondary)] mt-0.5">
            {card.grade} · {card.condition_label}
          </p>
        </div>
      </div>

      {/* Price band & total */}
      <div className="px-4 py-3.5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-[11px] text-[var(--text-muted)] font-semibold uppercase tracking-wide">
              {ui.indicativeRate}
            </p>
            <p className="text-2xl font-extrabold text-[var(--text-primary)] tabular-nums tracking-tight mt-0.5">
              {unitPriceBand}
              <span className="text-xs font-semibold text-[var(--text-secondary)] ml-0.5">
                / {card.unit}
              </span>
            </p>
          </div>

          {totalBand && (
            <div className="rounded-xl bg-gradient-to-br from-[#e7f3ec] to-[#f4faf6] border border-[var(--brand-mint-border)] px-3.5 py-2 text-right shadow-2xs">
              <p className="text-[10px] font-bold uppercase tracking-wide text-[var(--brand-leaf)]">
                {ui.estimatedTotal}
              </p>
              <p className="text-lg font-extrabold text-[var(--brand-forest)] tabular-nums leading-tight mt-0.5">
                {totalBand}
              </p>
              <p className="text-[11px] font-medium text-[var(--text-secondary)] tabular-nums">
                {card.converted_note
                  ? card.converted_note
                  : `${new Intl.NumberFormat("en-IN").format(card.quantity_in_row_units ?? 0)} ${card.unit}`}
              </p>
            </div>
          )}
        </div>

        {/* E-waste safety reminder */}
        {isEwaste && (
          <div className="flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-900">
            <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5 text-amber-700" />
            <p>
              {language === "hi"
                ? "ई-कचरे को न खोलें/न जलाएं। डेटा मिटाएं और केवल CPCB/SPCB अधिकृत रीसाइक्लर को सौंपें।"
                : "Do not dismantle or burn e-waste. Wipe personal data and route only via CPCB/SPCB-authorized handlers."}
            </p>
          </div>
        )}

        {/* Source & metadata (shown when populated) */}
        {(card.source_url || card.geography || card.notes) && (
          <div className="border-t border-[var(--border-neutral)] pt-2.5 space-y-1 text-[11px] text-[var(--text-secondary)]">
            {card.source_url && (
              <p className="flex items-center justify-between gap-2">
                <span className="truncate">
                  <span className="font-medium text-[var(--text-primary)]">
                    {ui.sourceLabel}
                  </span>{" "}
                  <a
                    href={card.source_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="underline decoration-[var(--brand-leaf)]/50 hover:text-[var(--brand-forest)] inline-flex items-center gap-0.5"
                  >
                    {new URL(card.source_url).hostname.replace(/^www\./, "")}
                    <ExternalLink className="w-3 h-3 inline" />
                  </a>
                </span>
                {card.accessed_date && (
                  <span className="shrink-0 text-[var(--text-muted)]">
                    {ui.accessedLabel} {card.accessed_date}
                  </span>
                )}
              </p>
            )}
            {card.geography && (
              <p className="text-[var(--text-muted)]">
                <span className="font-medium text-[var(--text-secondary)]">
                  {ui.regionLabel}
                </span>{" "}
                {card.geography}
                {card.source_date ? ` · ${language === "hi" ? "स्रोत तिथि:" : "Source date:"} ${card.source_date}` : ""}
              </p>
            )}
            {card.notes && (
              <p className="text-[var(--text-muted)] italic leading-snug pt-0.5">
                {card.notes}
              </p>
            )}
          </div>
        )}

        {/* Mandatory Disclaimer */}
        <div className="flex items-start gap-1.5 rounded-lg bg-[var(--amber-bg)] border border-[var(--amber-border)] px-2.5 py-2 text-[11px] font-medium text-[var(--amber-text)]">
          <Info className="w-3.5 h-3.5 shrink-0 mt-0.5" />
          <span>{card.disclaimer}</span>
        </div>

        {/* Action buttons */}
        <div className="flex flex-wrap gap-2 pt-1">
          <button
            type="button"
            onClick={() => onCreateListing(card)}
            className="flex-1 min-w-[140px] inline-flex items-center justify-center gap-1.5 rounded-xl bg-[var(--brand-forest)] px-3 py-2.5 text-xs font-semibold text-white hover:bg-[var(--brand-forest-hover)] active:scale-[0.98] transition-all shadow-xs cursor-pointer"
          >
            <FilePlus2 className="w-3.5 h-3.5" />
            {ui.createListing}
          </button>
          <button
            type="button"
            onClick={onHowToSell}
            className="flex-1 min-w-[120px] inline-flex items-center justify-center gap-1.5 rounded-xl border border-[var(--border-neutral)] bg-[var(--bg-canvas)] px-3 py-2.5 text-xs font-semibold text-[var(--text-primary)] hover:bg-[var(--brand-mint)]/70 hover:border-[var(--brand-mint-border)] active:scale-[0.98] transition-all cursor-pointer"
          >
            {ui.howToSell}
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    </article>
  );
}

