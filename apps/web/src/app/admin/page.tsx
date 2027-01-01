"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  LayoutDashboard,
  Building2,
  FileEdit,
  Mail,
  ShieldCheck,
  Sparkles,
  Send,
  CheckCircle2,
  ExternalLink,
  Kanban,
  Sliders,
  Database,
  RefreshCw,
} from "lucide-react";
import { formatListingPrice, type ListingSummary } from "@/lib/domain";
import type { CmsConfig, EmailCampaign } from "@/lib/admin-store";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

type AdminTab = "OVERVIEW" | "PROPERTIES" | "CRM" | "CMS" | "CAMPAIGNS" | "RAG";

interface LeadCard {
  id: string;
  name: string;
  property: string;
  score: number;
  stage: "NEW" | "CONTACTED" | "VISIT_SCHEDULED" | "QUALIFIED";
}

const INITIAL_LEADS: LeadCard[] = [
  { id: "ld-1", name: "Rohan Mehta", property: "Indiranagar 2 BHK", score: 86, stage: "NEW" },
  { id: "ld-2", name: "Sarah Jenkins", property: "Canary Wharf 2-Bed", score: 92, stage: "CONTACTED" },
  { id: "ld-3", name: "Tariq Al-Mansoor", property: "Dubai Marina 2 BHK", score: 88, stage: "VISIT_SCHEDULED" },
  { id: "ld-4", name: "Ananya Iyer", property: "Koramangala 3 BHK", score: 95, stage: "QUALIFIED" },
];

/**
 * Admin Command Center (/admin):
 * - Overview KPIs
 * - Real Estate & PMS Inventory Management (Verify / Promote live toggles)
 * - CMS Studio (Announcement banner, Hero headline override, Featured city, Maintenance mode)
 * - Email Campaigns (Segment targeting, compose & dispatch)
 */
export default function AdminCommandCenterPage() {
  const [tab, setTab] = useState<AdminTab>("OVERVIEW");
  const [listings, setListings] = useState<ListingSummary[]>([]);
  const [cms, setCms] = useState<CmsConfig | null>(null);
  const [campaigns, setCampaigns] = useState<EmailCampaign[]>([]);
  const [leads, setLeads] = useState<LeadCard[]>(INITIAL_LEADS);
  const [flags, setFlags] = useState({ aiCopilot: true, tours360: true, instantBooking: true });
  const [statusMsg, setStatusMsg] = useState<string | null>(null);

  // New Email Campaign state
  const [campName, setCampName] = useState("Q1 Verified Homes Spotlight");
  const [campSegment, setCampSegment] = useState<EmailCampaign["segment"]>("VERIFIED_BUYERS");
  const [campSubject, setCampSubject] = useState("20 Site-Verified Properties Ready for Viewing");
  const [campBody, setCampBody] = useState(
    "Explore newly audited RERA residences across Bengaluru, Mumbai & Dubai with transparent carpet-area pricing."
  );

  useEffect(() => {
    fetch("/api/bff/admin")
      .then((r) => r.json())
      .then((d) => {
        setListings(d.listings ?? []);
        setCms(d.cms ?? null);
        setCampaigns(d.campaigns ?? []);
      })
      .catch(() => {});
  }, []);

  async function toggleVerify(id: string) {
    const res = await fetch("/api/bff/admin", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "TOGGLE_VERIFY", id }),
    });
    if (res.ok) {
      const { listing } = await res.json();
      setListings((prev) => prev.map((l) => (l.id === id ? listing : l)));
      setStatusMsg(`Updated verification status for ${listing.id}.`);
    }
  }

  async function togglePromote(id: string) {
    const res = await fetch("/api/bff/admin", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "TOGGLE_PROMOTE", id }),
    });
    if (res.ok) {
      const { listing } = await res.json();
      setListings((prev) => prev.map((l) => (l.id === id ? listing : l)));
      setStatusMsg(`Updated promoted status for ${listing.id}.`);
    }
  }

  async function saveCms(e: React.FormEvent) {
    e.preventDefault();
    if (!cms) return;
    const res = await fetch("/api/bff/admin", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "UPDATE_CMS", ...cms }),
    });
    if (res.ok) {
      const data = await res.json();
      setCms(data.cms);
      setStatusMsg("CMS Studio changes published.");
    }
  }

  async function sendCampaign(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch("/api/bff/admin", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "CREATE_CAMPAIGN",
        name: campName,
        segment: campSegment,
        subject: campSubject,
        body: campBody,
        recipients: 1240,
      }),
    });
    if (res.ok) {
      const { campaign } = await res.json();
      setCampaigns((prev) => [campaign, ...prev]);
      setStatusMsg(`Email campaign "${campaign.name}" dispatched to ${campaign.recipients} recipients.`);
    }
  }

  const verifiedCount = listings.filter((l) => l.isVerified).length;
  const promotedCount = listings.filter((l) => l.isPromoted).length;

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-[var(--text-primary)] sm:text-3xl">
            Admin Command Center
          </h1>
          <p className="text-sm text-[var(--text-muted)]">
            Manage Real Estate &amp; PMS Inventory, Live CMS Studio, Email Campaigns, and Verification Ops.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Link
            href="/admin/settings"
            className="inline-flex items-center gap-1.5 rounded-[8px] border border-[var(--border-subtle)] bg-[var(--surface-raised)] px-3 py-2 text-xs font-semibold text-[var(--text-primary)] hover:border-[var(--brand-primary)]"
          >
            Settings &amp; Keys
          </Link>
          <Link
            href="/admin/verification"
            className="inline-flex items-center gap-1.5 rounded-[8px] border border-[var(--border-subtle)] bg-[var(--surface-raised)] px-3 py-2 text-xs font-semibold text-[var(--text-primary)] hover:border-[var(--brand-primary)]"
          >
            Ops Queue <ExternalLink className="size-3.5" />
          </Link>
          <Link
            href="/login"
            className="inline-flex items-center gap-1.5 rounded-[8px] bg-[var(--brand-primary)] px-3 py-2 text-xs font-semibold text-white"
          >
            JWT / MFA Session
          </Link>
        </div>
      </div>

      {/* Tab Navigation */}
      <div className="mt-6 flex flex-wrap gap-2 border-b border-[var(--border-subtle)] pb-3">
        {(
          [
            { id: "OVERVIEW", label: "Overview", icon: LayoutDashboard },
            { id: "PROPERTIES", label: `Real Estate & PMS (${listings.length})`, icon: Building2 },
            { id: "CRM", label: `CRM Pipeline (${leads.length})`, icon: Kanban },
            { id: "CMS", label: "CMS & Flags", icon: FileEdit },
            { id: "CAMPAIGNS", label: `Email Campaigns (${campaigns.length})`, icon: Mail },
            { id: "RAG", label: "AI RAG Sync", icon: Database },
          ] as const
        ).map((item) => {
          const Icon = item.icon;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id)}
              className={`inline-flex cursor-pointer items-center gap-2 rounded-[10px] px-4 py-2 text-sm font-semibold transition-colors ${
                tab === item.id
                  ? "bg-[var(--brand-primary)] text-white"
                  : "border border-[var(--border-subtle)] bg-[var(--surface-raised)] text-[var(--text-muted)] hover:text-[var(--text-primary)]"
              }`}
            >
              <Icon className="size-4" aria-hidden="true" />
              <span>{item.label}</span>
            </button>
          );
        })}
      </div>

      {statusMsg && (
        <div role="status" className="mt-4 flex items-center gap-2 rounded-[10px] tone-success px-4 py-2.5 text-xs font-semibold">
          <CheckCircle2 className="size-4" aria-hidden="true" />
          <span>{statusMsg}</span>
        </div>
      )}

      {/* TAB 1: OVERVIEW */}
      {tab === "OVERVIEW" && (
        <div className="mt-6 space-y-6">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div className="rounded-[12px] border border-[var(--border-subtle)] bg-[var(--surface-raised)] p-5">
              <div className="text-xs font-medium text-[var(--text-muted)]">Total Active Listings</div>
              <div className="mt-2 font-mono-tabular text-3xl font-bold text-[var(--text-primary)]">
                {listings.length}
              </div>
              <div className="mt-1 text-xs text-[var(--accent-teal)]">India · UAE · UK · US</div>
            </div>
            <div className="rounded-[12px] border border-[var(--border-subtle)] bg-[var(--surface-raised)] p-5">
              <div className="text-xs font-medium text-[var(--text-muted)]">Site / Deed Verified</div>
              <div className="mt-2 font-mono-tabular text-3xl font-bold text-[var(--accent-teal)]">
                {verifiedCount}
              </div>
              <div className="mt-1 text-xs text-[var(--text-muted)]">
                {listings.length ? Math.round((verifiedCount / listings.length) * 100) : 0}% verification rate
              </div>
            </div>
            <div className="rounded-[12px] border border-[var(--border-subtle)] bg-[var(--surface-raised)] p-5">
              <div className="text-xs font-medium text-[var(--text-muted)]">Promoted Inventory</div>
              <div className="mt-2 font-mono-tabular text-3xl font-bold text-[var(--brand-primary)]">
                {promotedCount}
              </div>
              <div className="mt-1 text-xs text-[var(--text-muted)]">Labelled &ldquo;Promoted&rdquo; (BIZ-04)</div>
            </div>
            <div className="rounded-[12px] border border-[var(--border-subtle)] bg-[var(--surface-raised)] p-5">
              <div className="text-xs font-medium text-[var(--text-muted)]">Email Campaigns Sent</div>
              <div className="mt-2 font-mono-tabular text-3xl font-bold text-[var(--text-primary)]">
                {campaigns.length}
              </div>
              <div className="mt-1 text-xs text-[var(--text-muted)]">Avg Open Rate: 48.4%</div>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            <Link href="/pms" className="rounded-[12px] border border-[var(--border-subtle)] bg-[var(--surface-raised)] p-5 hover:border-[var(--brand-primary)]">
              <div className="font-display text-base font-bold text-[var(--text-primary)]">PMS &amp; Rent Ledger →</div>
              <p className="mt-1 text-xs text-[var(--text-muted)]">Active leases, idempotent rent runs, and maintenance COI SLAs.</p>
            </Link>
            <Link href="/owner" className="rounded-[12px] border border-[var(--border-subtle)] bg-[var(--surface-raised)] p-5 hover:border-[var(--brand-primary)]">
              <div className="font-display text-base font-bold text-[var(--text-primary)]">Owner Payouts &amp; Tax →</div>
              <p className="mt-1 text-xs text-[var(--text-muted)]">Dual-approval payout runs, statements, and TDS 194-IA.</p>
            </Link>
            <Link href="/society" className="rounded-[12px] border border-[var(--border-subtle)] bg-[var(--surface-raised)] p-5 hover:border-[var(--brand-primary)]">
              <div className="font-display text-base font-bold text-[var(--text-primary)]">Society &amp; Trust Accounts →</div>
              <p className="mt-1 text-xs text-[var(--text-muted)]">Visitor OTP gate passes and segregated client trust accounts.</p>
            </Link>
          </div>
        </div>
      )}

      {/* TAB 2: REAL ESTATE & PMS PROPERTIES */}
      {tab === "PROPERTIES" && (
        <div className="mt-6 overflow-x-auto rounded-[12px] border border-[var(--border-subtle)] bg-[var(--surface-raised)]">
          <table className="min-w-full divide-y divide-[var(--border-subtle)] text-left text-sm">
            <thead className="bg-[var(--surface-base)] text-xs font-semibold uppercase text-[var(--text-muted)]">
              <tr>
                <th className="px-4 py-3">Property</th>
                <th className="px-4 py-3">Location</th>
                <th className="px-4 py-3">Price</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-subtle)]">
              {listings.map((item) => (
                <tr key={item.id} className="hover:bg-[var(--surface-base)]">
                  <td className="px-4 py-3">
                    <div className="font-semibold text-[var(--text-primary)]">{item.title}</div>
                    <div className="font-mono-tabular text-xs text-[var(--text-muted)]">
                      {item.id} · {item.areaSqFt} sq.ft ({item.areaBasis})
                    </div>
                  </td>
                  <td className="px-4 py-3 text-xs text-[var(--text-muted)]">
                    {item.locality}, {item.city} ({item.country ?? "India"})
                  </td>
                  <td className="px-4 py-3 font-mono-tabular font-semibold text-[var(--text-primary)]">
                    {formatListingPrice(item.priceAmount, item.currencyCode, item.priceBasis)}
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex flex-wrap gap-1.5">
                      {item.isVerified ? (
                        <Badge variant="verified">
                          <ShieldCheck className="size-3" /> {item.verificationLevel}
                        </Badge>
                      ) : (
                        <Badge variant="warning">Unverified</Badge>
                      )}
                      {item.isPromoted && <Badge variant="brand">Promoted</Badge>}
                    </div>
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex gap-2">
                      <Button size="sm" variant="secondary" onClick={() => toggleVerify(item.id)}>
                        {item.isVerified ? "Revoke Verify" : "Verify"}
                      </Button>
                      <Button size="sm" variant="ghost" onClick={() => togglePromote(item.id)}>
                        {item.isPromoted ? "Unpromote" : "Promote"}
                      </Button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* TAB 2B: CRM LEAD PIPELINE KANBAN */}
      {tab === "CRM" && (
        <div className="mt-6 grid gap-4 md:grid-cols-4">
          {(["NEW", "CONTACTED", "VISIT_SCHEDULED", "QUALIFIED"] as const).map((col) => (
            <div key={col} className="rounded-[12px] border border-[var(--border-subtle)] bg-[var(--surface-base)] p-3.5">
              <div className="mb-3 flex items-center justify-between text-xs font-bold uppercase tracking-wide text-[var(--text-muted)]">
                <span>{col.replace("_", " ")}</span>
                <span className="font-mono-tabular">{leads.filter((l) => l.stage === col).length}</span>
              </div>
              <div className="space-y-2.5">
                {leads
                  .filter((l) => l.stage === col)
                  .map((lead) => (
                    <div key={lead.id} className="rounded-[10px] border border-[var(--border-subtle)] bg-[var(--surface-raised)] p-3 text-xs">
                      <div className="flex items-center justify-between font-semibold text-[var(--text-primary)]">
                        <span>{lead.name}</span>
                        <Badge variant="verified">Score {lead.score}</Badge>
                      </div>
                      <div className="mt-1 text-[var(--text-muted)]">{lead.property}</div>
                      {col !== "QUALIFIED" && (
                        <button
                          type="button"
                          onClick={() => {
                            const order = ["NEW", "CONTACTED", "VISIT_SCHEDULED", "QUALIFIED"] as const;
                            const nextStage = order[order.indexOf(col) + 1];
                            setLeads((prev) => prev.map((x) => (x.id === lead.id ? { ...x, stage: nextStage } : x)));
                            setStatusMsg(`Moved ${lead.name} to ${nextStage}.`);
                          }}
                          className="mt-2.5 w-full cursor-pointer rounded-[6px] bg-[var(--surface-base)] py-1 font-semibold text-[var(--brand-primary)] hover:bg-[var(--brand-primary)] hover:text-white"
                        >
                          Advance Stage →
                        </button>
                      )}
                    </div>
                  ))}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* TAB 3: CMS STUDIO & FEATURE FLAGS */}
      {tab === "CMS" && cms && (
        <div className="mt-6 grid gap-6 lg:grid-cols-12">
        <form onSubmit={saveCms} className="space-y-4 rounded-[14px] border border-[var(--border-subtle)] bg-[var(--surface-raised)] p-6 lg:col-span-7">
          <div className="flex items-center gap-2 font-display text-lg font-bold text-[var(--text-primary)]">
            <Sparkles className="size-5 text-[var(--brand-primary)]" aria-hidden="true" />
            Live Site CMS Studio (ADM-04)
          </div>

          <div>
            <label htmlFor="cms-announcement" className="block text-xs font-semibold text-[var(--text-primary)]">
              Global Announcement Banner
            </label>
            <input
              id="cms-announcement"
              type="text"
              value={cms.announcementText}
              onChange={(e) => setCms({ ...cms, announcementText: e.target.value })}
              className="mt-1 h-10 w-full rounded-[8px] border border-[var(--border-subtle)] bg-[var(--surface-base)] px-3 text-sm text-[var(--text-primary)]"
            />
          </div>

          <div>
            <label htmlFor="cms-city" className="block text-xs font-semibold text-[var(--text-primary)]">
              Featured Market Spotlight
            </label>
            <input
              id="cms-city"
              type="text"
              value={cms.featuredCity}
              onChange={(e) => setCms({ ...cms, featuredCity: e.target.value })}
              className="mt-1 h-10 w-full rounded-[8px] border border-[var(--border-subtle)] bg-[var(--surface-base)] px-3 text-sm text-[var(--text-primary)]"
            />
          </div>

          <label className="flex items-center gap-2 text-sm text-[var(--text-primary)]">
            <input
              type="checkbox"
              checked={cms.maintenanceMode}
              onChange={(e) => setCms({ ...cms, maintenanceMode: e.target.checked })}
              className="size-4 rounded"
            />
            <span>Enable Emergency Maintenance Mode (ADM-05)</span>
          </label>

          <Button type="submit">Publish CMS Changes</Button>
        </form>

        <div className="space-y-4 rounded-[14px] border border-[var(--border-subtle)] bg-[var(--surface-raised)] p-6 lg:col-span-5">
          <div className="flex items-center gap-2 font-display text-lg font-bold text-[var(--text-primary)]">
            <Sliders className="size-5 text-[var(--accent-teal)]" aria-hidden="true" />
            Platform Feature Flags (ADM-05)
          </div>
          {(
            [
              { key: "aiCopilot", label: "Bottom-Docked AI RAG Copilot" },
              { key: "tours360", label: "360° Virtual Tour Embeds" },
              { key: "instantBooking", label: "Instant Site Visit Booking" },
            ] as const
          ).map((f) => (
            <label key={f.key} className="flex items-center justify-between rounded-[8px] border border-[var(--border-subtle)] bg-[var(--surface-base)] px-3.5 py-2.5 text-sm">
              <span className="font-medium text-[var(--text-primary)]">{f.label}</span>
              <input
                type="checkbox"
                checked={flags[f.key]}
                onChange={(e) => {
                  setFlags({ ...flags, [f.key]: e.target.checked });
                  setStatusMsg(`Toggled feature flag ${f.key}.`);
                }}
                className="size-4 rounded"
              />
            </label>
          ))}
        </div>
        </div>
      )}

      {/* TAB 4: EMAIL CAMPAIGNS */}
      {tab === "CAMPAIGNS" && (
        <div className="mt-6 grid gap-6 lg:grid-cols-12">
          <form onSubmit={sendCampaign} className="space-y-4 rounded-[14px] border border-[var(--border-subtle)] bg-[var(--surface-raised)] p-6 lg:col-span-5">
            <h2 className="font-display text-lg font-bold text-[var(--text-primary)]">
              Create &amp; Send Email Campaign
            </h2>
            <div>
              <label htmlFor="camp-name" className="block text-xs font-semibold text-[var(--text-primary)]">Campaign Name</label>
              <input
                id="camp-name"
                type="text"
                required
                value={campName}
                onChange={(e) => setCampName(e.target.value)}
                className="mt-1 h-10 w-full rounded-[8px] border border-[var(--border-subtle)] bg-[var(--surface-base)] px-3 text-sm text-[var(--text-primary)]"
              />
            </div>
            <div>
              <label htmlFor="camp-seg" className="block text-xs font-semibold text-[var(--text-primary)]">Target Segment</label>
              <select
                id="camp-seg"
                value={campSegment}
                onChange={(e) => setCampSegment(e.target.value as EmailCampaign["segment"])}
                className="mt-1 h-10 w-full rounded-[8px] border border-[var(--border-subtle)] bg-[var(--surface-base)] px-3 text-sm text-[var(--text-primary)]"
              >
                <option value="VERIFIED_BUYERS">Verified Buyers (1,240)</option>
                <option value="ACTIVE_TENANTS">Active Tenants (890)</option>
                <option value="NRI_LANDLORDS">NRI &amp; Global Landlords (1,420)</option>
                <option value="AGENCY_LEADS">Property Management Agencies (680)</option>
              </select>
            </div>
            <div>
              <label htmlFor="camp-subj" className="block text-xs font-semibold text-[var(--text-primary)]">Email Subject</label>
              <input
                id="camp-subj"
                type="text"
                required
                value={campSubject}
                onChange={(e) => setCampSubject(e.target.value)}
                className="mt-1 h-10 w-full rounded-[8px] border border-[var(--border-subtle)] bg-[var(--surface-base)] px-3 text-sm text-[var(--text-primary)]"
              />
            </div>
            <div>
              <label htmlFor="camp-body" className="block text-xs font-semibold text-[var(--text-primary)]">Message Body</label>
              <textarea
                id="camp-body"
                rows={3}
                required
                value={campBody}
                onChange={(e) => setCampBody(e.target.value)}
                className="mt-1 w-full rounded-[8px] border border-[var(--border-subtle)] bg-[var(--surface-base)] p-3 text-sm text-[var(--text-primary)]"
              />
            </div>
            <Button type="submit" className="w-full">
              <Send className="size-4" aria-hidden="true" />
              Dispatch Campaign Now
            </Button>
          </form>

          <div className="space-y-3 lg:col-span-7">
            <h2 className="font-display text-lg font-bold text-[var(--text-primary)]">
              Campaign History &amp; Performance
            </h2>
            {campaigns.map((c) => (
              <div key={c.id} className="rounded-[12px] border border-[var(--border-subtle)] bg-[var(--surface-raised)] p-5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="font-display text-base font-bold text-[var(--text-primary)]">{c.name}</div>
                  <Badge variant={c.status === "SENT" ? "verified" : "brand"}>{c.status}</Badge>
                </div>
                <p className="mt-1 text-xs font-medium text-[var(--text-muted)]">Subject: {c.subject}</p>
                <div className="mt-3 flex flex-wrap gap-4 border-t border-[var(--border-subtle)] pt-3 font-mono-tabular text-xs text-[var(--text-primary)]">
                  <span>Segment: {c.segment}</span>
                  <span>Recipients: {c.recipients.toLocaleString("en-IN")}</span>
                  <span>Open: {c.openRatePct}%</span>
                  <span>CTR: {c.clickRatePct}%</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 5: AI RAG KNOWLEDGE BASE SYNC */}
      {tab === "RAG" && (
        <div className="mt-6 space-y-4 rounded-[14px] border border-[var(--border-subtle)] bg-[var(--surface-raised)] p-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-display text-lg font-bold text-[var(--text-primary)]">
                Admin RAG Knowledge Base Sync (pgvector · AI-03/04)
              </h2>
              <p className="text-xs text-[var(--text-muted)]">
                Public corpus (brochures, bye-laws) and private tenant-scoped leases are indexed separately with ACLs.
              </p>
            </div>
            <Button onClick={() => setStatusMsg("Triggered pgvector re-indexing across 3 knowledge documents.")}>
              <RefreshCw className="size-4" aria-hidden="true" />
              Re-Index Vector Store
            </Button>
          </div>
          <div className="grid gap-3 sm:grid-cols-3">
            {[
              { title: "Society Bye-Laws v2.4.pdf", scope: "PUBLIC_CORPUS", chunks: 42 },
              { title: "RERA Compliance & Carpet Guide.md", scope: "PUBLIC_CORPUS", chunks: 28 },
              { title: "Active Tenant Leases (Org-Scoped)", scope: "PRIVATE_TENANT", chunks: 64 },
            ].map((doc) => (
              <div key={doc.title} className="rounded-[10px] border border-[var(--border-subtle)] bg-[var(--surface-base)] p-4 text-xs">
                <div className="font-bold text-[var(--text-primary)]">{doc.title}</div>
                <div className="mt-2 flex items-center justify-between">
                  <Badge variant={doc.scope === "PUBLIC_CORPUS" ? "verified" : "brand"}>{doc.scope}</Badge>
                  <span className="font-mono-tabular text-[var(--text-muted)]">{doc.chunks} chunks</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
