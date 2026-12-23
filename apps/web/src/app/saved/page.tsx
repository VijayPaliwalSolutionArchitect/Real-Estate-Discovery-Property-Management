"use client";

import Link from "next/link";
import { Heart, ArrowRight } from "lucide-react";
import { useSaved } from "@/lib/saved-store";
import { SEED_LISTINGS } from "@/lib/seed-data";
import { ListingCard } from "@/components/ListingCard";

/**
 * User Portal: Saved Properties Wishlist (/saved).
 */
export default function SavedWishlistPage() {
  const { savedIds } = useSaved();
  const savedListings = SEED_LISTINGS.filter((l) => savedIds.includes(l.id));

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="flex items-center gap-2 font-display text-2xl font-bold text-[var(--text-primary)]">
            <Heart className="size-6 fill-rose-500 text-rose-500" aria-hidden="true" />
            Saved Properties Wishlist
          </h1>
          <p className="text-sm text-[var(--text-muted)]">
            Shortlist your favorite verified homes and compare up to 4 side-by-side.
          </p>
        </div>

        <Link
          href="/compare"
          className="inline-flex items-center gap-1.5 rounded-[10px] bg-[var(--brand-primary)] px-4 py-2 text-sm font-semibold text-white"
        >
          Compare Matrix <ArrowRight className="size-4" />
        </Link>
      </div>

      {savedListings.length === 0 ? (
        <div className="mt-8 rounded-[14px] border border-[var(--border-subtle)] bg-[var(--surface-raised)] p-10 text-center">
          <p className="text-sm text-[var(--text-muted)]">
            You haven&apos;t saved any properties yet. Click the heart icon on any listing to save it here.
          </p>
          <Link href="/search" className="mt-4 inline-flex rounded-[8px] bg-[var(--brand-primary)] px-4 py-2 text-sm font-semibold text-white">
            Browse Properties
          </Link>
        </div>
      ) : (
        <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {savedListings.map((listing) => (
            <ListingCard key={listing.id} listing={listing} />
          ))}
        </div>
      )}
    </div>
  );
}
