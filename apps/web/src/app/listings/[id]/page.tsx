import Link from "next/link";
import { notFound } from "next/navigation";
import { ShieldCheck, Layers, Sparkles, ArrowLeft, PhoneCall, CalendarCheck } from "lucide-react";
import { formatAreaBasisLabel, formatListingPrice } from "@/lib/domain";
import { SEED_LISTINGS } from "@/lib/seed-data";

interface PdpProps {
  params: Promise<{ id: string }>;
}

/**
 * Property Detail Page (MKT-07, §7.2):
 * - Verified badge with evidence summary & expiry timestamp
 * - Explicit Carpet/Plot area basis + loading %
 * - Full charges breakdown (base, monthly maintenance, brokerage)
 * - AI-staged photo disclosure
 * - Lead & Visit CTA with contact-masking notice (LEAD-06)
 */
export default async function ListingDetailPage({ params }: PdpProps) {
  const { id } = await params;
  const listing = SEED_LISTINGS.find((l) => l.id === id);

  if (!listing) {
    notFound();
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <Link
        href="/search"
        className="inline-flex items-center gap-1.5 text-sm font-medium text-[var(--text-muted)] hover:text-[var(--text-primary)]"
      >
        <ArrowLeft className="h-4 w-4" aria-hidden="true" />
        Back to search
      </Link>

      <div className="mt-5 grid gap-8 lg:grid-cols-12">
        {/* Main Column */}
        <div className="space-y-6 lg:col-span-8">
          <div className="rounded-[16px] border border-[var(--border-subtle)] bg-[var(--surface-raised)] p-6">
            {listing.imageUrl && (
              <div className="mb-5 overflow-hidden rounded-[12px] border border-[var(--border-subtle)]">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={listing.imageUrl}
                  alt={`${listing.title} in ${listing.locality}, ${listing.city}`}
                  className="h-64 w-full object-cover sm:h-80"
                />
              </div>
            )}
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-[6px] bg-[var(--surface-base)] px-2.5 py-1 text-xs font-semibold text-[var(--text-primary)]">
                {listing.intent}
              </span>
              {listing.isVerified && (
                <span className="inline-flex items-center gap-1 rounded-[6px] bg-[#E6F4EE] px-2.5 py-1 text-xs font-semibold text-[#177245]">
                  <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                  {listing.verificationLevel}
                </span>
              )}
              {listing.isPromoted && (
                <span className="rounded-[6px] border border-[var(--border-subtle)] px-2.5 py-1 text-xs text-[var(--text-muted)]">
                  Promoted
                </span>
              )}
              {listing.isAiStagedMedia && (
                <span className="inline-flex items-center gap-1 rounded-[6px] bg-[#FEF3C7] px-2.5 py-1 text-xs font-medium text-[#8A5A12]">
                  <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                  AI-Staged Photos Present (Original Retained for Ops)
                </span>
              )}
            </div>

            <h1 className="mt-4 font-display text-2xl font-bold text-[var(--text-primary)] sm:text-3xl">
              {listing.title}
            </h1>
            <p className="mt-1 text-sm text-[var(--text-muted)]">
              {listing.locality}, {listing.city} · Property ID:{" "}
              <span className="font-mono-tabular">{listing.propertyId}</span>
            </p>

            {/* Key Facts Grid */}
            <div className="mt-6 grid grid-cols-2 gap-4 rounded-[10px] border border-[var(--border-subtle)] bg-[var(--surface-base)] p-4 sm:grid-cols-4">
              <div>
                <div className="text-xs text-[var(--text-muted)]">Price</div>
                <div className="mt-1 font-mono-tabular text-lg font-bold text-[var(--text-primary)]">
                  {formatListingPrice(listing.priceAmount, listing.currencyCode, listing.priceBasis)}
                </div>
              </div>
              <div>
                <div className="text-xs text-[var(--text-muted)]">Area</div>
                <div className="mt-1 font-mono-tabular text-lg font-bold text-[var(--text-primary)]">
                  {listing.areaSqFt.toLocaleString("en-IN")} sq.ft
                </div>
                <div className="text-[11px] text-[var(--text-muted)]">
                  {formatAreaBasisLabel(listing.areaBasis)}
                </div>
              </div>
              <div>
                <div className="text-xs text-[var(--text-muted)]">Configuration</div>
                <div className="mt-1 text-base font-semibold text-[var(--text-primary)]">
                  {listing.bedrooms ? `${listing.bedrooms} BHK` : "Commercial / Plot"}
                </div>
              </div>
              <div>
                <div className="text-xs text-[var(--text-muted)]">Availability Expires</div>
                <div className="mt-1 font-mono-tabular text-sm font-semibold text-[var(--text-primary)]">
                  {listing.expiresAt.slice(0, 10)}
                </div>
              </div>
            </div>

            <div className="mt-6">
              <h2 className="font-display text-base font-semibold text-[var(--text-primary)]">
                Overview
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-[var(--text-muted)]">
                {listing.description}
              </p>
            </div>

            {listing.duplicateAgentCount > 0 && (
              <div className="mt-5 flex items-center gap-2 rounded-[10px] bg-[var(--surface-base)] p-3 text-sm text-[var(--text-primary)]">
                <Layers className="h-4 w-4 text-[var(--brand-primary)]" aria-hidden="true" />
                <span>
                  Deduplicated Property Cluster: Also listed by {listing.duplicateAgentCount} other{" "}
                  {listing.duplicateAgentCount === 1 ? "agent" : "agents"}.
                </span>
              </div>
            )}
          </div>

          {/* Verification Evidence Drawer (TRUST-01) */}
          <section className="rounded-[16px] border border-[var(--border-subtle)] bg-[var(--surface-raised)] p-6">
            <h2 className="font-display text-base font-semibold text-[var(--text-primary)]">
              Verification Evidence &amp; Charges Breakdown
            </h2>
            <dl className="mt-4 divide-y divide-[var(--border-subtle)] text-sm">
              <div className="flex justify-between py-2.5">
                <dt className="text-[var(--text-muted)]">Verification Status</dt>
                <dd className="font-medium text-[var(--text-primary)]">
                  {listing.isVerified ? listing.verificationEvidence : "Pending Ops Verification"}
                </dd>
              </div>
              <div className="flex justify-between py-2.5">
                <dt className="text-[var(--text-muted)]">{listing.chargesBreakdown.baseLabel}</dt>
                <dd className="font-mono-tabular font-semibold text-[var(--text-primary)]">
                  ₹{listing.chargesBreakdown.baseAmount.toLocaleString("en-IN")}
                </dd>
              </div>
              {listing.chargesBreakdown.maintenanceMonthly ? (
                <div className="flex justify-between py-2.5">
                  <dt className="text-[var(--text-muted)]">Estimated Society Maintenance</dt>
                  <dd className="font-mono-tabular text-[var(--text-primary)]">
                    ₹{listing.chargesBreakdown.maintenanceMonthly.toLocaleString("en-IN")}/mo
                  </dd>
                </div>
              ) : null}
              <div className="flex justify-between py-2.5">
                <dt className="text-[var(--text-muted)]">Brokerage Terms</dt>
                <dd className="text-[var(--text-primary)]">{listing.chargesBreakdown.brokerageTerms}</dd>
              </div>
            </dl>
          </section>
        </div>

        {/* Sticky Contact / Visit CTA Rail */}
        <aside className="lg:col-span-4">
          <div className="sticky top-28 rounded-[16px] border border-[var(--border-subtle)] bg-[var(--surface-raised)] p-6">
            <h2 className="font-display text-lg font-bold text-[var(--text-primary)]">
              Request Callback or Visit
            </h2>
            <p className="mt-1 text-xs text-[var(--text-muted)]">
              Phone numbers are OTP-verified and masked until consent (LEAD-01, LEAD-06).
            </p>

            <form className="mt-5 space-y-3">
              <div>
                <label htmlFor="lead-name" className="block text-xs font-medium text-[var(--text-primary)]">
                  Full Name
                </label>
                <input
                  id="lead-name"
                  type="text"
                  required
                  placeholder="Aarav Sharma"
                  className="mt-1 h-10 w-full rounded-[6px] border border-[var(--border-subtle)] bg-[var(--surface-base)] px-3 text-sm text-[var(--text-primary)]"
                />
              </div>
              <div>
                <label htmlFor="lead-phone" className="block text-xs font-medium text-[var(--text-primary)]">
                  Mobile Number (India +91)
                </label>
                <input
                  id="lead-phone"
                  type="tel"
                  required
                  placeholder="+91 98765 43210"
                  className="mt-1 h-10 w-full rounded-[6px] border border-[var(--border-subtle)] bg-[var(--surface-base)] px-3 font-mono-tabular text-sm text-[var(--text-primary)]"
                />
              </div>

              <button
                type="submit"
                className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-[10px] bg-[var(--brand-primary)] px-4 text-sm font-semibold text-white hover:opacity-95"
              >
                <PhoneCall className="h-4 w-4" aria-hidden="true" />
                Verify &amp; Request Callback
              </button>
              <button
                type="button"
                className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-[10px] border border-[var(--border-subtle)] bg-[var(--surface-base)] px-4 text-sm font-semibold text-[var(--text-primary)]"
              >
                <CalendarCheck className="h-4 w-4" aria-hidden="true" />
                Schedule Site / Video Visit
              </button>
            </form>
          </div>
        </aside>
      </div>
    </div>
  );
}
