import { NextRequest, NextResponse } from "next/server";
import { getAdminStore } from "@/lib/admin-store";

/**
 * Admin Command Center BFF API:
 * Manages Properties (verify/promote/delete), CMS Studio config, and Email Campaigns.
 */
export async function GET() {
  const store = getAdminStore();
  return NextResponse.json({
    listings: store.listings,
    cms: store.cms,
    campaigns: store.campaigns,
  });
}

export async function POST(request: NextRequest) {
  const body = await request.json().catch(() => null);
  if (!body || typeof body.action !== "string") {
    return NextResponse.json({ error: "Invalid action payload." }, { status: 400 });
  }

  const store = getAdminStore();

  switch (body.action) {
    case "TOGGLE_VERIFY": {
      const target = store.listings.find((l) => l.id === body.id);
      if (!target) return NextResponse.json({ error: "Listing not found" }, { status: 404 });
      target.isVerified = !target.isVerified;
      target.verificationLevel = target.isVerified ? "SITE_VERIFIED" : "NONE";
      return NextResponse.json({ listing: target });
    }

    case "TOGGLE_PROMOTE": {
      const target = store.listings.find((l) => l.id === body.id);
      if (!target) return NextResponse.json({ error: "Listing not found" }, { status: 404 });
      target.isPromoted = !target.isPromoted;
      return NextResponse.json({ listing: target });
    }

    case "UPDATE_CMS": {
      store.cms = {
        announcementText: String(body.announcementText ?? store.cms.announcementText),
        heroTitleOverride: String(body.heroTitleOverride ?? store.cms.heroTitleOverride),
        featuredCity: String(body.featuredCity ?? store.cms.featuredCity),
        maintenanceMode: Boolean(body.maintenanceMode),
        updatedAt: new Date().toISOString(),
      };
      return NextResponse.json({ cms: store.cms });
    }

    case "CREATE_CAMPAIGN": {
      const campaign = {
        id: `cmp-${Date.now().toString().slice(-4)}`,
        name: String(body.name ?? "Untitled Campaign"),
        segment: body.segment ?? "VERIFIED_BUYERS",
        subject: String(body.subject ?? "New Verified Properties"),
        body: String(body.body ?? ""),
        status: "SENT" as const,
        recipients: Number(body.recipients ?? 850),
        openRatePct: 0,
        clickRatePct: 0,
        sentAt: new Date().toISOString(),
      };
      store.campaigns.unshift(campaign);
      return NextResponse.json({ campaign }, { status: 201 });
    }

    default:
      return NextResponse.json({ error: "Unsupported admin action" }, { status: 400 });
  }
}
