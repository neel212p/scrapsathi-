import { describe, expect, it } from "vitest";
import {
  buildMarketplaceGuideCard,
  detectMarketplaceFromText,
  normalizeQuantityToKg,
  recommendMarketplaces,
} from "@/lib/marketplaces";
import { processChatRequest } from "@/lib/chatOrchestrator";
import { createInitialState } from "@/lib/conversationState";

describe("Marketplace recommendation & listing draft builder", () => {
  it("recommends local aggregator for small lots under 50 kg", () => {
    const recs = recommendMarketplaces({
      category: "paper",
      quantityKg: 25,
      language: "en",
    });
    expect(recs[0].id).toBe("local_aggregator");
    expect(recs[0].recommended).toBe(true);
  });

  it("recommends Scrapo & Recykal for bulk plastic lots >= 500 kg", () => {
    const recs = recommendMarketplaces({
      category: "plastic",
      quantityKg: 800,
      language: "en",
    });
    const recIds = recs.filter((r) => r.recommended).map((r) => r.id);
    expect(recIds).toContain("scrapo");
    expect(recIds).toContain("recykal");
  });

  it("always prioritizes authorized e-waste recycler for e-waste", () => {
    const recs = recommendMarketplaces({
      category: "e_waste",
      quantityKg: 100,
      language: "en",
    });
    expect(recs[0].id).toBe("ewaste_authorized");
    expect(recs[0].recommended).toBe(true);
  });

  it("normalizes tonnes to kg and leaves piece counts null", () => {
    expect(normalizeQuantityToKg(2, "tonne")).toBe(2000);
    expect(normalizeQuantityToKg(50, "kg")).toBe(50);
    expect(normalizeQuantityToKg(5, "piece")).toBeNull();
  });

  it("detects marketplace names from user text", () => {
    expect(detectMarketplaceFromText("How to list on IndiaMART?")).toBe("indiamart");
    expect(detectMarketplaceFromText("steps for Recykal")).toBe("recykal");
    expect(detectMarketplaceFromText("sell plastic on Scrapo")).toBe("scrapo");
  });

  it("builds a pre-filled copy-ready listing draft with safety note for e-waste", () => {
    const card = buildMarketplaceGuideCard({
      marketplaceId: "ewaste_authorized",
      language: "en",
      materialName: "PCB Circuit Boards",
      tradeName: "Computer Motherboard PCB",
      conditionLabel: "Computer / IT motherboard",
      quantityText: "40 kg",
      isEwaste: true,
    });
    expect(card.listing_draft).toContain("PCB Circuit Boards");
    expect(card.listing_draft).toContain("40 kg");
    expect(card.listing_draft).toContain("Compliance Note");
  });

  it("returns marketplace recommendations on SELLING_GUIDANCE and tailored draft on select_marketplace", async () => {
    const state = {
      ...createInitialState("en"),
      material_id: "occ_cardboard",
      condition: "dry_loose",
      quantity: 100,
      unit: "kg" as const,
    };

    const step1 = await processChatRequest(
      { message: "How do I sell my scrap?", state },
      { forceDeterministic: true },
    );
    expect(step1.listingGuide?.recommendations?.length).toBeGreaterThanOrEqual(3);

    const step2 = await processChatRequest({
      message: "How to list on IndiaMART",
      state: step1.state,
      action: { type: "select_marketplace", marketplace_id: "indiamart" },
    });
    expect(step2.listingGuide?.marketplace_id).toBe("indiamart");
    expect(step2.listingGuide?.listing_draft).toContain("OCC Cardboard");
    expect(step2.listingGuide?.listing_draft).toContain("100 kg");
    expect(step2.listingGuide?.disclaimer.toLowerCase()).toContain("general");
  });
});

