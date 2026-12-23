"use client";

import Link from "next/link";
import { ShieldCheck, Layers, Sparkles, MapPin, Building2, ArrowUpRight, Heart } from "lucide-react";
import { formatAreaBasisLabel, formatListingPrice, type ListingSummary } from "@/lib/domain";
import { Badge } from "@/components/ui/badge";
import { SpotlightCard } from "@/components/motion/MotionPrimitives";
import { useSaved } from "@/lib/saved-store";

interface ListingCardProps {
  listing: ListingSummary;
  featured?: boolean;
}

/**
 * Revamped Property Card with architectural header artwork, Spotlight hover,
 * solid WCAG-AA surface behind all text, tabular numerals, and trust badges.
 */
export function ListingCard({ listing, featured = false }: ListingCardProps) {
  const { isSaved, toggleSaved } = useSaved();
  const saved = isSaved(listing.id);
  const formattedPrice = formatListingPrice(listing.priceAmount, listing.currencyCode, listing.priceBasis);
  const gradient = listing.accentHue ?? "from-blue-600 to-teal-500";

  return (
    <SpotlightCard className={featured ? "sm:col-span-2" : undefined}>
      <article className="flex h-full flex-col justify-between">
        {/* Property Photo Header with 3D Tilt & Solid Scrim Pills (UX-02 compliant) */}
        <div
          onPointerMove={(e) => {
            if (e.pointerType !== "mouse") return;
            const r = e.currentTarget.getBoundingClientRect();
            const x = (e.clientX - r.left) / r.width - 0.5;
            const y = (e.clientY - r.top) / r.height - 0.5;
            e.currentTarget.style.transform = `perspective(700px) rotateY(${(x * 8).toFixed(2)}deg) rotateX(${(-y * 8).toFixed(2)}deg)`;
          }}
          onPointerLeave={(e) => {
            e.currentTarget.style.transform = "";
          }}
          className={`relative h-44 w-full overflow-hidden bg-gradient-to-br ${gradient} transition-transform duration-300 ease-out`}
        >
          {listing.imageUrl && (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={listing.imageUrl}
              alt={`${listing.title} in ${listing.locality}, ${listing.city}`}
              loading="lazy"
              className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
            />
          )}
          <div className="absolute inset-x-0 top-0 flex items-start justify-between gap-2 p-3.5">
            <span className="rounded-[6px] bg-white/95 px-2.5 py-1 text-xs font-bold text-[#0B1220] shadow-sm">
              {listing.intent === "LEASE_COMMERCIAL" ? "Commercial" : listing.intent}
            </span>
            <div className="flex items-center gap-1.5">
              {listing.isVerified ? (
                <span className="inline-flex items-center gap-1 rounded-[6px] bg-white/95 px-2.5 py-1 text-xs font-bold text-[#177245] shadow-sm">
                  <ShieldCheck className="size-3.5" aria-hidden="true" />
                  {listing.verificationLevel === "SITE_VERIFIED" ? "Site Verified" : "Verified"}
                </span>
              ) : (
                <span className="rounded-[6px] bg-white/95 px-2.5 py-1 text-xs font-semibold text-[#5A6675] shadow-sm">
                  Queued
                </span>
              )}
              <button
                type="button"
                onClick={() => toggleSaved(listing.id)}
                aria-label={saved ? `Remove ${listing.title} from wishlist` : `Save ${listing.title} to wishlist`}
                aria-pressed={saved}
                className="inline-flex size-7 cursor-pointer items-center justify-center rounded-[6px] bg-white/95 text-[#0B1220] shadow-sm transition-transform hover:scale-105"
              >
                <Heart className={`size-3.5 ${saved ? "fill-rose-500 text-rose-500" : ""}`} aria-hidden="true" />
              </button>
            </div>
          </div>

          <div className="absolute inset-x-0 bottom-0 flex items-center justify-between p-3.5">
            <span className="inline-flex items-center gap-1.5 rounded-[6px] bg-[#0B1220]/85 px-2.5 py-1 text-xs font-medium text-white backdrop-blur-xs">
              <Building2 className="size-3.5" aria-hidden="true" />
              {listing.unitKind ?? "RESIDENCE"} · {listing.country ?? "India"}
            </span>
            {listing.isAiStagedMedia && (
              <span className="inline-flex items-center gap-1 rounded-[6px] bg-[#FEF3C7] px-2 py-0.5 text-[11px] font-semibold text-[#8A5A12] shadow-sm">
                <Sparkles className="size-3" aria-hidden="true" />
                AI-Staged
              </span>
            )}
          </div>
        </div>

        {/* Solid Surface Body */}
        <div className="flex flex-1 flex-col justify-between p-5">
          <div>
            <div className="flex flex-wrap items-center gap-1.5">
              {listing.isPromoted && <Badge variant="muted">Promoted</Badge>}
              {listing.highlights?.slice(0, 2).map((tag) => (
                <Badge key={tag} variant="default">{tag}</Badge>
              ))}
            </div>

            <Link href={`/listings/${listing.id}`} className="group mt-3 block">
              <h3 className="font-display text-base font-bold leading-snug text-[var(--text-primary)] group-hover:text-[var(--brand-primary)]">
                {listing.title}
                <ArrowUpRight className="ml-1 inline size-3.5 opacity-0 transition-opacity group-hover:opacity-100" aria-hidden="true" />
              </h3>
            </Link>

            <p className="mt-1.5 flex items-center gap-1 text-xs font-medium text-[var(--text-muted)]">
              <MapPin className="size-3.5 shrink-0 text-[var(--brand-primary)]" aria-hidden="true" />
              <span>{listing.locality}, {listing.city}</span>
            </p>

            <p className="mt-2.5 line-clamp-2 text-sm text-[var(--text-muted)]">{listing.description}</p>
          </div>

          <div className="mt-4 border-t border-[var(--border-subtle)] pt-3.5">
            <div className="flex items-baseline justify-between gap-2">
              <span className="font-mono-tabular text-xl font-bold text-[var(--text-primary)]">
                {formattedPrice}
              </span>
              <span className="font-mono-tabular text-sm font-semibold text-[var(--text-primary)]">
                {listing.areaSqFt.toLocaleString("en-IN")} sq.ft
              </span>
            </div>

            <div className="mt-1 flex items-center justify-between text-xs text-[var(--text-muted)]">
              <span>{formatAreaBasisLabel(listing.areaBasis)}</span>
              {listing.bedrooms ? <span>{listing.bedrooms} BHK</span> : null}
            </div>

            {listing.duplicateAgentCount > 0 && (
              <div className="mt-3 inline-flex items-center gap-1.5 rounded-[6px] bg-[var(--surface-base)] px-2.5 py-1 text-xs font-medium text-[var(--text-primary)]">
                <Layers className="size-3.5 text-[var(--brand-primary)]" aria-hidden="true" />
                Also listed by {listing.duplicateAgentCount}{" "}
                {listing.duplicateAgentCount === 1 ? "agent" : "agents"}
              </div>
            )}
          </div>
        </div>
      </article>
    </SpotlightCard>
  );
}
