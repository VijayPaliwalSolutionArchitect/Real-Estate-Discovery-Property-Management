import Link from "next/link";
import { ShieldCheck, Layers, Sparkles, MapPin } from "lucide-react";
import { formatAreaBasisLabel, formatListingPrice, type ListingSummary } from "@/lib/domain";

interface ListingCardProps {
  listing: ListingSummary;
}

/**
 * Property listing card obeying §3.2 Integrity Guardrails & §7.1 Contrast Rules:
 * - Solid surface background (no text directly over photos/gradients)
 * - Explicit area basis (Carpet / Built-up / Plot)
 * - Tabular numerals for money & area
 * - "Promoted" label when boosted (BIZ-04)
 * - "Also listed by N agents" deduplication badge (LST-06)
 */
export function ListingCard({ listing }: ListingCardProps) {
  const formattedPrice = formatListingPrice(listing.priceAmount, listing.currencyCode, listing.priceBasis);

  return (
    <article className="group flex flex-col justify-between rounded-[10px] border border-[var(--border-subtle)] bg-[var(--surface-raised)] p-5 transition-shadow hover:shadow-md">
      <div>
        {/* Top metadata row: badges always use icon + text */}
        <div className="mb-3 flex flex-wrap items-center gap-2">
          <span className="rounded-[6px] bg-[var(--surface-base)] px-2 py-0.5 text-xs font-semibold text-[var(--text-primary)]">
            {listing.intent === "LEASE_COMMERCIAL" ? "Commercial" : listing.intent}
          </span>

          {listing.isVerified ? (
            <span className="inline-flex items-center gap-1 rounded-[6px] bg-[#E6F4EE] px-2 py-0.5 text-xs font-semibold text-[#177245]">
              <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
              {listing.verificationLevel === "SITE_VERIFIED" ? "Site Verified" : "Verified"}
            </span>
          ) : (
            <span className="rounded-[6px] bg-[var(--surface-base)] px-2 py-0.5 text-xs font-medium text-[var(--text-muted)]">
              Unverified
            </span>
          )}

          {listing.isPromoted && (
            <span className="rounded-[6px] border border-[var(--border-subtle)] px-2 py-0.5 text-xs font-medium text-[var(--text-muted)]">
              Promoted
            </span>
          )}

          {listing.isAiStagedMedia && (
            <span className="inline-flex items-center gap-1 rounded-[6px] bg-[#FEF3C7] px-2 py-0.5 text-xs font-medium text-[#8A5A12]">
              <Sparkles className="h-3 w-3" aria-hidden="true" />
              AI-Staged Photo
            </span>
          )}
        </div>

        <Link href={`/listings/${listing.id}`} className="block">
          <h3 className="font-display text-base font-semibold leading-snug text-[var(--text-primary)] group-hover:text-[var(--brand-primary)]">
            {listing.title}
          </h3>
        </Link>

        <p className="mt-1.5 flex items-center gap-1 text-sm text-[var(--text-muted)]">
          <MapPin className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <span>
            {listing.locality}, {listing.city}
          </span>
        </p>

        <p className="mt-3 line-clamp-2 text-sm text-[var(--text-muted)]">{listing.description}</p>
      </div>

      <div className="mt-5 border-t border-[var(--border-subtle)] pt-4">
        <div className="flex items-baseline justify-between gap-2">
          <span className="font-mono-tabular text-xl font-bold text-[var(--text-primary)]">
            {formattedPrice}
          </span>
          <span className="font-mono-tabular text-sm font-medium text-[var(--text-primary)]">
            {listing.areaSqFt.toLocaleString("en-IN")} sq.ft
          </span>
        </div>

        <div className="mt-1 flex items-center justify-between text-xs text-[var(--text-muted)]">
          <span>{formatAreaBasisLabel(listing.areaBasis)}</span>
          {listing.bedrooms ? <span>{listing.bedrooms} BHK</span> : null}
        </div>

        {listing.duplicateAgentCount > 0 && (
          <div className="mt-3 inline-flex items-center gap-1.5 rounded-[6px] bg-[var(--surface-base)] px-2.5 py-1 text-xs font-medium text-[var(--text-primary)]">
            <Layers className="h-3.5 w-3.5 text-[var(--brand-primary)]" aria-hidden="true" />
            Also listed by {listing.duplicateAgentCount} other{" "}
            {listing.duplicateAgentCount === 1 ? "agent" : "agents"}
          </div>
        )}
      </div>
    </article>
  );
}
