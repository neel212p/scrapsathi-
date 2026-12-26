"use client";

import { useEffect, useState } from "react";
import { X, AlertTriangle, CheckCircle2, Loader2 } from "lucide-react";
import { Language } from "@/lib/schemas";

interface LeadFormProps {
  open: boolean;
  onClose: () => void;
  language: Language;
  prefillMaterial: string;
  prefillQuantity: string;
}

export function LeadForm({
  open,
  onClose,
  language,
  prefillMaterial,
  prefillQuantity,
}: LeadFormProps) {
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [city, setCity] = useState("");
  const [material, setMaterial] = useState(prefillMaterial);
  const [quantity, setQuantity] = useState(prefillQuantity);
  const [consent, setConsent] = useState(false);
  const [configured, setConfigured] = useState<boolean | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setMaterial(prefillMaterial);
    setQuantity(prefillQuantity);
    setError(null);
    setSuccessMsg(null);

    fetch("/api/leads")
      .then((r) => r.json())
      .then((data: { configured?: boolean }) => {
        setConfigured(Boolean(data.configured));
      })
      .catch(() => setConfigured(false));
  }, [open, prefillMaterial, prefillQuantity]);

  if (!open) return null;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSuccessMsg(null);
    setSubmitting(true);

    try {
      const res = await fetch("/api/leads", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          phone,
          city,
          material,
          quantity,
          consent,
          website: "",
        }),
      });
      const data = (await res.json()) as {
        saved?: boolean;
        message?: string;
        error?: string;
      };
      if (!res.ok || !data.saved) {
        setError(data.error ?? "Lead could not be saved.");
      } else {
        setSuccessMsg(
          data.message ?? "Demo lead saved privately to Google Sheets.",
        );
        setName("");
        setPhone("");
        setCity("");
        setConsent(false);
      }
    } catch {
      setError("Network error. Your details were NOT saved.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="lead-form-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-[1px]"
    >
      <div className="w-full max-w-md rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-neutral)] shadow-xl overflow-hidden max-h-[92dvh] flex flex-col">
        <div className="flex items-center justify-between border-b border-[var(--border-neutral)] bg-[var(--brand-mint)] px-4 py-3">
          <div>
            <h2
              id="lead-form-title"
              className="text-base font-bold text-[var(--brand-forest)]"
            >
              {language === "hi"
                ? "सहायता का अनुरोध करें (डेमो)"
                : "Request Assistance (Demo)"}
            </h2>
            <p className="text-[11px] text-[var(--text-secondary)]">
              {language === "hi"
                ? "असाइनमेंट डेमो फॉर्म — आधिकारिक Recykal आउटरीच नहीं।"
                : "Assignment demo form — not official Recykal outreach."}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close form"
            className="rounded-lg p-1.5 text-[var(--text-secondary)] hover:bg-black/5 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-4 space-y-3 overflow-y-auto">
          {configured === false && (
            <div className="flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900">
              <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-amber-700" />
              <p>
                {language === "hi"
                  ? "इस डिप्लॉयमेंट में Google Sheets स्टोरेज कॉन्फ़िगर नहीं है (demo-only मोड)। सबमिशन बंद है और कोई डेटा सेव नहीं होगा।"
                  : "Google Sheets storage is not configured in this deployment (demo-only mode). Submission is disabled and no details will be saved."}
              </p>
            </div>
          )}

          {successMsg && (
            <div className="flex items-start gap-2 rounded-xl border border-[var(--brand-mint-border)] bg-[var(--brand-mint)] p-3 text-xs text-[var(--brand-forest)]">
              <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
              <p>{successMsg}</p>
            </div>
          )}

          {error && (
            <div className="rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-800">
              {error}
            </div>
          )}

          <div>
            <label
              htmlFor="lead-name"
              className="block text-xs font-semibold text-[var(--text-primary)] mb-1"
            >
              {language === "hi" ? "नाम *" : "Name *"}
            </label>
            <input
              id="lead-name"
              type="text"
              required
              disabled={configured === false}
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder={language === "hi" ? "आपका नाम (काल्पनिक/डेमो)" : "Your name (use fictional for demo)"}
              className="w-full rounded-xl border border-[var(--border-neutral)] bg-[var(--bg-canvas)] px-3 py-2 text-sm disabled:opacity-60"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label
                htmlFor="lead-phone"
                className="block text-xs font-semibold text-[var(--text-primary)] mb-1"
              >
                {language === "hi" ? "फ़ोन नंबर *" : "Phone *"}
              </label>
              <input
                id="lead-phone"
                type="tel"
                required
                disabled={configured === false}
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="9876543210"
                className="w-full rounded-xl border border-[var(--border-neutral)] bg-[var(--bg-canvas)] px-3 py-2 text-sm disabled:opacity-60"
              />
            </div>
            <div>
              <label
                htmlFor="lead-city"
                className="block text-xs font-semibold text-[var(--text-primary)] mb-1"
              >
                {language === "hi" ? "शहर *" : "City *"}
              </label>
              <input
                id="lead-city"
                type="text"
                required
                disabled={configured === false}
                value={city}
                onChange={(e) => setCity(e.target.value)}
                placeholder={language === "hi" ? "जैसे पुणे, मुंबई" : "e.g., Hyderabad, Pune"}
                className="w-full rounded-xl border border-[var(--border-neutral)] bg-[var(--bg-canvas)] px-3 py-2 text-sm disabled:opacity-60"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label
                htmlFor="lead-material"
                className="block text-xs font-semibold text-[var(--text-primary)] mb-1"
              >
                {language === "hi" ? "सामग्री *" : "Material *"}
              </label>
              <input
                id="lead-material"
                type="text"
                required
                disabled={configured === false}
                value={material}
                onChange={(e) => setMaterial(e.target.value)}
                placeholder="e.g., OCC Cardboard"
                className="w-full rounded-xl border border-[var(--border-neutral)] bg-[var(--bg-canvas)] px-3 py-2 text-sm disabled:opacity-60"
              />
            </div>
            <div>
              <label
                htmlFor="lead-quantity"
                className="block text-xs font-semibold text-[var(--text-primary)] mb-1"
              >
                {language === "hi" ? "मात्रा (वैकल्पिक)" : "Quantity (optional)"}
              </label>
              <input
                id="lead-quantity"
                type="text"
                disabled={configured === false}
                value={quantity}
                onChange={(e) => setQuantity(e.target.value)}
                placeholder="e.g., 100 kg"
                className="w-full rounded-xl border border-[var(--border-neutral)] bg-[var(--bg-canvas)] px-3 py-2 text-sm disabled:opacity-60"
              />
            </div>
          </div>

          <label className="flex items-start gap-2 pt-1 text-xs text-[var(--text-secondary)] cursor-pointer">
            <input
              type="checkbox"
              required
              disabled={configured === false}
              checked={consent}
              onChange={(e) => setConsent(e.target.checked)}
              className="mt-0.5 rounded border-[var(--border-neutral)] accent-[var(--brand-forest)]"
            />
            <span>
              {language === "hi"
                ? "मैं इस असाइनमेंट प्रोटोटाइप के लिए अपने डेमो विवरण को निजी Google Sheet में सेव करने की सहमति देता/देती हूँ। यह आधिकारिक Recykal पूछताछ नहीं है।"
                : "I consent to saving these demo details privately in the assignment Google Sheet. I understand this is not an official Recykal inquiry."}
            </span>
          </label>

          <div className="flex items-center justify-end gap-2 pt-2 border-t border-[var(--border-neutral)]">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-[var(--border-neutral)] px-4 py-2 text-xs font-semibold text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)] cursor-pointer"
            >
              {language === "hi" ? "बंद करें" : "Close"}
            </button>
            <button
              type="submit"
              disabled={configured !== true || submitting}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--brand-forest)] px-4 py-2 text-xs font-semibold text-white hover:bg-[var(--brand-forest-hover)] disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
            >
              {submitting && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
              {language === "hi" ? "डेमो अनुरोध भेजें" : "Submit demo request"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

