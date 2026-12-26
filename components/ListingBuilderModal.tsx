"use client";

import { useEffect, useState } from "react";
import {
  X,
  Copy,
  Check,
  ExternalLink,
  ArrowRight,
  ArrowLeft,
  Info,
  CheckCircle2,
  AlertTriangle,
  Loader2,
  ShieldAlert,
} from "lucide-react";
import { Language } from "@/lib/schemas";

export interface ListingPrefill {
  materialName: string;
  tradeName: string;
  conditionLabel: string;
  quantityText: string;
  unit: "kg" | "piece";
  priceBandText: string;
  isEwaste: boolean;
}

interface ListingBuilderModalProps {
  open: boolean;
  onClose: () => void;
  language: Language;
  prefill: ListingPrefill;
}

export function ListingBuilderModal({
  open,
  onClose,
  language,
  prefill,
}: ListingBuilderModalProps) {
  const isHi = language === "hi";
  const [step, setStep] = useState<1 | 2 | 3>(1);

  // Step 1: Material details
  const [materialName, setMaterialName] = useState(prefill.materialName);
  const [tradeName, setTradeName] = useState(prefill.tradeName);
  const [conditionLabel, setConditionLabel] = useState(prefill.conditionLabel);
  const [quantityText, setQuantityText] = useState(prefill.quantityText);
  const [packaging, setPackaging] = useState("Loose");
  const [notes, setNotes] = useState("");

  // Step 2: Seller & pickup details
  const [sellerName, setSellerName] = useState("");
  const [companyName, setCompanyName] = useState("");
  const [phone, setPhone] = useState("");
  const [city, setCity] = useState("");
  const [storageAccess, setStorageAccess] = useState("Indoor • Tempo/Truck access");
  const [gstStatus, setGstStatus] = useState<"yes" | "no" | "unsure">("unsure");

  // Step 3: Copy & optional consent-based lead save
  const [copied, setCopied] = useState(false);
  const [consent, setConsent] = useState(false);
  const [leadsConfigured, setLeadsConfigured] = useState<boolean | null>(null);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [saveSuccess, setSaveSuccess] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setStep(1);
    setMaterialName(prefill.materialName);
    setTradeName(prefill.tradeName);
    setConditionLabel(prefill.conditionLabel);
    setQuantityText(prefill.quantityText);
    setCopied(false);
    setConsent(false);
    setSaveError(null);
    setSaveSuccess(null);

    fetch("/api/leads")
      .then((r) => r.json())
      .then((d: { configured?: boolean }) => setLeadsConfigured(Boolean(d.configured)))
      .catch(() => setLeadsConfigured(false));
  }, [open, prefill]);

  if (!open) return null;

  const gstLabel =
    gstStatus === "yes"
      ? "GST Registered (ready for business verification)"
      : gstStatus === "no"
        ? "Not GST Registered"
        : "To be confirmed during registration";

  const generatedListingText = [
    `ScrapSaathi Listing Details (Ready for Recykal.Market)`,
    `--------------------------------------------------`,
    `Material: ${materialName.trim() || "[Add material]"}${tradeName.trim() ? ` (${tradeName.trim()})` : ""}`,
    `Grade / Condition: ${conditionLabel.trim() || "[Add grade/condition]"}`,
    `Packaging: ${packaging}`,
    `Quantity: ${quantityText.trim() || "[Add quantity]"}`,
    ...(prefill.priceBandText
      ? [`Indicative Sample Ref.: ${prefill.priceBandText} (not a live rate or guaranteed offer)`]
      : []),
    `Location (City / Pin): ${city.trim() || "[Add city / pin code]"}`,
    `Storage & Pickup Access: ${storageAccess}`,
    `Seller Name: ${sellerName.trim() || "[Add name]"}`,
    ...(companyName.trim() ? [`Company / Shop: ${companyName.trim()}`] : []),
    `Phone: ${phone.trim() || "[Add 10-digit phone]"}`,
    `GST Status: ${gstLabel}`,
    `Photos: [Attach 3–5 clear photos showing volume & condition]`,
    ...(notes.trim() ? [`Additional Notes: ${notes.trim()}`] : []),
    ...(prefill.isEwaste
      ? [`E-Waste Compliance: Data wiped, intact units — authorized recyclers only`]
      : []),
  ].join("\n");

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(generatedListingText);
      setCopied(true);
      setTimeout(() => setCopied(false), 2200);
    } catch {
      setSaveError("Could not copy automatically — please select and copy the text.");
    }
  }

  async function handleSaveLead() {
    setSaveError(null);
    setSaveSuccess(null);

    if (!sellerName.trim() || !phone.trim() || !city.trim() || !materialName.trim()) {
      setSaveError(
        isHi
          ? "कृपया चरण 2 में नाम, फोन, शहर और सामग्री भरें।"
          : "Please fill in Seller Name, Phone, City, and Material (Steps 1–2) before saving.",
      );
      return;
    }
    if (!consent) {
      setSaveError(
        isHi
          ? "कृपया सेव करने से पहले सहमति बॉक्स चुनें।"
          : "Please check the explicit consent box first.",
      );
      return;
    }

    setSaving(true);
    try {
      const res = await fetch("/api/leads", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: sellerName.trim(),
          phone: phone.trim(),
          city: city.trim(),
          material: tradeName.trim()
            ? `${materialName.trim()} (${tradeName.trim()})`
            : materialName.trim(),
          quantity: `${quantityText.trim() || "Not specified"} | ${conditionLabel.trim() || "Standard"} | ${packaging}`,
          companyName: companyName.trim(),
          gstStatus,
          storageAccess,
          listingSummary: generatedListingText,
          consent: true,
          website: "",
        }),
      });
      const data = (await res.json()) as {
        saved?: boolean;
        message?: string;
        error?: string;
      };
      if (!res.ok || !data.saved) {
        setSaveError(data.error ?? "Lead was NOT saved.");
      } else {
        setSaveSuccess(
          data.message ??
            "Saved privately to your demo lead sheet (with your explicit consent).",
        );
      }
    } catch {
      setSaveError("Network error. Details were NOT saved.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="listing-builder-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-3 sm:p-4 backdrop-blur-[1px]"
    >
      <div className="w-full max-w-lg rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-neutral)] shadow-xl overflow-hidden max-h-[92dvh] flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-[var(--border-neutral)] bg-[var(--brand-mint)] px-4 py-3">
          <div>
            <h2
              id="listing-builder-title"
              className="text-base font-bold text-[var(--brand-forest)]"
            >
              {isHi
                ? "लिस्टिंग तैयार करें (Recykal.Market के लिए)"
                : "Create Listing for Recykal.Market"}
            </h2>
            <p className="text-[11px] text-[var(--text-secondary)]">
              {isHi
                ? `चरण ${step} / 3 — विवरण भरें, कॉपी करें और पंजीकरण करें`
                : `Step ${step} of 3 — Prepare details, copy, and register`}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close listing builder"
            className="rounded-lg p-1.5 text-[var(--text-secondary)] hover:bg-black/5 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Step Progress Bar */}
        <div className="grid grid-cols-3 gap-1 bg-[var(--bg-canvas)] px-4 py-2 border-b border-[var(--border-neutral)]">
          {(
            [
              [1, isHi ? "1. सामग्री" : "1. Material"],
              [2, isHi ? "2. सेलर व पिकअप" : "2. Seller & Pickup"],
              [3, isHi ? "3. कॉपी व रजिस्टर" : "3. Copy & Register"],
            ] as const
          ).map(([num, label]) => (
            <button
              key={num}
              type="button"
              onClick={() => setStep(num)}
              className={`rounded-lg py-1.5 text-[11px] font-semibold transition-colors cursor-pointer ${
                step === num
                  ? "bg-[var(--brand-forest)] text-white"
                  : step > num
                    ? "bg-[var(--brand-mint)] text-[var(--brand-forest)]"
                    : "text-[var(--text-muted)] hover:bg-black/5"
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        {/* Body */}
        <div className="p-4 space-y-3 overflow-y-auto flex-1 text-xs">
          {step === 1 && (
            <div className="space-y-3">
              {prefill.isEwaste && (
                <div className="flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50 p-2.5 text-amber-900">
                  <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5 text-amber-700" />
                  <p>
                    {isHi
                      ? "ई-कचरे को न खोलें/न जलाएं। सौंपने से पहले डेटा मिटाएं और केवल अधिकृत रीसाइक्लर चुनें।"
                      : "Do not dismantle or burn e-waste. Wipe personal/business data and route only via authorized handlers."}
                  </p>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-[var(--text-primary)] mb-1">
                    {isHi ? "सामग्री *" : "Material *"}
                  </label>
                  <input
                    type="text"
                    value={materialName}
                    onChange={(e) => setMaterialName(e.target.value)}
                    placeholder="e.g., OCC Cardboard"
                    className="w-full rounded-xl border border-[var(--border-neutral)] bg-[var(--bg-canvas)] px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-[var(--text-primary)] mb-1">
                    {isHi ? "ट्रेड नाम" : "Trade Name"}
                  </label>
                  <input
                    type="text"
                    value={tradeName}
                    onChange={(e) => setTradeName(e.target.value)}
                    placeholder="e.g., Baled OCC Containers"
                    className="w-full rounded-xl border border-[var(--border-neutral)] bg-[var(--bg-canvas)] px-3 py-2 text-sm"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-[var(--text-primary)] mb-1">
                    {isHi ? "ग्रेड / स्थिति *" : "Grade / Condition *"}
                  </label>
                  <input
                    type="text"
                    value={conditionLabel}
                    onChange={(e) => setConditionLabel(e.target.value)}
                    placeholder="e.g., Dry & loose"
                    className="w-full rounded-xl border border-[var(--border-neutral)] bg-[var(--bg-canvas)] px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-[var(--text-primary)] mb-1">
                    {isHi ? "अनुमानित मात्रा *" : "Quantity *"}
                  </label>
                  <input
                    type="text"
                    value={quantityText}
                    onChange={(e) => setQuantityText(e.target.value)}
                    placeholder={prefill.unit === "piece" ? "e.g., 10 pieces" : "e.g., 100 kg"}
                    className="w-full rounded-xl border border-[var(--border-neutral)] bg-[var(--bg-canvas)] px-3 py-2 text-sm"
                  />
                </div>
              </div>

              <div>
                <label className="block font-semibold text-[var(--text-primary)] mb-1">
                  {isHi ? "पैकेजिंग" : "Packaging"}
                </label>
                <div className="flex flex-wrap gap-2">
                  {["Loose", "Baled", "Bundled", "Sacks / Drums", "Intact Units"].map(
                    (opt) => (
                      <button
                        key={opt}
                        type="button"
                        onClick={() => setPackaging(opt)}
                        className={`rounded-full px-3 py-1.5 text-[11px] font-medium border cursor-pointer ${
                          packaging === opt
                            ? "border-[var(--brand-forest)] bg-[var(--brand-forest)] text-white"
                            : "border-[var(--border-neutral)] bg-[var(--bg-canvas)] text-[var(--text-primary)] hover:bg-[var(--brand-mint)]"
                        }`}
                      >
                        {opt}
                      </button>
                    ),
                  )}
                </div>
              </div>

              <div>
                <label className="block font-semibold text-[var(--text-primary)] mb-1">
                  {isHi ? "अतिरिक्त नोट (नमी, सफाई आदि)" : "Additional Notes (moisture, purity, etc.)"}
                </label>
                <input
                  type="text"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="e.g., Clean, dry, stored indoors, zero contamination"
                  className="w-full rounded-xl border border-[var(--border-neutral)] bg-[var(--bg-canvas)] px-3 py-2 text-sm"
                />
              </div>
            </div>
          )}

          {step === 2 && (
            <div className="space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-[var(--text-primary)] mb-1">
                    {isHi ? "आपका नाम *" : "Full Name *"}
                  </label>
                  <input
                    type="text"
                    value={sellerName}
                    onChange={(e) => setSellerName(e.target.value)}
                    placeholder="e.g., Ramesh Patel (demo)"
                    className="w-full rounded-xl border border-[var(--border-neutral)] bg-[var(--bg-canvas)] px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-[var(--text-primary)] mb-1">
                    {isHi ? "कंपनी / दुकान का नाम" : "Company / Shop Name"}
                  </label>
                  <input
                    type="text"
                    value={companyName}
                    onChange={(e) => setCompanyName(e.target.value)}
                    placeholder="e.g., Patel Packaging"
                    className="w-full rounded-xl border border-[var(--border-neutral)] bg-[var(--bg-canvas)] px-3 py-2 text-sm"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-[var(--text-primary)] mb-1">
                    {isHi ? "फ़ोन नंबर *" : "Phone Number *"}
                  </label>
                  <input
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="10-digit mobile number"
                    className="w-full rounded-xl border border-[var(--border-neutral)] bg-[var(--bg-canvas)] px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-[var(--text-primary)] mb-1">
                    {isHi ? "शहर / पिन कोड *" : "City / Pin Code *"}
                  </label>
                  <input
                    type="text"
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    placeholder="e.g., Ahmedabad, 380009"
                    className="w-full rounded-xl border border-[var(--border-neutral)] bg-[var(--bg-canvas)] px-3 py-2 text-sm"
                  />
                </div>
              </div>

              <div>
                <label className="block font-semibold text-[var(--text-primary)] mb-1">
                  {isHi ? "स्टोरेज व पिकअप पहुंच" : "Storage & Pickup Access"}
                </label>
                <input
                  type="text"
                  value={storageAccess}
                  onChange={(e) => setStorageAccess(e.target.value)}
                  className="w-full rounded-xl border border-[var(--border-neutral)] bg-[var(--bg-canvas)] px-3 py-2 text-sm"
                />
              </div>

              <div>
                <label className="block font-semibold text-[var(--text-primary)] mb-1">
                  {isHi ? "क्या आप GST रजिस्टर्ड हैं?" : "Are you GST registered?"}
                </label>
                <div className="grid grid-cols-3 gap-2">
                  {(
                    [
                      ["yes", isHi ? "हाँ" : "Yes"],
                      ["no", isHi ? "नहीं" : "No"],
                      ["unsure", isHi ? "बाद में बताएं" : "Confirm later"],
                    ] as const
                  ).map(([val, label]) => (
                    <button
                      key={val}
                      type="button"
                      onClick={() => setGstStatus(val)}
                      className={`rounded-xl border py-2 text-xs font-medium cursor-pointer ${
                        gstStatus === val
                          ? "border-[var(--brand-forest)] bg-[var(--brand-mint)] text-[var(--brand-forest)] font-semibold"
                          : "border-[var(--border-neutral)] bg-[var(--bg-canvas)] text-[var(--text-secondary)]"
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>
                <p className="text-[11px] text-[var(--text-muted)] mt-1">
                  {isHi
                    ? "Recykal.Market पर पंजीकरण के दौरान बिजनेस वेरिफिकेशन और GST विवरण मांगा जा सकता है।"
                    : "Recykal.Market may ask for business verification and GST details during seller onboarding."}
                </p>
              </div>
            </div>
          )}

          {step === 3 && (
            <div className="space-y-3">
              {/* Ready Listing Preview */}
              <div className="rounded-xl border border-[var(--brand-mint-border)] bg-[var(--bg-canvas)] p-3 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-bold text-[var(--brand-forest)]">
                    {isHi ? "आपका तैयार लिस्टिंग विवरण" : "Generated Listing Details"}
                  </span>
                  <button
                    type="button"
                    onClick={handleCopy}
                    className="inline-flex items-center gap-1 rounded-lg bg-[var(--brand-forest)] px-3 py-1.5 text-[11px] font-semibold text-white hover:bg-[var(--brand-forest-hover)] cursor-pointer"
                  >
                    {copied ? (
                      <>
                        <Check className="w-3.5 h-3.5" />
                        {isHi ? "कॉपी हो गया!" : "Copied!"}
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5" />
                        {isHi ? "विवरण कॉपी करें" : "Copy Listing Details"}
                      </>
                    )}
                  </button>
                </div>
                <pre className="whitespace-pre-wrap font-mono text-[11px] leading-relaxed text-[var(--text-primary)] bg-white rounded-lg border border-[var(--border-neutral)] p-2.5 max-h-48 overflow-y-auto">
                  {generatedListingText}
                </pre>
              </div>

              {/* Register on Recykal.Market Primary Handoff */}
              <a
                href="https://recykal.market"
                target="_blank"
                rel="noopener noreferrer"
                className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-[var(--brand-forest)] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[var(--brand-forest-hover)] transition-colors"
              >
                {isHi
                  ? "Recykal.Market पर रजिस्टर करें"
                  : "Register on Recykal.Market"}
                <ExternalLink className="w-4 h-4" />
              </a>

              {/* Honest Verification & Onboarding Note */}
              <div className="flex items-start gap-2 rounded-xl border border-[var(--amber-border)] bg-[var(--amber-bg)] p-2.5 text-[11px] text-[var(--amber-text)] leading-relaxed">
                <Info className="w-4 h-4 shrink-0 mt-0.5" />
                <p>
                  {isHi
                    ? "Recykal.Market पर लिस्टिंग से पहले सेलर को रजिस्टर करना होता है। आपको बिजनेस वेरिफिकेशन पूरा करना पड़ सकता है और सामग्री विवरण Recykal की प्रक्रिया के माध्यम से जमा करना होगा। मार्केटप्लेस खरीदार मिलान और संग्रह (collection) में सहायता करता है। ScrapSaathi एक स्वतंत्र असाइनमेंट प्रोटोटाइप है और सीधे Recykal पर पब्लिश नहीं करता।"
                    : "Sellers register on Recykal.Market before creating material listings. You may need to complete business verification and submit your material details through Recykal's onboarding process — the marketplace facilitates buyer matching and collection per its own terms. ScrapSaathi is an independent prototype and does not publish directly to Recykal."}
                </p>
              </div>

              {/* Optional Consent-Based Save to Demo Lead Sheet */}
              <div className="rounded-xl border border-[var(--border-neutral)] bg-[var(--bg-canvas)] p-3 space-y-2">
                <p className="font-semibold text-[var(--text-primary)]">
                  {isHi
                    ? "वैकल्पिक: इसे अपने डेमो लीड शीट में सेव करें"
                    : "Optional: Save to Demo Lead Sheet"}
                </p>

                {leadsConfigured === false && (
                  <div className="flex items-start gap-1.5 text-[11px] text-amber-800 bg-amber-50 border border-amber-200 rounded-lg p-2">
                    <AlertTriangle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                    <span>
                      Lead sheet webhook is not configured (demo-only mode). Nothing will be saved.
                    </span>
                  </div>
                )}

                {saveSuccess && (
                  <div className="flex items-start gap-1.5 text-[11px] text-[var(--brand-forest)] bg-[var(--brand-mint)] border border-[var(--brand-mint-border)] rounded-lg p-2">
                    <CheckCircle2 className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                    <span>{saveSuccess}</span>
                  </div>
                )}

                {saveError && (
                  <div className="text-[11px] text-red-800 bg-red-50 border border-red-200 rounded-lg p-2">
                    {saveError}
                  </div>
                )}

                <label className="flex items-start gap-2 text-[11px] text-[var(--text-secondary)] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={consent}
                    disabled={leadsConfigured === false}
                    onChange={(e) => setConsent(e.target.checked)}
                    className="mt-0.5 accent-[var(--brand-forest)]"
                  />
                  <span>
                    {isHi
                      ? "मैं उपरोक्त जानकारी को अपनी निजी असाइनमेंट Google Sheet में सेव करने की स्पष्ट सहमति देता/देती हूँ। यह आधिकारिक Recykal सबमिशन नहीं है।"
                      : "I explicitly consent to saving these details privately in the assignment demo Google Sheet. I understand this is NOT an official Recykal submission."}
                  </span>
                </label>

                <button
                  type="button"
                  onClick={handleSaveLead}
                  disabled={leadsConfigured !== true || !consent || saving}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--brand-forest)] bg-white px-3.5 py-2 text-xs font-semibold text-[var(--brand-forest)] hover:bg-[var(--brand-mint)] disabled:opacity-45 disabled:cursor-not-allowed cursor-pointer"
                >
                  {saving && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  {isHi ? "सहमति से लीड शीट में सेव करें" : "Save to Demo Lead Sheet"}
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Footer Navigation */}
        <div className="flex items-center justify-between gap-2 border-t border-[var(--border-neutral)] bg-[var(--bg-surface)] px-4 py-3">
          {step > 1 ? (
            <button
              type="button"
              onClick={() => setStep((step - 1) as 1 | 2)}
              className="inline-flex items-center gap-1 rounded-xl border border-[var(--border-neutral)] px-3.5 py-2 text-xs font-semibold text-[var(--text-primary)] hover:bg-[var(--bg-subtle)] cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              {isHi ? "पीछे" : "Back"}
            </button>
          ) : (
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-[var(--border-neutral)] px-3.5 py-2 text-xs font-semibold text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)] cursor-pointer"
            >
              {isHi ? "बंद करें" : "Cancel"}
            </button>
          )}

          {step < 3 ? (
            <button
              type="button"
              onClick={() => setStep((step + 1) as 2 | 3)}
              className="inline-flex items-center gap-1 rounded-xl bg-[var(--brand-forest)] px-4 py-2 text-xs font-semibold text-white hover:bg-[var(--brand-forest-hover)] cursor-pointer"
            >
              {step === 1
                ? isHi
                  ? "आगे: सेलर विवरण"
                  : "Next: Seller & Pickup"
                : isHi
                  ? "लिस्टिंग तैयार करें"
                  : "Generate Listing"}
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          ) : (
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl bg-[var(--bg-subtle)] px-4 py-2 text-xs font-semibold text-[var(--text-primary)] hover:bg-black/10 cursor-pointer"
            >
              {isHi ? "पूर्ण" : "Done"}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

