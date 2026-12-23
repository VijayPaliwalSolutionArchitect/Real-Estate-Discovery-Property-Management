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
    return NextResponse.json({ title: "Invalid JSON payload" }, { status: 400 });
  }

  const fairHousing = evaluateFairHousingCopy(body.title ?? "", body.description ?? "");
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

  return NextResponse.json(
    {
      id: `lst-${Date.now()}`,
      status: "PENDING_VERIFICATION",
      message: "Listing queued for verification ops review.",
    },
    { status: 201 }
  );
}
