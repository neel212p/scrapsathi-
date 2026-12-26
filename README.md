# ScrapSaathi — Identify. Value. Recycle.

A mobile-first, bilingual (English / हिंदी / Hinglish) recyclable scrap selling assistant built for **Recykal Marketing Internship Assignment 4**.

> **Important disclaimer:** ScrapSaathi is an **independent assignment prototype**, not an official Recykal product or service. All prices shown are **indicative sample prices for this assignment — not live rates or guaranteed offers.**

## Key Features
- **Hybrid AI + Deterministic Architecture:** Google Gemini (`@google/genai`) parses natural-language intent and entities into strict Zod-validated JSON; the LLM **never** receives or generates price numbers.
- **Single Source of Truth CSV:** [`data/scrap_prices.csv`](data/scrap_prices.csv) contains **25 distinct recyclable materials** across **39 grade/condition rows** (paper, plastic, metal, e-waste), validated server-side with `zod` and `csv-parse`.
- **Downloadable Google Sheets Copy:** One-click CSV export at `/api/prices/download`.
- **Strict Pricing Rules:**
  - Multi-grade materials always ask one clarifying question with localized quick replies.
  - Unsupported materials (e.g., glass) and unsupported conditions (e.g., wet cardboard) explicitly state unavailability rather than guessing.
  - Tonnes convert to kg automatically for kg-priced rows; incompatible conversions (piece ↔ kg) are rejected without a verified unit weight.
  - Negative, zero, and non-finite quantities are rejected.
  - Prompt-injection price override attempts are refused deterministically.
- **Honest Fallback Chain:** Gemini (primary) → **Groq AI fallback** (optional, via `GROQ_API_KEY` using strict `json_schema` mode + same allow-list guardrails) → transparent deterministic rule-based lookup with selectable material/condition dropdowns (never pretends to be AI).
- **Bilingual Marketplace Readiness:** English & Hindi templates for a 6-step listing guide and qualified FAQs (pickup, payment, minimum quantity, mixed waste, price guarantees, e-waste safety).
- **Optional Features:**
  - **Photo Identification (`/api/identify`):** JPEG/PNG/WebP up to 4 MB, in-memory Gemini Vision analysis, requires explicit user confirmation before lookup; images are never stored by default.
  - **Voice Input:** Browser `SpeechRecognition` (`en-IN` / `hi-IN`) shown only when supported, with editable transcript and permission error handling.
  - **Lead Capture (`/api/leads`):** Explicit consent, prefilled material/quantity, rate-limited, spreadsheet formula-injection safe, Google Sheets Apps Script webhook (`docs/apps-script-leads.gs`). Disabled cleanly in demo-only mode when webhook env vars are unset.

## Architecture

```text
User text / optional photo or voice
  -> /api/chat (or /api/identify)
  -> Gemini structured extraction (JSON schema, no prices) OR honest deterministic fallback
  -> Zod schema validation & allow-list enforcement
  -> Deterministic conversation state merge
  -> Intent router (Greetings / FAQ / Listing Guide / Lead CTA bypass pricing)
  -> Material & condition check -> Exact CSV row lookup
  -> Deterministic INR calculation (en-IN formatting)
  -> Localized EN / HI templates + PriceCard / ListingGuideCard / QuickReplies
```

## Local Setup

```bash
npm install
npm run validate:prices
npm test
npm run dev
```

Create a `.env.local` file in the project root (never commit it):

```env
GEMINI_API_KEY=your_google_ai_studio_key
GEMINI_MODEL=gemini-3.5-flash-lite

# Optional — automatic Groq AI fallback if Gemini key is missing/rate-limited/down
GROQ_API_KEY=your_groq_api_key
GROQ_MODEL=openai/gpt-oss-120b
GROQ_VISION_MODEL=qwen/qwen3.8-27b

# Optional — Sarvam AI for 11 Indian languages (Marathi, Gujarati, Tamil, Telugu, Bengali, Kannada, Malayalam, Punjabi, Odia + Hindi/English)
# Free introductory signup credits available at https://dashboard.sarvam.ai (pay-as-you-go after credits)
SARVAM_API_KEY=

# Optional — Live 3-tab Google Sheets knowledge base (Prices, FAQs, Listing Guide)
# Publish each tab as CSV (File -> Share -> Publish to web -> CSV)
PRICES_SHEET_CSV_URL=
FAQS_SHEET_CSV_URL=
LISTING_GUIDE_SHEET_CSV_URL=
SHEETS_CACHE_TTL_SECONDS=60

# Optional — private Google Sheets lead capture via Apps Script
LEADS_WEBHOOK_URL=
LEADS_WEBHOOK_SECRET=
```

> **Note:** Even without `GEMINI_API_KEY`, the entire app runs cleanly in transparent deterministic fallback mode.

## Scripts
- `npm run validate:prices` — Validate `data/scrap_prices.csv` (unique IDs, >=15 distinct materials, min <= max, URLs, dates).
- `npm test` — Run Vitest unit & acceptance test suites.
- `npx tsx scripts/run-acceptance.ts` — Execute the 10 mandatory scenarios and regenerate `docs/test_cases.md`.
- `npm run typecheck` — TypeScript strict check (`tsc --noEmit`).
- `npm run lint` — ESLint check.
- `npm run build` — Production build.

## Deploying to Vercel (Free Tier)
1. Push this repository to GitHub/GitLab/Bitbucket (ensure `.env.local` is ignored via `.gitignore`).
2. Import the project in [Vercel](https://vercel.com/new).
3. Add environment variables under **Project Settings → Environment Variables**:
   - `GEMINI_API_KEY` (required for AI parsing & photo identification)
   - `GEMINI_MODEL` (optional, defaults to `gemini-2.5-flash`)
   - `LEADS_WEBHOOK_URL` & `LEADS_WEBHOOK_SECRET` (optional, for private Google Sheets lead storage)
4. Deploy. `next.config.ts` includes `outputFileTracingIncludes` so `./data/**/*` is bundled into serverless functions automatically.
5. Verify the public URL in a logged-out browser at 375px mobile width and desktop width.

## Documentation
- [`docs/prompts.md`](docs/prompts.md) — Exact system prompts & guardrails
- [`docs/sources.md`](docs/sources.md) — Public scrap sources & point-price rounding assumptions
- [`docs/test_cases.md`](docs/test_cases.md) — Actual 10-question acceptance test transcript
- [`docs/submission_note.md`](docs/submission_note.md) — Concise one-page submission note
- [`docs/apps-script-leads.gs`](docs/apps-script-leads.gs) — Optional private Google Sheets Apps Script

