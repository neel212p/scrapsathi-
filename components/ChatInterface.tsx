"use client";

import React, { useEffect, useRef, useState } from "react";
import {
  RotateCcw,
  Send,
  FileText,
  Package,
  Wrench,
  Cpu,
  Mic,
  MicOff,
  Camera,
  Download,
  X,
  Loader2,
  MessageSquare,
  FilePlus2,
  HelpCircle,
  Play,
  Sparkles,
} from "lucide-react";
import {
  ChatResponse,
  ConversationState,
  IndicLangCode,
  Language,
  PhotoIdentifyResponse,
  PriceCard as PriceCardType,
  QuickReply,
  ScrapCategory,
} from "@/lib/schemas";
import { ChatMessage, UIMessage } from "./ChatMessage";
import { LanguageToggle } from "./LanguageToggle";
import { LeadForm } from "./LeadForm";
import { ListingBuilderModal, ListingPrefill } from "./ListingBuilderModal";
import { FeatureTourModal } from "./FeatureTourModal";
import {
  FaqRowView,
  FaqsTab,
  ListingHubTab,
} from "./FeatureTabsPanel";
import { getUiStrings } from "@/lib/uiTranslations";

type ActiveTab = "chat" | "listing" | "faqs";

export interface CatalogSummaryItem {
  material_id: string;
  material_name: string;
  category: ScrapCategory;
  conditions: Array<{
    condition: string;
    grade: string;
    unit: "kg" | "piece";
  }>;
}

interface ChatInterfaceProps {
  catalog: CatalogSummaryItem[];
  faqs: FaqRowView[];
  totalRows: number;
  distinctMaterials: number;
}

interface SpeechRecognitionAlternativeLike {
  transcript: string;
}
interface SpeechRecognitionResultLike {
  0: SpeechRecognitionAlternativeLike;
}
interface SpeechRecognitionEventLike {
  results: ArrayLike<SpeechRecognitionResultLike>;
}
interface SpeechRecognitionLike {
  lang: string;
  interimResults: boolean;
  maxAlternatives: number;
  onresult: ((ev: SpeechRecognitionEventLike) => void) | null;
  onerror: ((ev: { error: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

const INITIAL_STATE: ConversationState = {
  language: "en",
  material_id: null,
  condition: null,
  quantity: null,
  unit: null,
  pending_question: "none",
  candidate_ids: [],
  photo_suggested_material_id: null,
};

function makeWelcomeMessage(code: IndicLangCode): UIMessage {
  const ui = getUiStrings(code);
  return {
    id: "welcome",
    role: "assistant",
    text: ui.welcomeMessage,
    quickReplies: [
      { label: ui.qCardboard, value: ui.demoPrompt },
      { label: ui.qBaled, value: "What is the price of dry baled cardboard?" },
      { label: ui.qPet, value: "I have 200 kg of clean sorted PET bottles" },
      { label: ui.qSell, value: "How do I sell my scrap?" },
    ],
  };
}

export function ChatInterface({
  catalog,
  faqs,
  totalRows,
  distinctMaterials,
}: ChatInterfaceProps) {
  const [activeTab, setActiveTab] = useState<ActiveTab>("chat");
  const [tourOpen, setTourOpen] = useState(false);
  const [language, setLanguage] = useState<Language>("en");
  const [selectedLang, setSelectedLang] = useState<IndicLangCode>("en-IN");
  const ui = getUiStrings(selectedLang);
  const [state, setState] = useState<ConversationState>(INITIAL_STATE);
  const [messages, setMessages] = useState<UIMessage[]>([
    makeWelcomeMessage("en-IN"),
  ]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [lastFailedInput, setLastFailedInput] = useState<string | null>(null);
  const [showFallbackSelector, setShowFallbackSelector] = useState(false);
  const [selectedMatId, setSelectedMatId] = useState(catalog[0]?.material_id ?? "");
  const [selectedCondition, setSelectedCondition] = useState(
    catalog[0]?.conditions[0]?.condition ?? "",
  );

  // Modals
  const [leadOpen, setLeadOpen] = useState(false);
  const [listingOpen, setListingOpen] = useState(false);

  // Show the step-by-step Feature Tour once automatically for first-time visitors
  useEffect(() => {
    try {
      const seen = window.localStorage.getItem("scrapsathi_tour_seen_v1");
      if (!seen) {
        setTourOpen(true);
      }
    } catch {
      // ignore storage restrictions
    }
  }, []);

  function closeTour() {
    setTourOpen(false);
    try {
      window.localStorage.setItem("scrapsathi_tour_seen_v1", "1");
    } catch {
      // ignore
    }
  }
  const [listingPrefill, setListingPrefill] = useState<ListingPrefill>({
    materialName: "",
    tradeName: "",
    conditionLabel: "",
    quantityText: "",
    unit: "kg",
    priceBandText: "",
    isEwaste: false,
  });
  const [aboutOpen, setAboutOpen] = useState(false);
  const [sheetStatus, setSheetStatus] = useState<{
    cacheTtlSeconds: number;
    prices: { source: string; rowCount: number; lastSyncedAt: string | null; lastError: string | null };
    faqs: { source: string; rowCount: number; lastSyncedAt: string | null; lastError: string | null };
    listingGuide: { source: string; rowCount: number; lastSyncedAt: string | null; lastError: string | null };
  } | null>(null);
  const [refreshingSheets, setRefreshingSheets] = useState(false);

  async function loadSheetStatus(forceRefresh = false) {
    setRefreshingSheets(true);
    try {
      const res = await fetch(
        forceRefresh ? "/api/data/status?refresh=1" : "/api/data/status",
      );
      if (res.ok) {
        const data = await res.json();
        setSheetStatus(data);
      }
    } catch {
      // ignore network error
    } finally {
      setRefreshingSheets(false);
    }
  }

  useEffect(() => {
    if (aboutOpen) {
      loadSheetStatus(false);
    }
  }, [aboutOpen]);

  // Voice support (hidden when unsupported)
  const [speechSupported, setSpeechSupported] = useState(false);
  const [listening, setListening] = useState(false);
  const [voiceError, setVoiceError] = useState<string | null>(null);
  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const scrollEndRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    const win = window as unknown as {
      SpeechRecognition?: new () => SpeechRecognitionLike;
      webkitSpeechRecognition?: new () => SpeechRecognitionLike;
    };
    setSpeechSupported(Boolean(win.SpeechRecognition || win.webkitSpeechRecognition));
  }, []);

  useEffect(() => {
    scrollEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, loading]);

  const selectedMaterial = catalog.find((c) => c.material_id === selectedMatId);

  function handleLanguageChange(nextCode: IndicLangCode) {
    setSelectedLang(nextCode);
    const baseLang: Language = nextCode === "hi-IN" ? "hi" : "en";
    setLanguage(baseLang);
    setState((prev) => ({ ...prev, language: baseLang }));
    if (messages.length === 1 && messages[0].id === "welcome") {
      setMessages([makeWelcomeMessage(nextCode)]);
    }
  }

  function handleReset() {
    setState({ ...INITIAL_STATE, language });
    setMessages([makeWelcomeMessage(selectedLang)]);
    setInput("");
    setLastFailedInput(null);
    setShowFallbackSelector(false);
    setVoiceError(null);
    inputRef.current?.focus();
  }

  async function sendChat(
    text: string,
    opts?: {
      displayText?: string;
      action?: {
        type:
          | "select_material"
          | "select_condition"
          | "select_marketplace"
          | "confirm_photo"
          | "reject_photo";
        material_id?: string;
        condition?: string;
        marketplace_id?: string;
      };
    },
  ) {
    const trimmed = text.trim();
    if (!trimmed || loading) return;

    const userBubble: UIMessage = {
      id: `u-${Date.now()}`,
      role: "user",
      text: opts?.displayText ?? trimmed,
    };

    setMessages((prev) => [...prev, userBubble]);
    setInput("");
    setLoading(true);
    setLastFailedInput(null);
    setVoiceError(null);

    const history = messages.slice(-6).map((m) => ({
      role: m.role,
      text: m.text.slice(0, 400),
    }));

    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          message: trimmed,
          state: { ...state, language },
          language:
            selectedLang === "en-IN" || selectedLang === "hi-IN"
              ? language
              : undefined,
          preferred_lang: selectedLang,
          history,
          action: opts?.action,
        }),
      });

      if (!res.ok) {
        const errData = (await res.json().catch(() => ({}))) as { error?: string };
        throw new Error(errData.error ?? `Server error (${res.status})`);
      }

      const data = (await res.json()) as ChatResponse;
      setState(data.state);
      const isRegionalResponse = Boolean(
        data.detected_lang &&
          data.detected_lang !== "en-IN" &&
          data.detected_lang !== "hi-IN",
      );
      if (isRegionalResponse && data.detected_lang) {
        // Keep the user's regional language locked across all follow-up turns
        // whether translated by Sarvam OR the Gemini/Groq fallback!
        setSelectedLang(data.detected_lang);
      } else if (!isRegionalResponse && data.state.language !== language) {
        setLanguage(data.state.language);
        if (selectedLang === "en-IN" || selectedLang === "hi-IN") {
          setSelectedLang(data.state.language === "hi" ? "hi-IN" : "en-IN");
        }
      }
      setShowFallbackSelector(Boolean(data.showFallbackSelector));

      setMessages((prev) => [
        ...prev,
        {
          id: `a-${Date.now()}`,
          role: "assistant",
          text: data.message,
          priceCard: data.priceCard,
          listingGuide: data.listingGuide,
          quickReplies: data.quickReplies,
          showLeadCta: data.showLeadCta,
          isFallback: data.mode === "fallback_deterministic",
          aiMode: data.mode,
          sarvamTranslated: Boolean(data.sarvam_translated),
          detectedLang: data.detected_lang,
        },
      ]);
    } catch (err) {
      setLastFailedInput(trimmed);
      setMessages((prev) => [
        ...prev,
        {
          id: `e-${Date.now()}`,
          role: "assistant",
          text:
            err instanceof Error
              ? err.message
              : language === "hi"
                ? "कनेक्शन में समस्या आई। कृपया पुनः प्रयास करें।"
                : "Connection error. Please try again.",
          isError: true,
        },
      ]);
    } finally {
      setLoading(false);
    }
  }

  function openListingBuilder(card?: PriceCardType) {
    const latestCard =
      card ??
      [...messages].reverse().find((m) => m.priceCard)?.priceCard ??
      null;
    if (latestCard) {
      const bandText =
        latestCard.min_price_inr === latestCard.max_price_inr
          ? `₹${latestCard.min_price_inr}/${latestCard.unit}`
          : `₹${latestCard.min_price_inr}–₹${latestCard.max_price_inr}/${latestCard.unit}`;
      const qtyStr =
        latestCard.quantity_original !== null
          ? `${latestCard.quantity_original} ${latestCard.unit_original ?? latestCard.unit}`
          : state.quantity !== null
            ? `${state.quantity} ${state.unit ?? latestCard.unit}`
            : "";
      setListingPrefill({
        materialName: latestCard.material_name,
        tradeName: latestCard.trade_name,
        conditionLabel: latestCard.condition_label,
        quantityText: qtyStr,
        unit: latestCard.unit,
        priceBandText: bandText,
        isEwaste: latestCard.category === "e_waste",
      });
    } else {
      const matMeta = catalog.find((c) => c.material_id === state.material_id);
      setListingPrefill({
        materialName: matMeta?.material_name ?? "",
        tradeName: "",
        conditionLabel: state.condition?.replace(/_/g, " ") ?? "",
        quantityText:
          state.quantity !== null ? `${state.quantity} ${state.unit ?? "kg"}` : "",
        unit: matMeta?.conditions[0]?.unit ?? "kg",
        priceBandText: "",
        isEwaste: matMeta?.category === "e_waste",
      });
    }
    setListingOpen(true);
  }

  function handleQuickReply(reply: QuickReply) {
    if (reply.value === "__confirm_photo__") {
      sendChat("Confirm photo material", {
        displayText: reply.label,
        action: { type: "confirm_photo" },
      });
      return;
    }
    if (reply.value === "__reject_photo__") {
      sendChat("Reject photo suggestion", {
        displayText: reply.label,
        action: { type: "reject_photo" },
      });
      return;
    }
    if (reply.value.startsWith("__marketplace__:")) {
      const mpId = reply.value.replace("__marketplace__:", "");
      sendChat(`How to list on ${reply.label}`, {
        displayText: reply.label,
        action: { type: "select_marketplace", marketplace_id: mpId },
      });
      return;
    }
    sendChat(reply.value, { displayText: reply.label });
  }

  function handleFallbackLookup() {
    if (!selectedMatId) return;
    const mat = catalog.find((c) => c.material_id === selectedMatId);
    const label = mat
      ? `${mat.material_name} (${selectedCondition.replace(/_/g, " ")})`
      : selectedMatId;
    sendChat(label, {
      action: {
        type: "select_condition",
        material_id: selectedMatId,
        condition: selectedCondition,
      },
    });
  }

  async function handlePhotoSelected(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file || loading) return;

    const previewUrl = URL.createObjectURL(file);
    setMessages((prev) => [
      ...prev,
      {
        id: `u-img-${Date.now()}`,
        role: "user",
        text:
          language === "hi"
            ? "इस स्क्रैप की फोटो पहचानें:"
            : "Please identify this scrap photo:",
        imagePreviewUrl: previewUrl,
      },
    ]);
    setLoading(true);

    try {
      const formData = new FormData();
      formData.append("image", file);
      formData.append("language", language);
      formData.append("state", JSON.stringify(state));

      const res = await fetch("/api/identify", {
        method: "POST",
        body: formData,
      });
      const data = (await res.json()) as PhotoIdentifyResponse & { error?: string };

      if (!res.ok) {
        throw new Error(data.error ?? "Photo analysis failed.");
      }

      setState(data.state);
      setMessages((prev) => [
        ...prev,
        {
          id: `a-img-${Date.now()}`,
          role: "assistant",
          text: data.message,
          quickReplies: data.quickReplies,
        },
      ]);
    } catch (err) {
      setMessages((prev) => [
        ...prev,
        {
          id: `e-img-${Date.now()}`,
          role: "assistant",
          text:
            err instanceof Error
              ? err.message
              : "Could not analyze image. Please type the material name instead.",
          isError: true,
        },
      ]);
    } finally {
      setLoading(false);
    }
  }

  function toggleVoice() {
    if (listening && recognitionRef.current) {
      recognitionRef.current.stop();
      setListening(false);
      return;
    }

    const win = window as unknown as {
      SpeechRecognition?: new () => SpeechRecognitionLike;
      webkitSpeechRecognition?: new () => SpeechRecognitionLike;
    };
    const SpeechRec = win.SpeechRecognition || win.webkitSpeechRecognition;
    if (!SpeechRec) return;

    setVoiceError(null);
    const recognition = new SpeechRec();
    recognition.lang = selectedLang === "od-IN" ? "or-IN" : selectedLang;
    recognition.interimResults = false;
    recognition.maxAlternatives = 1;

    recognition.onresult = (event) => {
      const transcript = event.results[0]?.[0]?.transcript ?? "";
      if (transcript) {
        setInput((prev) => (prev ? `${prev} ${transcript}` : transcript));
        inputRef.current?.focus();
      }
    };
    recognition.onerror = (ev) => {
      setListening(false);
      setVoiceError(
        ev.error === "not-allowed"
          ? language === "hi"
            ? "माइक्रोफ़ोन अनुमति अस्वीकृत है। कृपया टाइप करके पूछें।"
            : "Microphone permission denied. Please type your message instead."
          : language === "hi"
            ? "आवाज़ समझ नहीं आई। कृपया दोबारा बोलें या टाइप करें।"
            : "Could not capture speech. Please try again or type instead.",
      );
    };
    recognition.onend = () => {
      setListening(false);
    };

    recognitionRef.current = recognition;
    setListening(true);
    recognition.start();
  }

  const categoryShortcuts: Array<{
    key: ScrapCategory;
    label: string;
    icon: React.ReactNode;
    accent: string;
    prompt: string;
  }> = [
    {
      key: "paper",
      label: ui.catPaper,
      icon: <FileText className="w-3.5 h-3.5" />,
      accent: "text-amber-700 bg-amber-50",
      prompt: language === "hi" ? "कागज स्क्रैप के भाव" : "I have paper scrap",
    },
    {
      key: "plastic",
      label: ui.catPlastic,
      icon: <Package className="w-3.5 h-3.5" />,
      accent: "text-sky-700 bg-sky-50",
      prompt: language === "hi" ? "मेरे पास प्लास्टिक कचरा है" : "I have plastic waste",
    },
    {
      key: "metal",
      label: ui.catMetal,
      icon: <Wrench className="w-3.5 h-3.5" />,
      accent: "text-slate-700 bg-slate-100",
      prompt: language === "hi" ? "मेरे पास धातु स्क्रैप है" : "I have metal scrap",
    },
    {
      key: "e_waste",
      label: ui.catEwaste,
      icon: <Cpu className="w-3.5 h-3.5" />,
      accent: "text-emerald-700 bg-emerald-50",
      prompt: language === "hi" ? "मेरे पास ई-कचरा है" : "I have e-waste",
    },
  ];

  const prefillMaterial =
    catalog.find((c) => c.material_id === state.material_id)?.material_name ?? "";
  const prefillQuantity =
    state.quantity !== null ? `${state.quantity} ${state.unit ?? "kg"}` : "";

  return (
    <div className="min-h-dvh w-full flex justify-center sm:py-3 sm:px-3">
      <div className="flex flex-col h-dvh sm:h-[calc(100dvh-1.5rem)] w-full sm:max-w-3xl sm:rounded-3xl sm:border sm:border-[var(--border-neutral)] bg-[var(--bg-canvas)] text-[var(--text-primary)] overflow-hidden app-shell">
        {/* Header */}
        <header className="shrink-0 header-gradient text-white shadow-sm z-20">
          <div className="px-3.5 sm:px-5 h-[60px] flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            {/* Original geometric leaf-recycle SVG brand icon */}
            <div
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white/15 border border-white/20"
              aria-hidden="true"
            >
              <svg
                viewBox="0 0 24 24"
                className="w-5 h-5 text-[#c7ebd5]"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="M12 3a9 9 0 0 1 7.8 4.5" />
                <polyline points="20 3 20 8 15 8" />
                <path d="M21 12a9 9 0 0 1-9 9c-3.8 0-7-2.4-8.3-5.7" />
                <path d="M7.5 14.5c2.2-4.8 6.5-5.5 8.5-5.5-0.2 3.2-2.2 6.8-6.5 7.5" />
              </svg>
            </div>
            <div className="min-w-0 leading-tight">
              <h1 className="text-base font-bold tracking-tight truncate">
                ScrapSaathi
              </h1>
              <p className="text-[11px] text-[#c7ebd5] truncate">
                {ui.tagline}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setTourOpen(true)}
              aria-label={language === "hi" ? "डेमो टूर" : "Demo tour"}
              title={language === "hi" ? "स्टेप-बाय-स्टेप डेमो देखें" : "Watch step-by-step demo"}
              className="inline-flex h-8 items-center gap-1 rounded-full border border-white/25 bg-white/10 px-2.5 text-[11px] font-semibold text-white hover:bg-white/20 transition-colors cursor-pointer"
            >
              <Play className="w-3 h-3" />
              <span className="hidden xs:inline sm:inline">{ui.demoBtn}</span>
            </button>
            <LanguageToggle selectedLang={selectedLang} onChange={handleLanguageChange} />
            <button
              type="button"
              onClick={handleReset}
              aria-label={ui.resetTitle}
              title={ui.resetTitle}
              className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-white/25 bg-white/10 text-white hover:bg-white/20 transition-colors cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* Clean Separated 3-Tab Segmented Navigation */}
        <nav
          aria-label="ScrapSaathi features"
          className="px-3.5 sm:px-5 pb-2.5 pt-0.5"
        >
          <div className="grid grid-cols-3 gap-1 rounded-xl bg-black/15 p-1 border border-white/10">
            {(
              [
                {
                  id: "chat" as ActiveTab,
                  icon: <MessageSquare className="w-3.5 h-3.5" />,
                  label: ui.tabChat,
                },
                {
                  id: "listing" as ActiveTab,
                  icon: <FilePlus2 className="w-3.5 h-3.5" />,
                  label: ui.tabListing,
                },
                {
                  id: "faqs" as ActiveTab,
                  icon: <HelpCircle className="w-3.5 h-3.5" />,
                  label: ui.tabFaqs,
                },
              ]
            ).map((tab) => {
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  aria-current={active ? "page" : undefined}
                  className={`flex items-center justify-center gap-1.5 rounded-lg py-1.5 text-xs font-semibold transition-all cursor-pointer ${
                    active
                      ? "bg-white text-[var(--brand-forest)] shadow-sm"
                      : "text-white/85 hover:bg-white/10 hover:text-white"
                  }`}
                >
                  {tab.icon}
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </div>
        </nav>
      </header>

      {/* Main Scroll Area */}
      <main className="flex-1 overflow-y-auto chat-scroll bg-[var(--bg-canvas)]">
        <div className="px-3.5 sm:px-5 pt-4 pb-6 space-y-4">
          {activeTab === "listing" && (
            <ListingHubTab
              language={language}
              selectedLang={selectedLang}
              hasPrefillMaterial={Boolean(prefillMaterial || messages.some((m) => m.priceCard))}
              prefillSummary={
                prefillMaterial
                  ? `${prefillMaterial}${prefillQuantity ? ` • ${prefillQuantity}` : ""}`
                  : "Confirmed material from chat"
              }
              onOpenBuilder={() => openListingBuilder()}
              onCompareMarketplaces={() => {
                setActiveTab("chat");
                sendChat("How do I sell my scrap?");
              }}
              onOpenLeadForm={() => setLeadOpen(true)}
            />
          )}

          {activeTab === "faqs" && (
            <FaqsTab
              faqs={faqs}
              language={language}
              selectedLang={selectedLang}
              onAskInChat={(promptText) => {
                setActiveTab("chat");
                sendChat(promptText);
              }}
            />
          )}

          {activeTab === "chat" && (
            <>
              {/* Sleek Editorial Welcome Card (shown until conversation starts) */}
              {messages.length === 1 && (
                <section
                  aria-label="Feature overview"
                  className="animate-fade-up rounded-2xl border border-[var(--brand-mint-border)] bg-gradient-to-br from-white via-[#fafdfb] to-[#ebf5ef] p-4 elevated-card space-y-3"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-xl bg-[var(--brand-forest)] text-[#c7ebd5]">
                        <Sparkles className="w-3.5 h-3.5" />
                      </span>
                      <div className="min-w-0">
                        <h2 className="text-[13px] font-bold text-[var(--brand-forest)] leading-tight truncate">
                          {ui.overviewTitle}
                        </h2>
                        <p className="text-[11px] text-[var(--text-muted)]">
                          {distinctMaterials} materials • 11 languages • Live Sheet
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => setTourOpen(true)}
                      className="inline-flex items-center gap-1.5 rounded-full bg-[var(--brand-forest)] px-3.5 py-1.5 text-[11px] font-semibold text-white hover:bg-[var(--brand-forest-hover)] active:scale-[0.97] transition-all shadow-xs cursor-pointer"
                    >
                      <Play className="w-3 h-3" />
                      {ui.stepByStepDemo}
                    </button>
                  </div>

                  {/* 3 Clean Feature Pills */}
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      className="inline-flex items-center gap-1.5 rounded-full border border-sky-200 bg-sky-50/80 px-3 py-1.5 text-[11px] font-semibold text-sky-900 hover:bg-sky-100 transition-colors cursor-pointer"
                    >
                      <Camera className="w-3.5 h-3.5 text-sky-700" />
                      {ui.tilePhotoVoice}
                    </button>
                    <button
                      type="button"
                      onClick={() => setActiveTab("listing")}
                      className="inline-flex items-center gap-1.5 rounded-full border border-amber-200 bg-amber-50/80 px-3 py-1.5 text-[11px] font-semibold text-amber-900 hover:bg-amber-100 transition-colors cursor-pointer"
                    >
                      <FilePlus2 className="w-3.5 h-3.5 text-amber-700" />
                      {ui.tileListingBuilder}
                    </button>
                    <button
                      type="button"
                      onClick={() => setActiveTab("faqs")}
                      className="inline-flex items-center gap-1.5 rounded-full border border-purple-200 bg-purple-50/80 px-3 py-1.5 text-[11px] font-semibold text-purple-900 hover:bg-purple-100 transition-colors cursor-pointer"
                    >
                      <HelpCircle className="w-3.5 h-3.5 text-purple-700" />
                      {ui.tileFaqs}
                    </button>
                  </div>
                </section>
              )}

              {/* Refined Category Shortcuts */}
              <section aria-label="Material categories">
                <div className="grid grid-cols-4 gap-2">
                  {categoryShortcuts.map((cat) => (
                    <button
                      key={cat.key}
                      type="button"
                      disabled={loading}
                      onClick={() =>
                        sendChat(cat.prompt, {
                          displayText: cat.label,
                        })
                      }
                      className="flex items-center justify-center gap-1.5 rounded-xl border border-[var(--border-neutral)] bg-white px-2 py-2 text-xs font-semibold text-[var(--text-primary)] hover:border-[var(--brand-mint-border)] hover:bg-[var(--brand-mint)]/45 hover:-translate-y-0.5 active:scale-[0.98] transition-all shadow-2xs disabled:opacity-50 cursor-pointer"
                    >
                      <span
                        className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-lg ${cat.accent}`}
                      >
                        {cat.icon}
                      </span>
                      <span className="truncate">{cat.label}</span>
                    </button>
                  ))}
                </div>
              </section>

          {/* Messages */}
          <div className="space-y-4" role="log" aria-live="polite">
            {messages.map((msg, idx) => (
              <ChatMessage
                key={msg.id}
                message={msg}
                language={language}
                selectedLang={selectedLang}
                isLatest={idx === messages.length - 1}
                disabled={loading}
                onQuickReply={handleQuickReply}
                onSelectMarketplace={(mpId, name) =>
                  sendChat(`How to list on ${name}`, {
                    displayText: name,
                    action: { type: "select_marketplace", marketplace_id: mpId },
                  })
                }
                onCreateListing={(c) => openListingBuilder(c)}
                onHowToSell={() => sendChat("How do I sell my scrap?")}
                onRequestAssistance={() => setLeadOpen(true)}
                onRetry={
                  lastFailedInput ? () => sendChat(lastFailedInput) : undefined
                }
              />
            ))}

            {loading && (
              <div className="animate-fade-up flex justify-start items-center gap-2.5" aria-label="Assistant is typing">
                <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-xl bg-[var(--brand-forest)] text-[#c7ebd5]">
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                </div>
                <div className="inline-flex items-center gap-2 rounded-2xl rounded-tl-sm border border-[var(--border-neutral)] bg-[var(--bg-surface)] px-4 py-3 text-xs text-[var(--text-secondary)] elevated-card">
                  <span>{ui.checking}</span>
                  <span className="inline-flex items-center gap-0.5 ml-0.5">
                    <span className="typing-dot h-1.5 w-1.5 rounded-full bg-[var(--brand-leaf)]" />
                    <span className="typing-dot h-1.5 w-1.5 rounded-full bg-[var(--brand-leaf)]" />
                    <span className="typing-dot h-1.5 w-1.5 rounded-full bg-[var(--brand-leaf)]" />
                  </span>
                </div>
              </div>
            )}
          </div>

          {/* Honest Fallback Selector when AI extraction is unavailable */}
          {showFallbackSelector && (
            <section
              aria-label="Direct deterministic lookup"
              className="rounded-2xl border border-[var(--brand-mint-border)] bg-[var(--bg-surface)] p-3.5 space-y-2.5 shadow-xs"
            >
              <p className="text-xs font-semibold text-[var(--brand-forest)]">
                {language === "hi"
                  ? "सीधे प्राइस शीट से चुनें (deterministic lookup):"
                  : "Quick lookup from CSV price sheet (deterministic mode):"}
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <select
                  aria-label="Select material"
                  value={selectedMatId}
                  onChange={(e) => {
                    const nextId = e.target.value;
                    setSelectedMatId(nextId);
                    const nextMat = catalog.find((c) => c.material_id === nextId);
                    setSelectedCondition(nextMat?.conditions[0]?.condition ?? "");
                  }}
                  className="rounded-xl border border-[var(--border-neutral)] bg-[var(--bg-canvas)] px-3 py-2 text-xs font-medium"
                >
                  {catalog.map((m) => (
                    <option key={m.material_id} value={m.material_id}>
                      {m.material_name}
                    </option>
                  ))}
                </select>

                <select
                  aria-label="Select condition"
                  value={selectedCondition}
                  onChange={(e) => setSelectedCondition(e.target.value)}
                  className="rounded-xl border border-[var(--border-neutral)] bg-[var(--bg-canvas)] px-3 py-2 text-xs font-medium"
                >
                  {(selectedMaterial?.conditions ?? []).map((c) => (
                    <option key={c.condition} value={c.condition}>
                      {c.grade} ({c.condition.replace(/_/g, " ")})
                    </option>
                  ))}
                </select>
              </div>
              <button
                type="button"
                onClick={handleFallbackLookup}
                disabled={loading}
                className="rounded-xl bg-[var(--brand-forest)] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[var(--brand-forest-hover)] cursor-pointer disabled:opacity-50"
              >
                {language === "hi" ? "सैंपल भाव दिखाएं" : "Lookup sample rate"}
              </button>
            </section>
          )}

          <div ref={scrollEndRef} className="h-2" />
            </>
          )}
        </div>
      </main>

      {/* Sticky Footer Composer + Transparency Links */}
      <footer className="shrink-0 border-t border-[var(--border-neutral)] bg-[var(--bg-surface)]/95 backdrop-blur-sm z-20 pb-[env(safe-area-inset-bottom)]">
        <div className="px-3.5 sm:px-5 pt-2.5 pb-2.5 space-y-2">
          {voiceError && activeTab === "chat" && (
            <p className="text-[11px] text-red-700 bg-red-50 border border-red-200 rounded-lg px-2.5 py-1">
              {voiceError}
            </p>
          )}

          <form
            onSubmit={(e) => {
              e.preventDefault();
              setActiveTab("chat");
              sendChat(input);
            }}
            className={`flex items-center gap-1 rounded-2xl border border-[var(--border-neutral)] bg-white p-1.5 shadow-sm focus-within:border-[var(--brand-leaf)] focus-within:ring-2 focus-within:ring-[#2d6a4f]/15 transition-all ${activeTab !== "chat" ? "hidden" : ""}`}
          >
            {/* Hidden file input for photo upload */}
            <input
              ref={fileInputRef}
              type="file"
              accept="image/jpeg,image/png,image/webp"
              className="hidden"
              onChange={handlePhotoSelected}
            />
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              disabled={loading}
              aria-label={
                language === "hi" ? "फोटो से पहचानें" : "Identify from photo"
              }
              title={
                language === "hi" ? "फोटो से पहचानें (JPEG/PNG/WebP)" : "Identify from photo (JPEG/PNG/WebP)"
              }
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-[var(--brand-forest)] hover:bg-[var(--brand-mint)] disabled:opacity-50 transition-colors cursor-pointer"
            >
              <Camera className="w-4 h-4" />
            </button>

            {speechSupported && (
              <button
                type="button"
                onClick={toggleVoice}
                disabled={loading}
                aria-label={
                  listening
                    ? "Stop voice input"
                    : language === "hi"
                      ? "आवाज़ से बोलें"
                      : "Voice input"
                }
                title={
                  listening
                    ? "Stop listening"
                    : language === "hi"
                      ? "आवाज़ से बोलें (hi-IN)"
                      : "Voice input (en-IN)"
                }
                className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl transition-colors cursor-pointer ${
                  listening
                    ? "bg-red-50 text-red-700 ring-1 ring-red-300"
                    : "text-[var(--brand-forest)] hover:bg-[var(--brand-mint)]"
                }`}
              >
                {listening ? (
                  <MicOff className="w-4 h-4" />
                ) : (
                  <Mic className="w-4 h-4" />
                )}
              </button>
            )}

            <input
              ref={inputRef}
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              disabled={loading}
              maxLength={600}
              placeholder={ui.inputPlaceholder}
              aria-label={language === "hi" ? "संदेश लिखें" : "Message input"}
              className="min-w-0 flex-1 h-9 bg-transparent px-2 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none disabled:opacity-60"
            />

            <button
              type="submit"
              disabled={loading || !input.trim()}
              aria-label={language === "hi" ? "भेजें" : "Send message"}
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[var(--brand-forest)] text-white hover:bg-[var(--brand-forest-hover)] active:scale-95 disabled:opacity-35 disabled:cursor-not-allowed transition-all shadow-xs cursor-pointer"
            >
              <Send className="w-4 h-4" />
            </button>
          </form>

          {/* Compact Disclaimer Line */}
          <p className="text-center text-[11px] text-[var(--text-muted)] truncate">
            {ui.footerDisclaimer}
          </p>
        </div>
      </footer>

      {/* Lead Capture Demo Modal */}
      <LeadForm
        open={leadOpen}
        onClose={() => setLeadOpen(false)}
        language={language}
        prefillMaterial={prefillMaterial}
        prefillQuantity={prefillQuantity}
      />

      {/* Step-by-Step Listing Builder + Recykal.Market Handoff Modal */}
      <ListingBuilderModal
        open={listingOpen}
        onClose={() => setListingOpen(false)}
        language={language}
        prefill={listingPrefill}
      />

      {/* Interactive First-Time Feature Walkthrough / Demo Modal */}
      <FeatureTourModal
        open={tourOpen}
        onClose={closeTour}
        language={language}
        selectedLang={selectedLang}
        onStartDemo={(promptText) => {
          closeTour();
          setActiveTab("chat");
          sendChat(promptText);
        }}
      />

      {/* About / Data Transparency Modal */}
      {aboutOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="about-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-[1px]"
        >
          <div className="w-full max-w-md rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-neutral)] shadow-xl overflow-hidden max-h-[85dvh] flex flex-col">
            <div className="flex items-center justify-between border-b border-[var(--border-neutral)] bg-[var(--brand-mint)] px-4 py-3">
              <h2
                id="about-title"
                className="text-base font-bold text-[var(--brand-forest)]"
              >
                {language === "hi"
                  ? "ScrapSaathi डेटा और पारदर्शिता"
                  : "About & Data Transparency"}
              </h2>
              <button
                type="button"
                onClick={() => setAboutOpen(false)}
                aria-label="Close modal"
                className="rounded-lg p-1.5 text-[var(--text-secondary)] hover:bg-black/5 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-4 space-y-3 text-xs text-[var(--text-secondary)] overflow-y-auto leading-relaxed">
              <p>
                <strong className="text-[var(--text-primary)]">
                  Independent Assignment Prototype:
                </strong>{" "}
                Built for the Recykal Marketing Internship Assignment 4. ScrapSaathi is{" "}
                <strong>not</strong> an official Recykal product, and Recykal does not
                supply or endorse the sample rates shown here.
              </p>
              <p>
                <strong className="text-[var(--text-primary)]">
                  Single Source of Truth:
                </strong>{" "}
                <code>data/scrap_prices.csv</code> contains{" "}
                <strong>{distinctMaterials} distinct materials</strong> across{" "}
                <strong>{totalRows} grade/condition rows</strong> (paper, plastic, metal,
                and e-waste). Every price and total is looked up and calculated
                deterministically on the server — the LLM never generates price numbers.
              </p>
              <p>
                <strong className="text-[var(--text-primary)]">
                  Sources & Assumptions:
                </strong>{" "}
                Rates were gathered from public Indian scrap rate listings (The Kabadiwala,
                Scrapzone, Reuze, RecycleOne, Adinath Scrap, RecyclingInIndia,
                NationalRecycling, IndiaMART wholesale listings, and Scrapo India plastic
                price index) accessed on <code>2026-12-23</code>. Where a source published
                a point price, ±5% illustrative rounding bands are explicitly noted inside
                the row notes.
              </p>
              <p>
                <strong className="text-[var(--text-primary)]">
                  Privacy:
                </strong>{" "}
                Conversation state lives in your browser session only. Uploaded photos are
                analyzed in memory and never stored by default. Optional lead submission is
                disabled unless a private Google Sheets webhook is configured.
              </p>
              <div className="rounded-xl border border-[var(--border-neutral)] bg-[var(--bg-canvas)] p-3 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <strong className="text-[var(--text-primary)]">
                    Live Data Sources (3 Tabs)
                  </strong>
                  <button
                    type="button"
                    onClick={() => loadSheetStatus(true)}
                    disabled={refreshingSheets}
                    className="rounded-lg border border-[var(--brand-mint-border)] bg-[var(--brand-mint)] px-2.5 py-1 text-[11px] font-semibold text-[var(--brand-forest)] hover:bg-[#d6ebdd] disabled:opacity-50 cursor-pointer"
                  >
                    {refreshingSheets ? "Syncing..." : "Refresh Sheets"}
                  </button>
                </div>
                {sheetStatus ? (
                  <div className="space-y-1 text-[11px]">
                    {(
                      [
                        ["Prices", sheetStatus.prices],
                        ["FAQs", sheetStatus.faqs],
                        ["Listing Guide", sheetStatus.listingGuide],
                      ] as const
                    ).map(([label, tab]) => (
                      <div
                        key={label}
                        className="flex items-center justify-between gap-2"
                      >
                        <span className="font-medium text-[var(--text-primary)]">
                          {label} ({tab.rowCount} rows)
                        </span>
                        <span
                          className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                            tab.source === "google_sheet"
                              ? "bg-emerald-100 text-emerald-800"
                              : "bg-amber-100 text-amber-800"
                          }`}
                        >
                          {tab.source === "google_sheet"
                            ? "Google Sheet (Live)"
                            : "Local File"}
                        </span>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-[11px] text-[var(--text-muted)]">
                    Checking sync status...
                  </p>
                )}
              </div>

              <div className="pt-2 border-t border-[var(--border-neutral)] space-y-2">
                <p className="text-[11px] font-semibold text-[var(--text-primary)]">
                  Download CSV Templates for Google Sheets:
                </p>
                <div className="flex flex-wrap gap-2">
                  <a
                    href="/api/data/status?export=prices_simple"
                    download="scrapsathi_prices_simple.csv"
                    className="inline-flex items-center gap-1 rounded-lg border border-[var(--brand-mint-border)] bg-[var(--brand-mint)] px-2.5 py-1 text-[11px] font-semibold text-[var(--brand-forest)] hover:bg-[#d6ebdd]"
                  >
                    <Download className="w-3 h-3" /> Simple Prices (5 cols)
                  </a>
                  <a
                    href="/api/data/status?export=prices"
                    download="scrapsathi_prices.csv"
                    className="inline-flex items-center gap-1 rounded-lg border border-[var(--border-neutral)] px-2.5 py-1 text-[11px] font-medium text-[var(--brand-forest)] hover:bg-[var(--brand-mint)]"
                  >
                    <Download className="w-3 h-3" /> Full Prices CSV
                  </a>
                  <a
                    href="/api/data/status?export=faqs"
                    download="scrapsathi_faqs.csv"
                    className="inline-flex items-center gap-1 rounded-lg border border-[var(--border-neutral)] px-2.5 py-1 text-[11px] font-medium text-[var(--brand-forest)] hover:bg-[var(--brand-mint)]"
                  >
                    <Download className="w-3 h-3" /> FAQs CSV
                  </a>
                  <a
                    href="/api/data/status?export=listing_guide"
                    download="scrapsathi_listing_guide.csv"
                    className="inline-flex items-center gap-1 rounded-lg border border-[var(--border-neutral)] px-2.5 py-1 text-[11px] font-medium text-[var(--brand-forest)] hover:bg-[var(--brand-mint)]"
                  >
                    <Download className="w-3 h-3" /> Listing Guide CSV
                  </a>
                </div>
                <div className="flex justify-end pt-1">
                  <button
                    type="button"
                    onClick={() => setAboutOpen(false)}
                    className="rounded-lg bg-[var(--brand-forest)] px-3 py-1.5 font-semibold text-white cursor-pointer"
                  >
                    Done
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
      </div>
    </div>
  );
}

