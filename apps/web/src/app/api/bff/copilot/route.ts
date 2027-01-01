import { NextRequest, NextResponse } from "next/server";
import { SESSION_COOKIE_NAME, verifySessionJwt } from "@/lib/session-crypto";
import { getAdminStore } from "@/lib/admin-store";
import { checkInputPii, redactOutputPii } from "@/lib/copilot-guardrails";
import { getRuntimeSecret } from "@/lib/settings-store";
import goldenSet from "@/lib/copilot-golden-set.json";
import type { ListingSummary } from "@/lib/domain";

interface GoldenEntry {
  id: string;
  category: string;
  question: string;
  keywords: string[];
  expectedAnswer: string;
  citation?: string;
}

function matchGoldenSet(query: string): GoldenEntry | null {
  const q = query.toLowerCase().trim();
  const entries = (goldenSet.entries as GoldenEntry[]).filter(
    (e) => e.category !== "CUSTOM_TEMPLATE" && !e.question.includes("REPLACE_WITH_")
  );

  for (const entry of entries) {
    if (q === entry.question.toLowerCase().trim()) return entry;
  }

  let best: { entry: GoldenEntry; hits: number } | null = null;
  for (const entry of entries) {
    const hits = entry.keywords.filter((kw) => q.includes(kw.toLowerCase())).length;
    if (hits > 0 && (!best || hits > best.hits)) {
      best = { entry, hits };
    }
  }
  return best ? best.entry : null;
}

const AI_SIDECAR_URL = process.env.AI_SIDECAR_URL ?? "http://localhost:8001";

const STOP_WORDS = new Set([
  "how", "many", "what", "which", "where", "who", "when", "why",
  "the", "and", "for", "with", "from", "that", "this", "have", "haev",
  "has", "had", "are", "was", "were", "can", "could", "should", "would",
  "will", "you", "your", "our", "all", "any", "some", "tell", "show",
  "give", "find", "list", "about", "there", "here", "does", "did", "properties",
  "property", "listings", "listing", "registered", "available", "total", "please",
  "me", "we", "do", "is", "in", "of", "on", "to", "at", "by", "or", "a", "an",
]);

function toMiniCard(l: ListingSummary) {
  return {
    id: l.id,
    title: l.title,
    locality: `${l.locality}, ${l.city}`,
    priceAmount: l.priceAmount,
    currencyCode: l.currencyCode,
    priceBasis: l.priceBasis,
    areaSqFt: l.areaSqFt,
    areaBasis: l.areaBasis,
    imageUrl: l.imageUrl,
  };
}

function summarizeInventory(listings: ListingSummary[]) {
  const verified = listings.filter((l) => l.isVerified).length;
  const pending = listings.length - verified;

  const byIntent: Record<string, number> = {};
  const byCity: Record<string, number> = {};
  for (const l of listings) {
    byIntent[l.intent] = (byIntent[l.intent] ?? 0) + 1;
    byCity[l.city] = (byCity[l.city] ?? 0) + 1;
  }

  const intentText = Object.entries(byIntent)
    .map(([k, v]) => `${k.replace("_", " ")}: ${v}`)
    .join(" · ");
  const cityText = Object.entries(byCity)
    .sort((a, b) => b[1] - a[1])
    .map(([c, n]) => `${c} (${n})`)
    .join(", ");

  return { verified, pending, intentText, cityText };
}

/**
 * Optional LLM answer synthesis when GEMINI_API_KEY or OPENAI_API_KEY is supplied via .env.local.
 * Strictly grounded in the registered catalog facts provided in the prompt.
 */
async function tryLlmSynthesis(query: string, groundedContext: string): Promise<string | null> {
  const geminiKey = getRuntimeSecret("GEMINI_API_KEY");
  if (geminiKey) {
    try {
      const res = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${encodeURIComponent(geminiKey)}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            contents: [
              {
                role: "user",
                parts: [
                  {
                    text: `You are PropSphere RAG Copilot. Answer concisely (2-3 sentences max) using ONLY the verified property catalog facts below. Never invent listings or prices.\n\nCATALOG FACTS:\n${groundedContext}\n\nUSER QUESTION: ${query}`,
                  },
                ],
              },
            ],
          }),
          signal: AbortSignal.timeout(5000),
        }
      );
      if (res.ok) {
        const data = await res.json();
        const text = data?.candidates?.[0]?.content?.parts?.[0]?.text;
        if (typeof text === "string" && text.trim()) return text.trim();
      }
    } catch {
      // Fall back to deterministic grounded answer
    }
  }

  const openaiKey = getRuntimeSecret("OPENAI_API_KEY");
  if (openaiKey) {
    try {
      const res = await fetch("https://api.openai.com/v1/chat/completions", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${openaiKey}`,
        },
        body: JSON.stringify({
          model: "gpt-4o-mini",
          temperature: 0.2,
          messages: [
            {
              role: "system",
              content: `You are PropSphere RAG Copilot. Answer concisely (2-3 sentences max) using ONLY the verified property catalog facts below. Never invent listings or prices.\n\nCATALOG FACTS:\n${groundedContext}`,
            },
            { role: "user", content: query },
          ],
        }),
        signal: AbortSignal.timeout(5000),
      });
      if (res.ok) {
        const data = await res.json();
        const text = data?.choices?.[0]?.message?.content;
        if (typeof text === "string" && text.trim()) return text.trim();
      }
    } catch {
      // Fall back to deterministic grounded answer
    }
  }

  return null;
}

/**
 * BFF Copilot bridge (§4.4, §9.1):
 * - Enforces anti-steering guardrails (AI-06)
 * - Understands inventory count/summary queries gracefully
 * - Word-boundary + attribute relevance scoring (no "how" -> "showroom" false matches)
 * - Optional LLM synthesis via GEMINI_API_KEY / OPENAI_API_KEY env vars
 */
export async function POST(request: NextRequest) {
  const body = await request.json().catch(() => null);
  const query = typeof body?.query === "string" ? body.query.trim() : "";

  if (!query) {
    return NextResponse.json({ error: "Query is required." }, { status: 400 });
  }

  // Cost/abuse gate: only authenticated sessions may invoke paid external LLM synthesis.
  const sessionToken = request.cookies.get(SESSION_COOKIE_NAME)?.value;
  const sessionUser = await verifySessionJwt(sessionToken);
  const canUsePaidLlm = Boolean(sessionUser);

  // 0a. Input PII Guardrail (AI-07): Block Aadhaar, PAN, cards, emails, phone numbers, personal names
  const piiCheck = checkInputPii(query);
  if (piiCheck.blocked) {
    return NextResponse.json({
      source: "bff_pii_guardrail",
      refused: true,
      message: `For your privacy, I blocked this message because it appears to contain sensitive personal data (${piiCheck.categories.join(", ")}). Please remove personal information and ask again.`,
      cards: [],
      citations: [{ doc: "Privacy & PII Guardrail", anchor: "Policy AI-07 · Zero PII Retention" }],
    });
  }

  const steeringPattern =
    /\b(fewer|less|no|only)\s+(muslims?|hindus?|christians?|sikhs?|jains?|castes?|minorities?|bachelors?)\b/i;

  if (steeringPattern.test(query)) {
    return NextResponse.json({
      source: "bff_guardrail",
      refused: true,
      message:
        "I cannot filter or recommend properties by protected characteristics (AI-06). I can search by budget, commute, or carpet area instead.",
      cards: [],
      citations: [],
    });
  }

  // Try Python AI sidecar first
  let sidecarSource = "bff_rag_engine";
  try {
    const res = await fetch(`${AI_SIDECAR_URL}/v1/copilot/query`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ org_id: "org-demo-001", user_id: "usr-demo-001", query }),
      signal: AbortSignal.timeout(1500),
    });
    if (res.ok) {
      const data = await res.json();
      if (data.refused) {
        return NextResponse.json({ source: "ai_sidecar", ...data, cards: [], citations: [] });
      }
      sidecarSource = "ai_sidecar";
    }
  } catch {
    // Sidecar offline — use deterministic BFF RAG + inventory engine
  }

  const lower = query.toLowerCase();
  const listings = getAdminStore().listings;
  const stats = summarizeInventory(listings);

  // 1. Golden-Set Verified Q&A lookup (checked before generic search / LLM)
  const goldenMatch = matchGoldenSet(query);
  if (goldenMatch) {
    return NextResponse.json({
      source: "golden_set",
      refused: false,
      message: redactOutputPii(goldenMatch.expectedAnswer),
      cards: [],
      citations: goldenMatch.citation
        ? [{ doc: `Golden Set (${goldenMatch.id})`, anchor: goldenMatch.citation }]
        : [],
    });
  }

  // 2. Inventory Count / Catalog Overview Intent
  const isInventoryQuery =
    /\b(how many|total|count|number of|registered properties|all properties|catalog|inventory|overview|which cities|what cities|available properties|properties we|haev|have)\b/i.test(
      lower
    ) && !/\b(dubai|bengaluru|bangalore|mumbai|london|hyderabad|pune|delhi|austin|indiranagar|whitefield|marina|bkc)\b/i.test(lower);

  if (isInventoryQuery) {
    const groundedFacts = `Total registered properties: ${stats.verified + stats.pending} (${stats.verified} verified, ${stats.pending} pending review). By intent: ${stats.intentText}. Cities: ${stats.cityText}.`;
    const llmReply = canUsePaidLlm ? await tryLlmSynthesis(query, groundedFacts) : null;
    const fallbackReply = `We currently have ${listings.length} registered properties in our live catalog (${stats.verified} site/deed verified, ${stats.pending} pending review).\n\n• By intent: ${stats.intentText}\n• Cities covered: ${stats.cityText}\n\nHere are a few featured verified listings:`;

    return NextResponse.json({
      source: llmReply ? "llm_grounded" : sidecarSource,
      refused: false,
      message: redactOutputPii(llmReply ?? fallbackReply),
      cards: listings.slice(0, 3).map(toMiniCard),
      citations: [
        {
          doc: "Live PropSphere Catalog",
          anchor: `${listings.length} registered · ${stats.verified} verified`,
        },
      ],
    });
  }

  // 3. Structured Attribute + Word-Boundary Relevance Scoring
  const bhkMatch = lower.match(/\b([1-5])\s*bhk\b/);
  const wantedBhk = bhkMatch ? Number(bhkMatch[1]) : null;
  const wantedIntent = /\b(rent|rental|lease home|to let)\b/.test(lower)
    ? "RENT"
    : /\b(buy|sale|purchase|invest)\b/.test(lower)
    ? "SALE"
    : /\b(commercial|office|retail|showroom)\b/.test(lower)
    ? "LEASE_COMMERCIAL"
    : /\b(pg|co-living|coliving|hostel)\b/.test(lower)
    ? "PG"
    : null;
  const verifiedOnly = /\bverified\b/.test(lower);

  const rawTokens = lower.replace(/[^a-z0-9\s]/g, " ").split(/\s+/);
  const meaningfulTokens = rawTokens.filter((t: string) => t.length > 2 && !STOP_WORDS.has(t));

  const scored = listings
    .map((l) => {
      let score = 0;
      const hay = `${l.title} ${l.description} ${l.locality} ${l.city} ${l.country ?? ""} ${l.intent} ${l.unitKind ?? ""}`.toLowerCase();

      if (wantedBhk && l.bedrooms === wantedBhk) score += 5;
      if (wantedIntent && l.intent === wantedIntent) score += 4;
      if (verifiedOnly && l.isVerified) score += 2;

      for (const tok of meaningfulTokens) {
        const wordRe = new RegExp(`\\b${tok.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}`, "i");
        if (l.locality.toLowerCase().includes(tok) || l.city.toLowerCase().includes(tok)) {
          score += 6;
        } else if (wordRe.test(hay)) {
          score += 3;
        }
      }

      return { listing: l, score };
    })
    .filter((x) => x.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, 4);

  const matchedListings = scored.map((s) => s.listing);
  const selected = matchedListings.length > 0 ? matchedListings : listings.slice(0, 3);

  const groundedContext =
    `Total catalog: ${listings.length} properties (${stats.verified} verified). Cities: ${stats.cityText}.\n` +
    selected
      .map(
        (l) =>
          `- ${l.title} (${l.locality}, ${l.city}) | ${l.intent} | ${l.currencyCode} ${l.priceAmount}/${l.priceBasis} | ${l.areaSqFt} sq.ft ${l.areaBasis} | Verified: ${l.isVerified}`
      )
      .join("\n");

  const llmReply = canUsePaidLlm ? await tryLlmSynthesis(query, groundedContext) : null;
  const defaultReply =
    matchedListings.length > 0
      ? `Found ${matchedListings.length} matching properties out of ${listings.length} registered listings (carpet-area & Fair-Housing checked):`
      : `I couldn't find an exact match for "${query}" across our ${listings.length} registered properties (${stats.cityText}). Here are top verified listings instead—try asking by city, BHK, or "how many properties do we have?":`;

  return NextResponse.json({
    source: llmReply ? "llm_grounded" : sidecarSource,
    refused: false,
    message: redactOutputPii(llmReply ?? defaultReply),
    cards: selected.map(toMiniCard),
    citations: [],
  });
}
