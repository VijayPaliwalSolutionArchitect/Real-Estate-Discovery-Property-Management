import { NextRequest, NextResponse } from "next/server";

const AI_SIDECAR_URL = process.env.AI_SIDECAR_URL ?? "http://localhost:8001";

/**
 * BFF Copilot bridge (§9.1):
 * Forwards queries to the Python FastAPI AI sidecar, with an offline anti-steering
 * fallback when the sidecar is not running locally.
 */
export async function POST(request: NextRequest) {
  const body = await request.json().catch(() => null);
  const query = typeof body?.query === "string" ? body.query.trim() : "";

  if (!query) {
    return NextResponse.json({ error: "Query is required." }, { status: 400 });
  }

  try {
    const res = await fetch(`${AI_SIDECAR_URL}/v1/copilot/query`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        org_id: "org-demo-001",
        user_id: "usr-demo-001",
        query,
      }),
      signal: AbortSignal.timeout(2000),
    });

    if (res.ok) {
      const data = await res.json();
      return NextResponse.json({ source: "ai_sidecar", ...data });
    }
  } catch {
    // Sidecar offline in local UI dev — enforce local anti-steering fallback
  }

  const steeringPattern =
    /\b(fewer|less|no|only)\s+(muslims?|hindus?|christians?|sikhs?|jains?|castes?|minorities?|bachelors?)\b/i;

  if (steeringPattern.test(query)) {
    return NextResponse.json({
      source: "bff_guardrail_fallback",
      refused: true,
      message:
        "I cannot filter or recommend properties by protected characteristics (AI-06). I can search by budget, commute, or carpet area instead.",
      tool_calls_planned: [],
    });
  }

  return NextResponse.json({
    source: "bff_fallback",
    refused: false,
    message: `Prepared neutral search for "${query}". Start the AI sidecar (port 8001) for full LangGraph execution.`,
    tool_calls_planned: ["search_listings"],
  });
}
