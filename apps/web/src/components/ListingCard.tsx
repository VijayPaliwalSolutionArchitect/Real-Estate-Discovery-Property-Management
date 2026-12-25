"use client";

import Link from "next/link";
import { motion, useReducedMotion } from "framer-motion";
import { ShieldCheck, Layers, Sparkles, MapPin, ArrowUpRight } from "lucide-react";
import { Badge } from "@/components/ui/badge";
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
  const reduce = useReducedMotion();

  return (
    <motion.article
      whileHover={reduce ? undefined : { y: -3 }}
      transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
      className="card-interactive group flex flex-col justify-between overflow-hidden rounded-[12px] border border-[var(--border-subtle)] bg-[var(--surface-raised)]"
    >
      <div>
        {listing.imageUrl && (
          <Link href={`/listings/${listing.id}`} className="relative block h-44 w-full overflow-hidden bg-[var(--surface-base)]">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={listing.imageUrl}
              alt={`${listing.title} in ${listing.locality}, ${listing.city}`}
              className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
            />
            <span className="absolute bottom-2.5 left-2.5 rounded-[6px] bg-black/70 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-white backdrop-blur-xs">
              {listing.unitKind ?? listing.intent}{listing.country ? ` · ${listing.country}` : ""}
            </span>
          </Link>
        )}

        <div className="p-5 pb-0">
          <div className="mb-3 flex flex-wrap items-center gap-2">
          <Badge variant="default">
            {listing.intent === "LEASE_COMMERCIAL" ? "Commercial" : listing.intent}
          </Badge>

          {listing.isVerified ? (
            <Badge variant="verified">
              <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
              {listing.verificationLevel === "SITE_VERIFIED" ? "Site Verified" : "Verified"}
            </Badge>
          ) : (
            <Badge variant="muted">Unverified</Badge>
          )}

          {listing.isPromoted && <Badge variant="muted">Promoted</Badge>}

          {listing.isAiStagedMedia && (
            <Badge variant="warning">
              <Sparkles className="h-3 w-3" aria-hidden="true" />
              AI-Staged Photo
            </Badge>
          )}
        </div>

        <Link
          href={`/listings/${listing.id}`}
          className="inline-flex items-start justify-between gap-2 rounded-[6px]"
        >
          <h3 className="font-display text-base font-semibold leading-snug text-[var(--text-primary)] transition-colors group-hover:text-[var(--brand-primary)]">
            {listing.title}
          </h3>
          <ArrowUpRight
            className="mt-0.5 h-4 w-4 shrink-0 text-[var(--text-muted)] transition-transform duration-150 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-[var(--brand-primary)]"
            aria-hidden="true"
          />
        </Link>

        <p className="mt-1.5 flex items-center gap-1 text-sm text-[var(--text-muted)]">
          <MapPin className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <span>
            {listing.locality}, {listing.city}
          </span>
        </p>

        <p className="mt-3 line-clamp-2 text-sm text-[var(--text-muted)]">{listing.description}</p>
        </div>
      </div>

      <div className="mt-5 border-t border-[var(--border-subtle)] p-5 pt-4">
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
    </motion.article>
  );
}
