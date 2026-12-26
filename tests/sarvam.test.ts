import { afterEach, describe, expect, it, vi } from "vitest";
import {
  SUPPORTED_INDIC_LANGUAGES,
  clearSarvamCache,
  detectRegionalScriptFast,
  identifyLanguageWithSarvam,
  isRegionalIndicLang,
  translateWithSarvam,
} from "@/lib/sarvam";

describe("Sarvam AI multilingual helpers", () => {
  afterEach(() => {
    vi.restoreAllMocks();
    clearSarvamCache();
  });

  it("includes 11 Indian languages", () => {
    expect(SUPPORTED_INDIC_LANGUAGES.length).toBe(11);
    expect(isRegionalIndicLang("gu-IN")).toBe(true);
    expect(isRegionalIndicLang("mr-IN")).toBe(true);
    expect(isRegionalIndicLang("ta-IN")).toBe(true);
    expect(isRegionalIndicLang("en-IN")).toBe(false);
    expect(isRegionalIndicLang("hi-IN")).toBe(false);
  });

  it("detects regional Indian Unicode scripts locally at zero cost", () => {
    expect(detectRegionalScriptFast("મારી પાસે 100 કિલો પૂંઠું છે")).toBe("gu-IN");
    expect(detectRegionalScriptFast("என்னிடம் பிளாஸ்டிக் கழிவு உள்ளது")).toBe("ta-IN");
    expect(detectRegionalScriptFast("నా దగ్గర ఇనుము స్క్రాప్ ఉంది")).toBe("te-IN");
    expect(detectRegionalScriptFast("আমার কাছে পুরনো কাগজ আছে")).toBe("bn-IN");
    expect(detectRegionalScriptFast("ನನ್ನ ಬಳಿ ಕಬ್ಬಿಣದ ಸ್ಕ್ರ್ಯಾಪ್ ಇದೆ")).toBe("kn-IN");
    expect(detectRegionalScriptFast("100 kg cardboard")).toBeNull();
  });

  it("returns null gracefully when SARVAM_API_KEY is missing", async () => {
    const prev = process.env.SARVAM_API_KEY;
    delete process.env.SARVAM_API_KEY;
    try {
      expect(await identifyLanguageWithSarvam("नमस्ते")).toBeNull();
      expect(await translateWithSarvam("Hello", "en-IN", "gu-IN")).toBeNull();
    } finally {
      if (prev !== undefined) process.env.SARVAM_API_KEY = prev;
    }
  });

  it("calls Sarvam translate endpoint with mayura:v1 and caches repeated strings", async () => {
    const prev = process.env.SARVAM_API_KEY;
    process.env.SARVAM_API_KEY = "test-sarvam-key";

    const fetchSpy = vi.spyOn(globalThis, "fetch").mockResolvedValueOnce(
      new Response(JSON.stringify({ translated_text: "નમસ્તે!" }), {
        status: 200,
        headers: { "Content-Type": "application/json" },
      }),
    );

    try {
      const first = await translateWithSarvam("Hello!", "en-IN", "gu-IN");
      const second = await translateWithSarvam("Hello!", "en-IN", "gu-IN");
      expect(first).toBe("નમસ્તે!");
      expect(second).toBe("નમસ્તે!");
      expect(fetchSpy).toHaveBeenCalledTimes(1);
      const [url, init] = fetchSpy.mock.calls[0];
      expect(url).toBe("https://api.sarvam.ai/translate");
      expect((init?.headers as Record<string, string>)["api-subscription-key"]).toBe(
        "test-sarvam-key",
      );
    } finally {
      if (prev !== undefined) process.env.SARVAM_API_KEY = prev;
      else delete process.env.SARVAM_API_KEY;
    }
  });
});

