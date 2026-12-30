"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { MapPin, ShieldCheck, ArrowUpRight } from "lucide-react";
import { formatListingPrice, type ListingSummary } from "@/lib/domain";

interface HeroDeviceShowcaseProps {
  listings: ListingSummary[];
}

/**
 * Animated Top 5 Properties photo showcase placed in the right Hero section
 * directly below "Verification Architecture · Live Rules".
 * - Cycles smoothly every 3.5s with pause-on-hover and clickable indicator dots.
 * - Theme-aware backdrop: deep Azure glow in default theme, warm Amber glow in Amber theme.
 */
export function HeroDeviceShowcase({ listings }: HeroDeviceShowcaseProps) {
  const featured = listings.filter((l) => Boolean(l.imageUrl)).slice(0, 5);
  const [active, setActive] = useState(0);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    if (featured.length <= 1 || paused) return;
    const id = window.setInterval(() => {
      setActive((prev) => (prev + 1) % featured.length);
    }, 3500);
    return () => window.clearInterval(id);
  }, [featured.length, paused]);

  if (featured.length === 0) return null;

  return (
    <div
      aria-label="Featured properties animated showcase"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      className="hero-property-stage relative mt-4 h-[238px] w-full overflow-hidden rounded-[12px] border border-[var(--border-subtle)]"
    >
      {/* Theme-aware pulsing ambient glows */}
      <div aria-hidden="true" className="hero-stage-glow hero-stage-glow-1" />
      <div aria-hidden="true" className="hero-stage-glow hero-stage-glow-2" />

      <div className="relative h-full w-full p-3 pb-7">
        {featured.map((item, idx) => {
          const isActive = idx === active;
          const priceLabel = formatListingPrice(item.priceAmount, item.currencyCode, item.priceBasis);
          return (
            <Link
              key={item.id}
              href={`/listings/${item.id}`}
              aria-hidden={!isActive}
              tabIndex={isActive ? 0 : -1}
              data-slide={idx}
              className={`hero-prop-slide group absolute inset-3 bottom-7 flex overflow-hidden rounded-[10px] border border-white/15 shadow-2xl ${
                isActive ? "is-active" : ""
              }`}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={item.imageUrl}
                alt={`${item.title} in ${item.locality}, ${item.city}`}
                className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-105"
              />
              <div
                aria-hidden="true"
                className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/30 to-transparent"
              />

              {/* Top badges */}
              <div className="absolute left-2.5 right-2.5 top-2.5 flex items-center justify-between gap-2">
                <span className="rounded-[6px] bg-black/65 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-white backdrop-blur-xs">
                  {item.intent === "LEASE_COMMERCIAL" ? "Commercial" : item.intent}
                </span>
                {item.isVerified && (
                  <span className="inline-flex items-center gap-1 rounded-[6px] bg-emerald-500/85 px-2 py-0.5 text-[10px] font-semibold text-white backdrop-blur-xs">
                    <ShieldCheck className="size-3" aria-hidden="true" />
                    Verified
                  </span>
                )}
              </div>

              {/* Bottom property summary */}
              <div className="absolute inset-x-0 bottom-0 p-3 text-white">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="truncate font-display text-sm font-bold leading-snug">
                      {item.title}
                    </p>
                    <p className="mt-0.5 flex items-center gap-1 truncate text-[11px] text-white/80">
                      <MapPin className="size-3 shrink-0" aria-hidden="true" />
                      {item.locality}, {item.city}
                    </p>
                  </div>
                  <div className="shrink-0 text-right">
                    <span className="font-mono-tabular text-sm font-bold text-white">
                      {priceLabel}
                    </span>
                    <ArrowUpRight
                      className="ml-auto mt-0.5 size-3.5 text-white/75 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5"
                      aria-hidden="true"
                    />
                  </div>
                </div>
              </div>
            </Link>
          );
        })}
      </div>

      {/* Indicator Dots */}
      <div className="absolute bottom-2 left-1/2 z-20 flex -translate-x-1/2 items-center gap-1.5">
        {featured.map((item, idx) => (
          <button
            key={item.id}
            type="button"
            aria-label={`Show featured property ${idx + 1}: ${item.locality}`}
            onClick={() => setActive(idx)}
            className={`h-1.5 cursor-pointer rounded-full transition-all duration-300 ${
              active === idx
                ? "w-5 bg-[var(--brand-primary)]"
                : "w-1.5 bg-white/35 hover:bg-white/65"
            }`}
          />
        ))}
      </div>
    </div>
  );
}
