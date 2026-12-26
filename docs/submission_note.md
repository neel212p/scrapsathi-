# ScrapSaathi — One-Page Submission Note

**Recykal Marketing Internship — Assignment 4** | *Independent Prototype (Not an official Recykal service)*

## 1. Problem
Small businesses, shops, factories, and local aggregators in India routinely generate recyclable scrap (cardboard, plastics, metals, e-waste) but lack clarity on standard trade names, grades, indicative price bands, and marketplace-ready listing steps. Generic LLMs hallucinate prices and fail to distinguish critical commercial differences such as loose vs. baled OCC, bare vs. insulated copper, or retail vs. bulk polymer rates.

## 2. Solution — ScrapSaathi
A mobile-first, bilingual (English, Hindi, Hinglish) assistant built around a **hybrid AI + deterministic architecture**:
- **AI handles language, never math:** Google Gemini (`@google/genai`, configurable `GEMINI_MODEL`, default `gemini-2.5-flash`) extracts structured intent, language, material ID, condition, quantity, unit, and ambiguity signals into a strict Zod schema — with zero prices passed in the prompt.
- **CSV is the single source of truth:** `data/scrap_prices.csv` holds **25 distinct materials / 39 grade & condition rows** sourced from public Indian scrap rate listings (with full metadata, access date, region, and explicit ±5%/±10% illustrative rounding notes where sources gave point rates).
- **Deterministic pricing & safety:** Server-side exact `(material_id, condition)` lookup, tonne→kg conversion, rejection of piece↔kg mismatches and negative/zero quantities, Indian INR formatting, prompt-injection price override refusal, and authorized-handler safety notes for e-waste.
- **Honest fallback chain:** Primary **Google Gemini** (`gemini-3.5-flash-lite`) → optional **Groq AI fallback** (`GROQ_API_KEY`, `openai/gpt-oss-120b` with strict JSON schema + shared allow-list validation) → rule-based deterministic lookup with selectable material/condition dropdowns (never pretending to be AI).
- **Marketplace readiness & optional features:** Dynamic Sheet-backed 6-step listing guide and qualified FAQs (no invented pickup/payment guarantees), live 3-tab Google Sheets sync (`Prices`, `FAQs`, `Listing Guide`), optional Gemini/Groq Vision photo suggestion (requires user confirmation; not stored), Web Speech API voice input (hidden if unsupported), and consent-based demo lead capture with Apps Script + formula-injection neutralization.
- **11-language Indian support (optional Sarvam AI):** `lib/sarvam.ts` adds auto script/LID detection and `mayura:v1` translation for Marathi, Gujarati, Tamil, Telugu, Bengali, Kannada, Malayalam, Punjabi, and Odia around the deterministic English pricing engine (numeric prices, totals, row IDs, and URLs are never translated or altered). Uses Sarvam's free introductory signup credits (pay-as-you-go afterward); gracefully falls back to English/Hindi when `SARVAM_API_KEY` is unset.

## 3. Tools & Stack
Next.js (App Router), TypeScript, React, Tailwind CSS, Zod, `csv-parse`, `@google/genai`, Vitest, Lucide Icons, Vercel (free tier). AI coding assistance was used during development, and every dataset row, test result, and security guard was validated programmatically (`npm run validate:prices`, `npm test`, `npx tsx scripts/run-acceptance.ts`).

## 4. Key Trade-Offs
- **Strict condition prompts over instant guessing:** Asking one short follow-up for multi-grade materials (e.g., loose vs. baled cardboard) adds a turn but prevents wildly inaccurate quotes (e.g., ₹4–₹10/kg retail vs. ₹15–₹18/kg baled OCC).
- **Client-side session state:** Avoids database hosting costs and keeps user chats private by default, while server-side allow-lists prevent tampered state injection.
- **Static public sample CSV:** Transparent and reproducible for free-tier review, though rates fluctuate daily by city and lot purity.
- **No fabricated lead persistence:** Lead form disables submission honestly unless private Google Sheets webhook credentials are configured.

## 5. Next-Week Roadmap
1. Regional, date-stamped price feeds (city-specific rows for Delhi NCR, Mumbai, Hyderabad, Bengaluru, Pune).
2. Expanded material taxonomy (batteries, e-waste sub-grades, industrial ferrous alloys, glass) with verified source citations.
3. Live marketplace handoff integration (pre-populated draft listing export/PDF summary for sellers).
4. Bilingual usability testing with 10–15 shopkeepers/aggregators (Hinglish & regional voice accuracy).
5. Privacy-safe analytics (drop-off points, top unmapped materials, conversion from price card → listing guide).

## Supporting Links
- **Live URL:** *(Add after Vercel deployment)*
- **Price Sheet (CSV):** [`data/scrap_prices.csv`](../data/scrap_prices.csv)
- **Prompts & Guardrails:** [`docs/prompts.md`](prompts.md)
- **Sources & Assumptions:** [`docs/sources.md`](sources.md)
- **10-Question Actual Test Transcript:** [`docs/test_cases.md`](test_cases.md)

