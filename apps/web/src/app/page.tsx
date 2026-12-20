import Link from "next/link";
import { Search, ShieldCheck, Layers, Clock } from "lucide-react";
import { ListingCard } from "@/components/ListingCard";
import { SEED_LISTINGS } from "@/lib/seed-data";

export default function HomePage() {
  const verifiedListings = SEED_LISTINGS.filter((l) => l.isVerified);

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      {/* Intent-first Hero (§7.2) — solid surface card, no text directly over gradients */}
      <section className="rounded-[16px] border border-[var(--border-subtle)] bg-[var(--surface-raised)] p-6 sm:p-10">
        <div className="max-w-3xl">
          <span className="inline-flex items-center gap-1.5 rounded-[999px] bg-[var(--surface-base)] px-3 py-1 text-xs font-semibold text-[var(--accent-teal)]">
            <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
            Trust-First Marketplace · India (Phase 1)
          </span>
          <h1 className="mt-4 font-display text-3xl font-bold tracking-tight text-[var(--text-primary)] sm:text-4xl">
            Find verified homes &amp; commercial spaces with zero fake duplicates.
          </h1>
          <p className="mt-3 text-base text-[var(--text-muted)]">
            Every listing separates the physical property from commercial offers, shows its
            RERA carpet-area basis upfront, and auto-expires if availability isn&apos;t re-confirmed.
          </p>
        </div>

        {/* Intent-first Search Form */}
        <form
          action="/search"
          method="GET"
          className="mt-8 grid gap-3 rounded-[10px] border border-[var(--border-subtle)] bg-[var(--surface-base)] p-3 sm:grid-cols-12"
        >
          <div className="sm:col-span-3">
            <label htmlFor="intent" className="sr-only">
              Intent
            </label>
            <select
              id="intent"
              name="intent"
              defaultValue="RENT"
              className="h-11 w-full rounded-[6px] border border-[var(--border-subtle)] bg-[var(--surface-raised)] px-3 text-sm font-medium text-[var(--text-primary)]"
            >
              <option value="RENT">Rent</option>
              <option value="SALE">Buy</option>
              <option value="LEASE_COMMERCIAL">Commercial Lease</option>
              <option value="PG">PG / Co-living</option>
            </select>
          </div>

          <div className="sm:col-span-6">
            <label htmlFor="q" className="sr-only">
              Locality or keyword
            </label>
            <input
              id="q"
              name="q"
              type="text"
              placeholder="Search Indiranagar, Koramangala, 2 BHK, Metro..."
              className="h-11 w-full rounded-[6px] border border-[var(--border-subtle)] bg-[var(--surface-raised)] px-3.5 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)]"
            />
          </div>

          <div className="sm:col-span-3">
            <button
              type="submit"
              className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-[6px] bg-[var(--brand-primary)] px-4 text-sm font-semibold text-white hover:opacity-95"
            >
              <Search className="h-4 w-4" aria-hidden="true" />
              Search Listings
            </button>
          </div>
        </form>

        {/* Three-pillar trust explainer */}
        <div className="mt-8 grid gap-4 border-t border-[var(--border-subtle)] pt-6 sm:grid-cols-3">
          <div className="flex items-start gap-3">
            <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-[var(--accent-teal)]" aria-hidden="true" />
            <div>
              <h2 className="text-sm font-semibold text-[var(--text-primary)]">Expiring Verification</h2>
              <p className="mt-0.5 text-xs text-[var(--text-muted)]">
                Badges are backed by ownership or site evidence and auto-hide on expiry.
              </p>
            </div>
          </div>
          <div className="flex items-start gap-3">
            <Layers className="mt-0.5 h-5 w-5 shrink-0 text-[var(--brand-primary)]" aria-hidden="true" />
            <div>
              <h2 className="text-sm font-semibold text-[var(--text-primary)]">Deduplicated Properties</h2>
              <p className="mt-0.5 text-xs text-[var(--text-muted)]">
                Same flat listed by 3 agents? We cluster them into one canonical property.
              </p>
            </div>
          </div>
          <div className="flex items-start gap-3">
            <Clock className="mt-0.5 h-5 w-5 shrink-0 text-[var(--state-warn)]" aria-hidden="true" />
            <div>
              <h2 className="text-sm font-semibold text-[var(--text-primary)]">Freshness Cadence</h2>
              <p className="mt-0.5 text-xs text-[var(--text-muted)]">
                Rentals expire in 14 days and sales in 30 days unless re-confirmed.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Active Verified Listings */}
      <section className="mt-10">
        <div className="mb-5 flex items-center justify-between">
          <div>
            <h2 className="font-display text-xl font-bold text-[var(--text-primary)]">
              Verified Active Listings
            </h2>
            <p className="text-sm text-[var(--text-muted)]">
              Prices shown with area basis and brokerage terms.
            </p>
          </div>
          <Link
            href="/search"
            className="text-sm font-semibold text-[var(--brand-primary)] hover:underline"
          >
            View all listings →
          </Link>
        </div>

        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {verifiedListings.map((listing) => (
            <ListingCard key={listing.id} listing={listing} />
          ))}
        </div>
      </section>
    </div>
  );
}
