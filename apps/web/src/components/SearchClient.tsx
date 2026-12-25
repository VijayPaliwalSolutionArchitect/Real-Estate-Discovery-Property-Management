"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import dynamic from "next/dynamic";
import { CircleDot, LayoutGrid, List, Map as MapIcon, MapPin, Pentagon, ShieldCheck, X } from "lucide-react";
import { motion } from "framer-motion";
import { type ListingSummary } from "@/lib/domain";
import { ListingCard } from "@/components/ListingCard";
import { haversineDistanceKm, isPointInPolygon, type GeoDrawMode, type GeoPoint } from "@/lib/geo-filter";

const InteractiveGeospatialMap = dynamic(
  () => import("@/components/InteractiveGeospatialMap"),
  {
    ssr: false,
    loading: () => (
      <div className="flex h-72 w-full items-center justify-center rounded-[10px] border border-[var(--border-subtle)] bg-[var(--surface-base)] text-xs text-[var(--text-muted)]">
        Loading interactive SRID 4326 map...
      </div>
    ),
  }
);

/**
 * Interactive Split-Map + Grid/List View Switcher (MKT-02, GEO-02, GEO-03, §7.4).
 * Uses Framer Motion layoutId for smooth view-mode pill transitions, syncs
 * interactive map price pins with the active property list, and supports
 * interactive Radius and Polygon geospatial boundary filtering.
 */
export function SearchClient({ results }: { results: ListingSummary[] }) {
  const [viewMode, setViewMode] = useState<"SPLIT" | "GRID" | "LIST">("SPLIT");
  const [activeId, setActiveId] = useState<string>(results[0]?.id ?? "");
  const [drawMode, setDrawMode] = useState<GeoDrawMode>("NONE");
  const [radiusKm, setRadiusKm] = useState<number>(25);
  const [radiusCenter, setRadiusCenter] = useState<GeoPoint | null>(null);
  const [polygonPoints, setPolygonPoints] = useState<GeoPoint[]>([]);

  const filteredResults = useMemo(() => {
    if (drawMode === "RADIUS" && radiusCenter) {
      return results.filter(
        (item) =>
          haversineDistanceKm(radiusCenter, { lat: item.latitude, lng: item.longitude }) <= radiusKm
      );
    }
    if (drawMode === "POLYGON" && polygonPoints.length >= 3) {
      return results.filter((item) =>
        isPointInPolygon({ lat: item.latitude, lng: item.longitude }, polygonPoints)
      );
    }
    return results;
  }, [results, drawMode, radiusCenter, radiusKm, polygonPoints]);

  const activeListing =
    filteredResults.find((r) => r.id === activeId) ?? filteredResults[0] ?? results[0];

  function activateRadiusMode() {
    setDrawMode("RADIUS");
    setPolygonPoints([]);
    if (!radiusCenter && activeListing) {
      setRadiusCenter({ lat: activeListing.latitude, lng: activeListing.longitude });
    }
  }

  function activatePolygonMode() {
    setDrawMode("POLYGON");
    setRadiusCenter(null);
    setPolygonPoints([]);
  }

  function clearBoundary() {
    setDrawMode("NONE");
    setRadiusCenter(null);
    setPolygonPoints([]);
  }

  function handleMapClick(pt: GeoPoint) {
    if (drawMode === "RADIUS") {
      setRadiusCenter(pt);
    } else if (drawMode === "POLYGON") {
      setPolygonPoints((prev) => [...prev, pt]);
    }
  }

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
                    layoutId="search-view-pill"
                    transition={{ type: "spring", stiffness: 400, damping: 32 }}
                    className="absolute inset-0 rounded-[8px] bg-[var(--brand-primary)]"
                  />
                )}
                <Icon className="relative z-10 size-3.5" aria-hidden="true" />
                <span className="relative z-10">{m.label}</span>
              </button>
            );
          })}
        </div>

        <span className="font-mono-tabular text-xs text-[var(--text-muted)]">
          Showing {filteredResults.length} of {results.length} audited listings
          {drawMode !== "NONE" ? " inside boundary" : ""}
        </span>
      </div>

      {/* Main Split / Grid / List Grid */}
      <div className={viewMode === "SPLIT" ? "grid gap-6 lg:grid-cols-12" : ""}>
        <div
          className={
            viewMode === "SPLIT"
              ? "grid gap-6 sm:grid-cols-2 lg:col-span-7"
              : viewMode === "GRID"
              ? "grid gap-6 sm:grid-cols-2 lg:grid-cols-3"
              : "space-y-4"
          }
        >
          {filteredResults.map((listing) => (
            <div
              key={listing.id}
              onMouseEnter={() => setActiveId(listing.id)}
              className={
                activeId === listing.id && viewMode === "SPLIT"
                  ? "rounded-[16px] ring-2 ring-[var(--brand-primary)]"
                  : ""
              }
            >
              <ListingCard listing={listing} />
            </div>
          ))}
        </div>

        {/* Interactive Split Map Panel */}
        {viewMode === "SPLIT" && (
          <aside aria-label="Interactive property map and pin directory" className="lg:col-span-5">
            <div className="sticky top-28 space-y-3 rounded-[14px] border border-[var(--border-subtle)] bg-[var(--surface-raised)] p-4">
              <div className="flex items-center justify-between border-b border-[var(--border-subtle)] pb-2.5">
                <h2 className="font-display text-sm font-bold text-[var(--text-primary)]">
                  Interactive Geospatial Map (SRID 4326)
                </h2>
                <span className="font-mono-tabular text-[11px] text-[var(--accent-teal)]">
                  {filteredResults.length} Pins
                </span>
              </div>

              {/* Radius & Polygon Boundary Controls (GEO-03) */}
              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  onClick={activateRadiusMode}
                  aria-pressed={drawMode === "RADIUS"}
                  className={`inline-flex cursor-pointer items-center gap-1 rounded-[8px] border px-2.5 py-1 text-[11px] font-semibold transition ${
                    drawMode === "RADIUS"
                      ? "border-[var(--brand-primary)] bg-[var(--brand-primary)]/15 text-[var(--brand-primary)]"
                      : "border-[var(--border-subtle)] bg-[var(--surface-base)] text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                  }`}
                >
                  <CircleDot className="size-3.5" aria-hidden="true" />
                  Radius
                </button>
                <button
                  type="button"
                  onClick={activatePolygonMode}
                  aria-pressed={drawMode === "POLYGON"}
                  className={`inline-flex cursor-pointer items-center gap-1 rounded-[8px] border px-2.5 py-1 text-[11px] font-semibold transition ${
                    drawMode === "POLYGON"
                      ? "border-amber-400 bg-amber-500/15 text-amber-300"
                      : "border-[var(--border-subtle)] bg-[var(--surface-base)] text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                  }`}
                >
                  <Pentagon className="size-3.5" aria-hidden="true" />
                  Polygon
                </button>

                {drawMode === "RADIUS" && (
                  <select
                    aria-label="Radius in kilometers"
                    value={radiusKm}
                    onChange={(e) => setRadiusKm(Number(e.target.value))}
                    className="rounded-[8px] border border-[var(--border-subtle)] bg-[var(--surface-base)] px-2 py-1 font-mono-tabular text-[11px] font-semibold text-[var(--text-primary)]"
                  >
                    <option value={5}>5 km</option>
                    <option value={10}>10 km</option>
                    <option value={25}>25 km</option>
                    <option value={50}>50 km</option>
                    <option value={250}>250 km</option>
                  </select>
                )}

                {drawMode !== "NONE" && (
                  <button
                    type="button"
                    onClick={clearBoundary}
                    className="ml-auto inline-flex cursor-pointer items-center gap-1 rounded-[8px] border border-rose-500/40 bg-rose-500/10 px-2 py-1 text-[11px] font-semibold text-rose-400 hover:bg-rose-500/20"
                  >
                    <X className="size-3" aria-hidden="true" />
                    Clear
                  </button>
                )}
              </div>

              {drawMode === "RADIUS" && (
                <p className="text-[11px] text-[var(--text-muted)]">
                  Click anywhere on the map to center the {radiusKm} km search radius.
                </p>
              )}
              {drawMode === "POLYGON" && (
                <p className="text-[11px] text-[var(--text-muted)]">
                  Click 3+ points on the map to draw a polygon ({polygonPoints.length} points placed).
                </p>
              )}

              {/* Real Interactive Leaflet Map (SRID 4326) */}
              <InteractiveGeospatialMap
                listings={filteredResults}
                activeId={activeId}
                onSelect={setActiveId}
                drawMode={drawMode}
                radiusCenter={radiusCenter}
                radiusKm={radiusKm}
                polygonPoints={polygonPoints}
                onMapClick={handleMapClick}
              />

              {/* Active Pin Preview */}
              {activeListing && (
                <div className="rounded-[10px] border border-[var(--border-subtle)] bg-[var(--surface-base)] p-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="line-clamp-1 text-xs font-bold text-[var(--text-primary)]">
                      {activeListing.title}
                    </span>
                    {activeListing.isVerified && (
                      <ShieldCheck className="size-4 shrink-0 text-[var(--accent-teal)]" />
                    )}
                  </div>
                  <div className="mt-1 flex items-center justify-between text-xs text-[var(--text-muted)]">
                    <span>
                      {activeListing.locality}, {activeListing.city}
                    </span>
                    <Link
                      href={`/listings/${activeListing.id}`}
                      className="font-semibold text-[var(--brand-primary)] hover:underline"
                    >
                      Open PDP →
                    </Link>
                  </div>
                </div>
              )}

              {/* Keyboard-Accessible Coordinate Directory (WCAG 2.2 AA) */}
              <ul className="max-h-48 space-y-1.5 overflow-y-auto pr-1">
                {filteredResults.map((item) => (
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
