import { NextRequest, NextResponse } from "next/server";
import { LeadSubmissionSchema } from "@/lib/schemas";
import { sanitizeForSheet } from "@/lib/security";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// Best-effort in-memory rate limit (per server instance): max 5 submissions per 10 min per IP
const rateMap = new Map<string, number[]>();
const WINDOW_MS = 10 * 60 * 1000;
const MAX_REQUESTS = 5;

function isRateLimited(ip: string): boolean {
  const now = Date.now();
  const prev = (rateMap.get(ip) ?? []).filter((t) => now - t < WINDOW_MS);
  if (prev.length >= MAX_REQUESTS) {
    rateMap.set(ip, prev);
    return true;
  }
  prev.push(now);
  rateMap.set(ip, prev);
  return false;
}

export async function GET() {
  const configured = Boolean(
    process.env.LEADS_WEBHOOK_URL?.trim() &&
      process.env.LEADS_WEBHOOK_SECRET?.trim(),
  );
  return NextResponse.json({
    configured,
    mode: configured ? "google_sheets_webhook" : "demo_only",
  });
}

export async function POST(request: NextRequest) {
  const webhookUrl = process.env.LEADS_WEBHOOK_URL?.trim();
  const webhookSecret = process.env.LEADS_WEBHOOK_SECRET?.trim();

  if (!webhookUrl || !webhookSecret) {
    return NextResponse.json(
      {
        saved: false,
        configured: false,
        error:
          "Lead storage is not configured in this deployment (demo-only mode). Your details were NOT saved.",
      },
      { status: 503 },
    );
  }

  const forwarded = request.headers.get("x-forwarded-for");
  const ip = forwarded?.split(",")[0]?.trim() || "unknown";
  if (isRateLimited(ip)) {
    return NextResponse.json(
      {
        saved: false,
        error: "Too many submissions. Please wait a few minutes and try again.",
      },
      { status: 429 },
    );
  }

  try {
    const body: unknown = await request.json();
    const parsed = LeadSubmissionSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        {
          saved: false,
          error: parsed.error.issues[0]?.message ?? "Invalid form input.",
        },
        { status: 400 },
      );
    }

    const enrichedQuantityParts = [
      parsed.data.quantity || "Not specified",
      parsed.data.companyName ? `Company: ${parsed.data.companyName}` : "",
      parsed.data.gstStatus !== "unsure" ? `GST: ${parsed.data.gstStatus}` : "",
      parsed.data.storageAccess ? `Pickup: ${parsed.data.storageAccess}` : "",
    ].filter(Boolean);

    const payload = {
      secret: webhookSecret,
      timestamp: new Date().toISOString(),
      name: sanitizeForSheet(parsed.data.name),
      phone: sanitizeForSheet(parsed.data.phone),
      city: sanitizeForSheet(parsed.data.city),
      material: sanitizeForSheet(parsed.data.material),
      quantity: sanitizeForSheet(enrichedQuantityParts.join(" | ")),
      listingSummary: sanitizeForSheet(parsed.data.listingSummary || ""),
      consent: true,
      source: "ScrapSaathi Listing Builder (Demo)",
    };

    const res = await fetch(webhookUrl, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });

    if (!res.ok) {
      return NextResponse.json(
        {
          saved: false,
          error: "Lead storage service rejected the request. Details were NOT saved.",
        },
        { status: 502 },
      );
    }

    return NextResponse.json({
      saved: true,
      configured: true,
      message:
        "Demo lead saved privately to Google Sheets. Note: This is an assignment demo, not official Recykal outreach.",
    });
  } catch (err) {
    console.error("[/api/leads] Error:", err);
    return NextResponse.json(
      {
        saved: false,
        error: "Could not reach lead storage. Your details were NOT saved.",
      },
      { status: 502 },
    );
  }
}
