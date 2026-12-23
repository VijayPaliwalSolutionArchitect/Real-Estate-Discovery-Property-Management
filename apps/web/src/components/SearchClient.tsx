"use client";

import { useState } from "react";
import Link from "next/link";
import { LayoutGrid, List, Map as MapIcon, MapPin, ShieldCheck } from "lucide-react";
import { motion } from "framer-motion";
import { formatListingPrice, type ListingSummary } from "@/lib/domain";
import { ListingCard } from "@/components/ListingCard";

/**
 * Interactive Split-Map + Grid/List View Switcher (MKT-02, GEO-02, §7.4).
 * Uses Framer Motion layoutId for smooth view-mode pill transitions and syncs
 * interactive map price pins with the active property list.
 */
export function SearchClient({ results }: { results: ListingSummary[] }) {
  const [viewMode, setViewMode] = useState<"SPLIT" | "GRID" | "LIST">("SPLIT");
  const [activeId, setActiveId] = useState<string>(results[0]?.id ?? "");

  const activeListing = results.find((r) => r.id === activeId) ?? results[0];

  // Normalize lat/lon into 0..100 SVG coordinates for interactive pin clustering
  const lats = results.map((r) => r.latitude);
  const lons = results.map((r) => r.longitude);
  const minLat = Math.min(...lats, 12);
  const maxLat = Math.max(...lats, 52);
  const minLon = Math.min(...lons, -98);
  const maxLon = Math.max(...lons, 78);

  return (
    <div>
      {/* View Mode Switcher with Framer Motion layoutId */}
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex rounded-[10px] border border-[var(--border-subtle)] bg-[var(--surface-raised)] p-1">
          {(
            [
              { id: "SPLIT", label: "Split Map", icon: MapIcon },
              { id: "GRID", label: "Grid", icon: LayoutGrid },
              { id: "LIST", label: "List", icon: List },
            ] as const
          ).map((m) => {
            const Icon = m.icon;
            const selected = viewMode === m.id;
            return (
              <button
                key={m.id}
                type="button"
                onClick={() => setViewMode(m.id)}
                className={`relative inline-flex cursor-pointer items-center gap-1.5 rounded-[8px] px-3 py-1.5 text-xs font-semibold transition-colors ${
                  selected ? "text-white" : "text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                }`}
              >
                {selected && (
                  <motion.span
                    layoutId="searchViewModePill"
                    transition={{ type: "spring", stiffness: 380, damping: 30 }}
                    className="absolute inset-0 rounded-[8px] bg-[var(--brand-primary)]"
                  />
                )}
                <Icon className="relative z-10 size-3.5" aria-hidden="true" />
                <span className="relative z-10">{m.label}</span>
              </button>
            );
          })}
        </div>

        <span className="text-xs text-[var(--text-muted)]">
          Showing {results.length} audited properties · Approximate pins until verified (GEO-01)
        </span>
      </div>

      <div className={viewMode === "SPLIT" ? "grid gap-6 lg:grid-cols-12" : ""}>
        {/* Listings Column */}
        <div
          className={
            viewMode === "SPLIT"
              ? "grid gap-4 sm:grid-cols-2 lg:col-span-7"
              : viewMode === "GRID"
              ? "grid gap-5 sm:grid-cols-2 lg:grid-cols-3"
              : "space-y-4"
          }
        >
          {results.map((listing) => (
            <div
              key={listing.id}
              onMouseEnter={() => setActiveId(listing.id)}
              className={activeId === listing.id && viewMode === "SPLIT" ? "ring-2 ring-[var(--brand-primary)] rounded-[16px]" : ""}
            >
              <ListingCard listing={listing} />
            </div>
          ))}
        </div>

        {/* Interactive Split Map Panel */}
        {viewMode === "SPLIT" && (
          <aside aria-label="Interactive property map and pin directory" className="lg:col-span-5">
            <div className="sticky top-28 space-y-4 rounded-[14px] border border-[var(--border-subtle)] bg-[var(--surface-raised)] p-4">
              <div className="flex items-center justify-between border-b border-[var(--border-subtle)] pb-2.5">
                <h2 className="font-display text-sm font-bold text-[var(--text-primary)]">
                  Interactive Geospatial Map (SRID 4326)
                </h2>
                <span className="font-mono-tabular text-[11px] text-[var(--accent-teal)]">
                  {results.length} Pins
                </span>
              </div>

              {/* Interactive SVG Coordinate Canvas */}
              <div className="relative h-64 w-full overflow-hidden rounded-[10px] border border-[var(--border-subtle)] bg-[var(--surface-base)]">
                <div
                  aria-hidden="true"
                  className="absolute inset-0 opacity-30"
                  style={{
                    backgroundImage:
                      "radial-gradient(var(--border-subtle) 1px, transparent 1px)",
                    backgroundSize: "20px 20px",
                  }}
                />
                {results.map((item) => {
                  const x = 10 + ((item.longitude - minLon) / Math.max(1, maxLon - minLon)) * 80;
                  const y = 85 - ((item.latitude - minLat) / Math.max(1, maxLat - minLat)) * 70;
                  const isActive = item.id === activeId;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => setActiveId(item.id)}
                      style={{ left: `${x}%`, top: `${y}%` }}
                      className={`absolute -translate-x-1/2 -translate-y-1/2 cursor-pointer rounded-[999px] px-2 py-0.5 font-mono-tabular text-[11px] font-bold shadow-sm transition-transform ${
                        isActive
                          ? "z-20 scale-110 bg-[var(--brand-primary)] text-white"
                          : "z-10 border border-[var(--border-subtle)] bg-[var(--surface-raised)] text-[var(--text-primary)] hover:scale-105"
                      }`}
                    >
                      {formatListingPrice(item.priceAmount, item.currencyCode, item.priceBasis)}
                    </button>
                  );
                })}
              </div>

              {/* Active Pin Preview */}
              {activeListing && (
                <div className="rounded-[10px] border border-[var(--border-subtle)] bg-[var(--surface-base)] p-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold text-[var(--text-primary)] line-clamp-1">
                      {activeListing.title}
                    </span>
                    {activeListing.isVerified && (
                      <ShieldCheck className="size-4 shrink-0 text-[var(--accent-teal)]" />
                    )}
                  </div>
                  <div className="mt-1 flex items-center justify-between text-xs text-[var(--text-muted)]">
                    <span>{activeListing.locality}, {activeListing.city}</span>
                    <Link href={`/listings/${activeListing.id}`} className="font-semibold text-[var(--brand-primary)] hover:underline">
                      Open PDP →
                    </Link>
                  </div>
                </div>
              )}

              {/* Keyboard-Accessible Coordinate Directory (WCAG 2.2 AA) */}
              <ul className="max-h-48 space-y-1.5 overflow-y-auto pr-1">
                {results.map((item) => (
                  <li key={item.id}>
                    <button
                      type="button"
                      onClick={() => setActiveId(item.id)}
                      className="flex w-full cursor-pointer items-center justify-between rounded-[6px] bg-[var(--surface-base)] px-2.5 py-1.5 text-left text-xs hover:bg-[var(--surface-raised)]"
                    >
                      <span className="flex items-center gap-1.5 font-medium text-[var(--text-primary)]">
                        <MapPin className="size-3 text-[var(--brand-primary)]" aria-hidden="true" />
                        {item.locality}, {item.city}
                      </span>
                      <span className="font-mono-tabular text-[var(--text-muted)]">
                        {item.latitude.toFixed(2)}, {item.longitude.toFixed(2)}
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          </aside>
        )}
      </div>
    </div>
  );
}
