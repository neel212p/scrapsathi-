"use client";

import { useState } from "react";
import {
  X,
  ArrowRight,
  ArrowLeft,
  Camera,
  Calculator,
  FilePlus2,
  ExternalLink,
  Sparkles,
  Play,
  Globe,
} from "lucide-react";
import { IndicLangCode, Language } from "@/lib/schemas";
import { getUiStrings } from "@/lib/uiTranslations";

interface FeatureTourModalProps {
  open: boolean;
  onClose: () => void;
  onStartDemo: (promptText: string) => void;
  language: Language;
  selectedLang: IndicLangCode;
}

export function FeatureTourModal({
  open,
  onClose,
  onStartDemo,
  language,
  selectedLang,
}: FeatureTourModalProps) {
  const [stepIndex, setStepIndex] = useState(0);
  const isHi = language === "hi";
  const ui = getUiStrings(selectedLang);

  if (!open) return null;

  const steps = [
    {
      icon: <Globe className="w-7 h-7 text-[var(--brand-forest)]" />,
      badge: isHi ? "चरण 1 / 5 • पहचान" : "Step 1 of 5 • Identify",
      title: isHi
        ? "टेक्स्ट, फोटो या आवाज़ से स्क्रैप पहचानें"
        : "Identify Scrap by Text, Photo, or Voice",
      desc: isHi
        ? "English, हिंदी, ગુજરાતી, मराठी, தமிழ் सहित 11 भारतीय भाषाओं में लिखें या बोलें। या फोटो अपलोड करें — ScrapSaathi हमेशा भाव देखने से पहले आपसे पुष्टि लेता है।"
        : "Type or speak in English, Hindi, Hinglish, Gujarati, Marathi, Tamil & 11 Indian languages. Or upload a photo — ScrapSaathi always asks you to confirm before checking prices.",
      example: isHi
        ? "उदाहरण: \"मेरे पास 100 किलो सूखा गत्ता है\" या \"mara 2 kilo lokhand no bhaav\""
        : "Try: \"I have 100 kg of cardboard\" or \"mara 2 kilo lokhand no bhaav\"",
      accent: "bg-emerald-50 border-emerald-200",
    },
    {
      icon: <Calculator className="w-7 h-7 text-[var(--brand-forest)]" />,
      badge: isHi ? "चरण 2 / 5 • सैंपल भाव" : "Step 2 of 5 • Indicative Pricing",
      title: isHi
        ? "लाइव Google Sheet से सटीक गणना"
        : "Exact Math from a Live Price Sheet",
      desc: isHi
        ? "कोई अनुमान नहीं! ScrapSaathi स्थिति/ग्रेड पूछता है (जैसे खुला बनाम बेल गत्ता), टन को किलो में बदलता है और लाइव Google Sheet की 39 पंक्तियों से सटीक कुल मूल्य दिखाता है।"
        : "No AI guesswork! ScrapSaathi clarifies grade/condition (e.g., loose vs. baled OCC), converts tonnes to kg, and calculates exact INR totals deterministically from the 39-row Google Sheet.",
      example: isHi
        ? "सभी भाव संकेतात्मक सैंपल हैं — लाइव रेट या गारंटीड ऑफर नहीं।"
        : "All prices are clearly marked as indicative sample bands — never guaranteed live offers.",
      accent: "bg-sky-50 border-sky-200",
    },
    {
      icon: <Camera className="w-7 h-7 text-[var(--brand-forest)]" />,
      badge: isHi ? "चरण 3 / 5 • अलग-अलग टैब" : "Step 3 of 5 • Separated Features",
      title: isHi
        ? "चैट, लिस्टिंग और FAQ — साफ अलग टैब में"
        : "Chat, Listing & FAQs — Neatly Separated",
      desc: isHi
        ? "ऊपर दिए गए 3 साफ टैब से आप कभी भी चैट में भाव पूछ सकते हैं, सीधे FAQ पढ़ सकते हैं या 3-स्टेप लिस्टिंग बिल्डर खोल सकते हैं।"
        : "Use the 3 clean top tabs anytime to ask prices in Chat, browse approved FAQs, or jump directly into the 3-step Listing Builder.",
      example: isHi
        ? "कोई भी सामग्री या सवाल सीधे चैट में लिखें या बोलें।"
        : "Ask for any material rate directly inside Chat — no cluttered tables.",
      accent: "bg-amber-50 border-amber-200",
    },
    {
      icon: <FilePlus2 className="w-7 h-7 text-[var(--brand-forest)]" />,
      badge: isHi ? "चरण 4 / 5 • लिस्टिंग बिल्डर" : "Step 4 of 5 • Listing Builder",
      title: isHi
        ? "लिस्टिंग तैयार करें और एक क्लिक में कॉपी करें"
        : "Build Your Listing & Copy in One Tap",
      desc: isHi
        ? "चैट की सामग्री व मात्रा अपने-आप भर जाती है। पैकेजिंग, शहर, पिकअप पहुंच और GST स्थिति जोड़ें — फिर तैयार ड्राफ्ट को कॉपी करें।"
        : "Your confirmed material & quantity auto-fill. Add packaging, city, pickup access, and GST status — then generate and copy a complete marketplace-ready listing draft.",
      example: isHi
        ? "वैकल्पिक: केवल स्पष्ट सहमति देने पर ही डेमो Google Sheet में सेव होता है।"
        : "Optional: save details to the demo lead sheet only after explicit consent.",
      accent: "bg-purple-50 border-purple-200",
    },
    {
      icon: <ExternalLink className="w-7 h-7 text-[var(--brand-forest)]" />,
      badge: isHi ? "चरण 5 / 5 • मार्केटप्लेस हैंडऑफ" : "Step 5 of 5 • Recykal.Market",
      title: isHi
        ? "Recykal.Market पर रजिस्टर करें"
        : "Hand Off to Recykal.Market",
      desc: isHi
        ? "लिस्टिंग कॉपी करने के बाद सीधे Recykal.Market पर सेलर रजिस्ट्रेशन खोलें। वहां बिजनेस वेरिफिकेशन पूरा कर सामग्री विवरण जमा करें — मार्केटप्लेस खरीदार मिलान और संग्रह की सुविधा देता है।"
        : "After copying your listing, click Register on Recykal.Market. Sellers register and may complete business verification before listing — the marketplace facilitates buyer matching & collection.",
      example: isHi
        ? "तैयार हैं? नीचे लाइव डेमो चलाएं और सब खुद देखें!"
        : "Ready? Run a live demo prompt below to see it in action!",
      accent: "bg-[var(--brand-mint)] border-[var(--brand-mint-border)]",
    },
  ];

  const current = steps[stepIndex];
  const isLast = stepIndex === steps.length - 1;

  function handleClose() {
    setStepIndex(0);
    onClose();
  }

  function handleRunDemo() {
    setStepIndex(0);
    onStartDemo(ui.demoPrompt);
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="feature-tour-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-3 sm:p-4 backdrop-blur-[2px]"
    >
      <div className="w-full max-w-md rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-neutral)] shadow-2xl overflow-hidden flex flex-col">
        {/* Top Header */}
        <div className="flex items-center justify-between bg-[var(--brand-forest)] px-4 py-3 text-white">
          <div className="flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-[#c7ebd5]" />
            <h2 id="feature-tour-title" className="text-sm font-bold">
              {isHi
                ? "ScrapSaathi कैसे काम करता है (डेमो टूर)"
                : "How ScrapSaathi Works — Quick Tour"}
            </h2>
          </div>
          <button
            type="button"
            onClick={handleClose}
            aria-label="Close tour"
            className="rounded-lg p-1 text-white/80 hover:bg-white/15 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Step Content */}
        <div className="p-5 space-y-4">
          <div className="flex items-center justify-between">
            <span className="rounded-full bg-[var(--brand-mint)] border border-[var(--brand-mint-border)] px-2.5 py-0.5 text-[11px] font-semibold text-[var(--brand-forest)]">
              {current.badge}
            </span>
            <button
              type="button"
              onClick={handleClose}
              className="text-[11px] font-medium text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer"
            >
              {isHi ? "छोड़ें" : "Skip"}
            </button>
          </div>

          <div
            className={`flex h-14 w-14 items-center justify-center rounded-2xl border ${current.accent}`}
          >
            {current.icon}
          </div>

          <div className="space-y-1.5">
            <h3 className="text-lg font-bold text-[var(--brand-forest)] leading-snug">
              {current.title}
            </h3>
            <p className="text-sm text-[var(--text-secondary)] leading-relaxed">
              {current.desc}
            </p>
          </div>

          <div className="rounded-xl border border-[var(--border-neutral)] bg-[var(--bg-canvas)] px-3.5 py-2.5 text-xs text-[var(--text-primary)] font-medium">
            {current.example}
          </div>

          {/* Progress Dots */}
          <div className="flex items-center justify-center gap-1.5 pt-1">
            {steps.map((_, idx) => (
              <button
                key={idx}
                type="button"
                aria-label={`Go to step ${idx + 1}`}
                onClick={() => setStepIndex(idx)}
                className={`h-2 rounded-full transition-all cursor-pointer ${
                  idx === stepIndex
                    ? "w-6 bg-[var(--brand-forest)]"
                    : "w-2 bg-[var(--border-neutral)] hover:bg-[var(--brand-leaf)]/40"
                }`}
              />
            ))}
          </div>
        </div>

        {/* Footer Buttons */}
        <div className="flex items-center justify-between gap-2 border-t border-[var(--border-neutral)] bg-[var(--bg-canvas)] px-4 py-3">
          {stepIndex > 0 ? (
            <button
              type="button"
              onClick={() => setStepIndex(stepIndex - 1)}
              className="inline-flex items-center gap-1 rounded-xl border border-[var(--border-neutral)] bg-white px-3.5 py-2 text-xs font-semibold text-[var(--text-primary)] hover:bg-[var(--bg-subtle)] cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              {isHi ? "पीछे" : "Back"}
            </button>
          ) : (
            <button
              type="button"
              onClick={handleRunDemo}
              className="inline-flex items-center gap-1 rounded-xl border border-[var(--brand-mint-border)] bg-[var(--brand-mint)] px-3 py-2 text-xs font-semibold text-[var(--brand-forest)] hover:bg-[#d6ebdd] cursor-pointer"
            >
              <Play className="w-3 h-3" />
              {isHi ? "सीधे डेमो चलाएं" : "Skip to Live Demo"}
            </button>
          )}

          {isLast ? (
            <button
              type="button"
              onClick={handleRunDemo}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--brand-forest)] px-4 py-2 text-xs font-semibold text-white hover:bg-[var(--brand-forest-hover)] cursor-pointer"
            >
              <Play className="w-3.5 h-3.5" />
              {isHi ? "लाइव डेमो शुरू करें" : "Run Live Demo Chat"}
            </button>
          ) : (
            <button
              type="button"
              onClick={() => setStepIndex(stepIndex + 1)}
              className="inline-flex items-center gap-1 rounded-xl bg-[var(--brand-forest)] px-4 py-2 text-xs font-semibold text-white hover:bg-[var(--brand-forest-hover)] cursor-pointer"
            >
              {isHi ? "आगे" : "Next"}
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

