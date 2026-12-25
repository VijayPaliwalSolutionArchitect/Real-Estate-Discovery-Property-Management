import { NextRequest, NextResponse } from "next/server";
import { evaluateFairHousingCopy } from "@/lib/domain";
import { getAdminStore } from "@/lib/admin-store";

const API_BASE_URL = process.env.API_BASE_URL ?? "http://localhost:5100";

/**
 * BFF Listings proxy (§8.2): forwards search queries to .NET 10 API when reachable,
 * or falls back cleanly to local seeded catalog in offline dev mode.
 */
export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const intent = searchParams.get("intent");
  const city = searchParams.get("city");
  const q = searchParams.get("q")?.toLowerCase().trim();
  const maxPrice = Number(searchParams.get("maxPrice") ?? "0");
  const verifiedOnly = searchParams.get("verifiedOnly") === "true";

  // Attempt upstream .NET 10 API first with short timeout
  try {
    const upstreamUrl = new URL(`${API_BASE_URL}/api/v1/listings`);
    searchParams.forEach((value, key) => upstreamUrl.searchParams.set(key, value));

    const res = await fetch(upstreamUrl.toString(), {
      signal: AbortSignal.timeout(1200),
      headers: { Accept: "application/json" },
      cache: "no-store",
    });

    if (res.ok) {
      const data = await res.json();
      return NextResponse.json({ source: "api", ...data });
    }
  } catch {
    // Upstream offline in local UI dev — fall back to deterministic seed filter
  }

  const filtered = getAdminStore().listings.filter((item) => {
    if (intent && item.intent !== intent) return false;
    if (city && item.city.toLowerCase() !== city.toLowerCase()) return false;
    if (verifiedOnly && !item.isVerified) return false;
    if (maxPrice > 0 && item.priceAmount > maxPrice) return false;
    if (q) {
      const haystack = `${item.title} ${item.locality} ${item.city} ${item.description}`.toLowerCase();
      if (!haystack.includes(q)) return false;
    }
    return true;
  });

  return NextResponse.json({
    source: "seed_fallback",
    items: filtered,
    hasMore: false,
    nextCursor: null,
  });
}

export async function POST(request: NextRequest) {
  const body = await request.json().catch(() => null);
  if (!body) {
    return NextResponse.json({ title: "Invalid JSON payload", detail: "Request body must be valid JSON." }, { status: 400 });
  }

  const title = String(body.title ?? "").trim();
  const description = String(body.description ?? "").trim();
  const city = String(body.city ?? "Bengaluru").trim() || "Bengaluru";
  const locality = String(body.locality ?? "Indiranagar").trim() || "Indiranagar";
  const priceAmount = Number(body.priceAmount ?? 0);
  const areaSqFt = Number(body.areaSqFt ?? 0);
  const bedrooms = body.bedrooms !== undefined ? Number(body.bedrooms) : 2;
  const intent = (body.intent ?? "RENT") as "SALE" | "RENT" | "LEASE_COMMERCIAL" | "PG";
  const areaBasis = (body.areaBasis ?? "CARPET") as "CARPET" | "BUILT_UP" | "SUPER_BUILT_UP" | "PLOT";
  const rawImageUrl = typeof body.imageUrl === "string" ? body.imageUrl.trim() : "";
  const safeImageUrl =
    rawImageUrl.startsWith("data:image/jpeg;base64,") ||
    rawImageUrl.startsWith("data:image/png;base64,") ||
    rawImageUrl.startsWith("/images/")
      ? rawImageUrl
      : "/images/properties/prop-01.jpg";

  const fieldErrors: Record<string, string> = {};
  if (!title || title.length < 6) {
    fieldErrors.title = "Enter a descriptive listing headline (at least 6 characters).";
  }
  if (!description || description.length < 15) {
    fieldErrors.description = "Add property details (floor, facing, transit) — at least 15 characters.";
  }
  if (!Number.isFinite(priceAmount) || priceAmount <= 0) {
    fieldErrors.price = "Enter a valid positive price amount.";
  }
  if (!Number.isFinite(areaSqFt) || areaSqFt <= 0) {
    fieldErrors.areaSqFt = "Enter a valid positive area in sq.ft.";
  }

  if (Object.keys(fieldErrors).length > 0) {
    return NextResponse.json(
      {
        title: "Missing or invalid fields",
        detail: "Please complete the highlighted fields before submitting.",
        fieldErrors,
      },
      { status: 422 }
    );
  }

  const fairHousing = evaluateFairHousingCopy(title, description);
  if (!fairHousing.allowed) {
    return NextResponse.json(
      {
        title: "Fair-housing policy violation",
        detail: "Listing copy contains prohibited discriminatory terms (TRUST-05).",
        reasons: fairHousing.reasons,
      },
      { status: 422 }
    );
  }

  const now = new Date();
  const id = `lst-${Date.now()}`;
  const priceBasis: "TOTAL" | "PER_MONTH" | "PER_SQFT" | "PER_BED" =
    intent === "SALE" ? "TOTAL" : intent === "LEASE_COMMERCIAL" ? "PER_SQFT" : intent === "PG" ? "PER_BED" : "PER_MONTH";

  const newListing = {
    id,
    propertyId: `prop-${Date.now()}`,
    title,
    description,
    intent,
    unitKind: intent === "LEASE_COMMERCIAL" ? "OFFICE" : "APARTMENT",
    highlights: ["Pending Audit", `${areaSqFt} sq.ft ${areaBasis}`, locality],
    accentHue: "from-sky-600 to-cyan-500",
    imageUrl: safeImageUrl,
    priceAmount,
    currencyCode: "INR",
    priceBasis,
    areaSqFt,
    areaBasis,
    bedrooms,
    bathrooms: Math.max(1, bedrooms),
    locality,
    city,
    country: "India",
    latitude: 12.9784,
    longitude: 77.6408,
    isVerified: false,
    verificationLevel: "NONE" as const,
    verificationEvidence: "Submitted via Post Property Wizard — awaiting Site Ops audit.",
    isPromoted: false,
    isAiStagedMedia: false,
    duplicateAgentCount: 1,
    lastConfirmedAt: now.toISOString(),
    expiresAt: new Date(now.getTime() + 30 * 86400_000).toISOString(),
    chargesBreakdown: {
      baseLabel: intent === "SALE" ? "Base Consideration" : "Monthly Rent",
      baseAmount: priceAmount,
      brokerageTerms: "Zero-brokerage owner submission",
    },
  };

  getAdminStore().listings.unshift(newListing);

  return NextResponse.json(
    {
      id,
      status: "PENDING_VERIFICATION",
      message: "Listing queued for verification ops review and added to catalog.",
      listing: newListing,
    },
    { status: 201 }
  );
}
