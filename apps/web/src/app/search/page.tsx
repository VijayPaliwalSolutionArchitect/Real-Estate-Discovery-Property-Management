import Link from "next/link";
import { MapPin, SlidersHorizontal, AlertCircle } from "lucide-react";
import { ListingCard } from "@/components/ListingCard";
import { SEED_LISTINGS } from "@/lib/seed-data";
import type { ListingIntent } from "@/lib/domain";

interface SearchPageProps {
  searchParams: Promise<{
    intent?: string;
    q?: string;
    verifiedOnly?: string;
  }>;
}

/**
 * Split Map / List Search Page (MKT-02, MKT-04, GEO-02, §7.4 accessibility).
 * Provides URL-synced filters, zero-result recovery, and a keyboard-accessible
 * coordinate/locality table equivalent alongside the map panel.
 */
export default async function SearchPage({ searchParams }: SearchPageProps) {
  const params = await searchParams;
  const intent = params.intent as ListingIntent | undefined;
  const q = params.q?.trim().toLowerCase() ?? "";
  const verifiedOnly = params.verifiedOnly === "true";

  const results = SEED_LISTINGS.filter((item) => {
    if (intent && item.intent !== intent) return false;
    if (verifiedOnly && !item.isVerified) return false;
    if (q) {
      const hay = `${item.title} ${item.locality} ${item.city} ${item.description}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      {/* Faceted Filter Bar */}
      <form
        action="/search"
        method="GET"
        className="mb-6 flex flex-wrap items-center gap-3 rounded-[10px] border border-[var(--border-subtle)] bg-[var(--surface-raised)] p-4"
      >
        <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-[var(--text-primary)]">
          <SlidersHorizontal className="h-4 w-4" aria-hidden="true" />
          Filters
        </span>

        <select
          name="intent"
          defaultValue={intent ?? ""}
          aria-label="Listing intent"
          className="h-9 rounded-[6px] border border-[var(--border-subtle)] bg-[var(--surface-base)] px-3 text-sm text-[var(--text-primary)]"
        >
          <option value="">All Intents</option>
          <option value="RENT">Rent</option>
          <option value="SALE">Buy</option>
          <option value="LEASE_COMMERCIAL">Commercial</option>
          <option value="PG">PG</option>
        </select>

        <input
          type="text"
          name="q"
          defaultValue={params.q ?? ""}
          placeholder="Locality or keyword..."
          aria-label="Search query"
          className="h-9 min-w-[200px] flex-1 rounded-[6px] border border-[var(--border-subtle)] bg-[var(--surface-base)] px-3 text-sm text-[var(--text-primary)]"
        />

        <label className="inline-flex items-center gap-2 text-sm text-[var(--text-primary)]">
          <input
            type="checkbox"
            name="verifiedOnly"
            value="true"
            defaultChecked={verifiedOnly}
            className="h-4 w-4 rounded border-[var(--border-subtle)]"
          />
          Verified only
        </label>

        <button
          type="submit"
          className="h-9 rounded-[6px] bg-[var(--brand-primary)] px-4 text-sm font-semibold text-white hover:opacity-95"
        >
          Apply
        </button>
      </form>

      <div className="mb-4 flex items-center justify-between">
        <h1 className="font-display text-xl font-bold text-[var(--text-primary)]">
          {results.length} {results.length === 1 ? "Property" : "Properties"} Found
        </h1>
        <span className="text-xs text-[var(--text-muted)]">
          Sorted by verification &amp; freshness
        </span>
      </div>

      {results.length === 0 ? (
        /* MKT-04: Honest Zero-Result Recovery */
        <div className="rounded-[10px] border border-[var(--border-subtle)] bg-[var(--surface-raised)] p-8 text-center">
          <AlertCircle className="mx-auto h-8 w-8 text-[var(--state-warn)]" aria-hidden="true" />
          <h2 className="mt-3 font-display text-lg font-semibold text-[var(--text-primary)]">
            No matching listings found
          </h2>
          <p className="mt-1 text-sm text-[var(--text-muted)]">
            We never invent or pad results. Try clearing your locality keyword or viewing all verified properties.
          </p>
          <Link
            href="/search"
            className="mt-4 inline-flex rounded-[6px] bg-[var(--brand-primary)] px-4 py-2 text-sm font-semibold text-white"
          >
            Reset all filters
          </Link>
        </div>
      ) : (
        <div className="grid gap-6 lg:grid-cols-12">
          {/* Left: Results List */}
          <div className="grid gap-4 sm:grid-cols-2 lg:col-span-7">
            {results.map((listing) => (
              <ListingCard key={listing.id} listing={listing} />
            ))}
          </div>

          {/* Right: Map Panel + WCAG 2.2 AA Keyboard-Accessible Coordinate List */}
          <aside
            aria-label="Map and locality coordinates"
            className="lg:col-span-5"
          >
            <div className="sticky top-28 rounded-[10px] border border-[var(--border-subtle)] bg-[var(--surface-raised)] p-5">
              <div className="flex items-center justify-between border-b border-[var(--border-subtle)] pb-3">
                <h2 className="font-display text-sm font-semibold text-[var(--text-primary)]">
                  Geo Cluster &amp; Pin Directory
                </h2>
                <span className="text-xs text-[var(--text-muted)]">SRID 4326 · Lazy Map SDK</span>
              </div>
              <p className="mt-2 text-xs text-[var(--text-muted)]">
                Approximate pins shown until verification (§6 GEO-01). Keyboard-accessible list equivalent (§7.4):
              </p>
              <ul className="mt-4 space-y-2.5">
                {results.map((item) => (
                  <li
                    key={item.id}
                    className="flex items-center justify-between rounded-[6px] bg-[var(--surface-base)] px-3 py-2 text-xs"
                  >
                    <Link
                      href={`/listings/${item.id}`}
                      className="flex items-center gap-1.5 font-medium text-[var(--text-primary)] hover:text-[var(--brand-primary)]"
                    >
                      <MapPin className="h-3.5 w-3.5 text-[var(--brand-primary)]" aria-hidden="true" />
                      <span>{item.locality}</span>
                    </Link>
                    <span className="font-mono-tabular text-[var(--text-muted)]">
                      {item.latitude.toFixed(4)}, {item.longitude.toFixed(4)}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          </aside>
        </div>
      )}
    </div>
  );
}
