import { SEED_LISTINGS } from "./seed-data";
import type { ListingSummary } from "./domain";

export interface CmsConfig {
  announcementText: string;
  heroTitleOverride: string;
  featuredCity: string;
  maintenanceMode: boolean;
  updatedAt: string;
}

export interface EmailCampaign {
  id: string;
  name: string;
  segment: "VERIFIED_BUYERS" | "ACTIVE_TENANTS" | "NRI_LANDLORDS" | "AGENCY_LEADS";
  subject: string;
  body: string;
  status: "SENT" | "SCHEDULED" | "DRAFT";
  recipients: number;
  openRatePct: number;
  clickRatePct: number;
  sentAt: string;
}

interface AdminMemoryStore {
  listings: ListingSummary[];
  cms: CmsConfig;
  campaigns: EmailCampaign[];
}

const globalForStore = globalThis as unknown as { __propSphereAdminStore?: AdminMemoryStore };

export function getAdminStore(): AdminMemoryStore {
  if (!globalForStore.__propSphereAdminStore) {
    globalForStore.__propSphereAdminStore = {
      listings: SEED_LISTINGS.map((l) => ({ ...l })),
      cms: {
        announcementText: "Q1 2027 RERA & Trust-Accounting Verified Inventory Live Across India, UAE, UK & US",
        heroTitleOverride: "",
        featuredCity: "Bengaluru & Dubai",
        maintenanceMode: false,
        updatedAt: new Date().toISOString(),
      },
      campaigns: [
        {
          id: "cmp-01",
          name: "Dubai & NRI Yield Digest — Dec 2026",
          segment: "NRI_LANDLORDS",
          subject: "New Site-Verified Residences in Indiranagar & Dubai Marina",
          body: "Explore freshly verified carpet-area listings with automated rent & TDS reporting.",
          status: "SENT",
          recipients: 1420,
          openRatePct: 48.4,
          clickRatePct: 12.1,
          sentAt: "2026-12-20T09:00:00Z",
        },
        {
          id: "cmp-02",
          name: "Agency Trust Accounting Webinar Invite",
          segment: "AGENCY_LEADS",
          subject: "Eliminate commingled deposits & cut owner statements to 3 clicks",
          body: "Join our live walkthrough of PropSphere AI's double-entry ledger and dual-approval payouts.",
          status: "SCHEDULED",
          recipients: 680,
          openRatePct: 0,
          clickRatePct: 0,
          sentAt: "2026-12-26T14:00:00Z",
        },
      ],
    };
  }
  return globalForStore.__propSphereAdminStore;
}
