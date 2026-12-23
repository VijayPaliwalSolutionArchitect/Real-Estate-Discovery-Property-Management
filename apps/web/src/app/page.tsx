"use client";

import Link from "next/link";
import { useState } from "react";
import {
  Search,
  ShieldCheck,
  Layers,
  Clock,
  Building2,
  Landmark,
  Sparkles,
  ArrowRight,
  Globe2,
} from "lucide-react";
import { ListingCard } from "@/components/ListingCard";
import { SEED_LISTINGS } from "@/lib/seed-data";
import { useLocale } from "@/lib/i18n";
import { FadeIn, SpotlightCard } from "@/components/motion/MotionPrimitives";
import { Badge } from "@/components/ui/badge";
import type { ListingIntent } from "@/lib/domain";

/**
 * Revamped PropSphere AI Home Page:
 * - Bento Spotlight Hero + Live Search Bar
 * - Asymmetric Bento Market & Trust Highlights
 * - Interactive Intent Filter Tabs displaying all 20 seeded properties
 */
export default function HomePage() {
  const { t } = useLocale();
  const [activeIntent, setActiveIntent] = useState<"ALL" | ListingIntent>("ALL");

  const filteredListings =
    activeIntent === "ALL"
      ? SEED_LISTINGS
      : SEED_LISTINGS.filter((l) => l.intent === activeIntent);

  const verifiedCount = SEED_LISTINGS.filter((l) => l.isVerified).length;

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      {/* Top Bento Grid: Hero (8 cols) + Live Platform Metrics & Quick Portals (4 cols) */}
      <section className="grid gap-5 lg:grid-cols-12">
        <FadeIn className="lg:col-span-8">
          <div className="relative h-full overflow-hidden rounded-[20px] border border-[var(--border-subtle)] bg-[var(--surface-raised)] p-6 shadow-xs sm:p-9">
            {/* Subtle top-right decorative gradient orb — zero text overlaps it */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -right-24 -top-24 size-72 rounded-full bg-gradient-to-br from-blue-500/15 via-teal-400/10 to-transparent blur-2xl"
            />

            <div className="relative z-10">
              <Badge variant="verified">
                <ShieldCheck className="size-3.5" aria-hidden="true" />
                {t("hero_badge")}
              </Badge>

              <h1 className="mt-4 font-display text-3xl font-extrabold tracking-tight text-[var(--text-primary)] sm:text-4xl lg:text-[42px] lg:leading-[1.12]">
                {t("hero_title")}
              </h1>

              <p className="mt-3 max-w-2xl text-base text-[var(--text-muted)]">
                {t("hero_subtitle")}
              </p>

              {/* Intent-first Search Form */}
              <form
                action="/search"
                method="GET"
                className="mt-7 grid gap-2.5 rounded-[14px] border border-[var(--border-subtle)] bg-[var(--surface-base)] p-2.5 sm:grid-cols-12"
              >
                <div className="sm:col-span-3">
                  <label htmlFor="intent" className="sr-only">Intent</label>
                  <select
                    id="intent"
                    name="intent"
                    defaultValue=""
                    className="h-11 w-full rounded-[8px] border border-[var(--border-subtle)] bg-[var(--surface-raised)] px-3 text-sm font-semibold text-[var(--text-primary)]"
                  >
                    <option value="">All Intents</option>
                    <option value="RENT">Rent</option>
                    <option value="SALE">Buy</option>
                    <option value="LEASE_COMMERCIAL">Commercial</option>
                    <option value="PG">PG / Co-living</option>
                  </select>
                </div>

                <div className="sm:col-span-6">
                  <label htmlFor="q" className="sr-only">Locality or keyword</label>
                  <input
                    id="q"
                    name="q"
                    type="text"
                    placeholder={t("search_placeholder")}
                    className="h-11 w-full rounded-[8px] border border-[var(--border-subtle)] bg-[var(--surface-raised)] px-3.5 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)]"
                  />
                </div>

                <div className="sm:col-span-3">
                  <button
                    type="submit"
                    className="inline-flex h-11 w-full cursor-pointer items-center justify-center gap-2 rounded-[8px] bg-[var(--brand-primary)] px-4 text-sm font-semibold text-white shadow-xs transition-opacity hover:opacity-95"
                  >
                    <Search className="size-4" aria-hidden="true" />
                    <span>{t("search_cta")}</span>
                  </button>
                </div>
              </form>

              <div className="mt-6 grid gap-4 border-t border-[var(--border-subtle)] pt-5 sm:grid-cols-3">
                <div className="flex items-start gap-2.5">
                  <ShieldCheck className="mt-0.5 size-4 shrink-0 text-[var(--accent-teal)]" aria-hidden="true" />
                  <div>
                    <div className="text-xs font-bold text-[var(--text-primary)]">Expiring Verification</div>
                    <div className="text-xs text-[var(--text-muted)]">Evidence-backed &amp; auto-hides on expiry</div>
                  </div>
                </div>
                <div className="flex items-start gap-2.5">
                  <Layers className="mt-0.5 size-4 shrink-0 text-[var(--brand-primary)]" aria-hidden="true" />
                  <div>
                    <div className="text-xs font-bold text-[var(--text-primary)]">Zero Duplicate Spam</div>
                    <div className="text-xs text-[var(--text-muted)]">Clustered into one canonical property</div>
                  </div>
                </div>
                <div className="flex items-start gap-2.5">
                  <Clock className="mt-0.5 size-4 shrink-0 text-[var(--state-warn)]" aria-hidden="true" />
                  <div>
                    <div className="text-xs font-bold text-[var(--text-primary)]">14d / 30d Freshness</div>
                    <div className="text-xs text-[var(--text-muted)]">Auto-expires unless re-confirmed</div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </FadeIn>

        {/* Right Bento Column: 2 Stacked Cards */}
        <div className="grid gap-5 lg:col-span-4">
          <SpotlightCard className="p-5">
            <div className="flex items-center justify-between">
              <Badge variant="brand">
                <Globe2 className="size-3" aria-hidden="true" />
                Live Inventory
              </Badge>
              <span className="font-mono-tabular text-xs font-semibold text-[var(--accent-teal)]">
                {verifiedCount}/{SEED_LISTINGS.length} Verified
              </span>
            </div>
            <div className="mt-3 font-mono-tabular text-3xl font-extrabold text-[var(--text-primary)]">
              20 Properties
            </div>
            <p className="mt-1 text-xs text-[var(--text-muted)]">
              Across Bengaluru, Mumbai, Gurugram, Hyderabad, Pune, New Delhi, Dubai, London &amp; Austin.
            </p>
            <div className="mt-4 flex flex-wrap gap-2">
              <Link href="/compare" className="inline-flex items-center gap-1 rounded-[8px] border border-[var(--border-subtle)] bg-[var(--surface-base)] px-3 py-1.5 text-xs font-semibold text-[var(--text-primary)] hover:border-[var(--brand-primary)]">
                Compare Matrix <ArrowRight className="size-3" />
              </Link>
              <Link href="/deals" className="inline-flex items-center gap-1 rounded-[8px] border border-[var(--border-subtle)] bg-[var(--surface-base)] px-3 py-1.5 text-xs font-semibold text-[var(--text-primary)] hover:border-[var(--brand-primary)]">
                EMI &amp; Offers <ArrowRight className="size-3" />
              </Link>
            </div>
          </SpotlightCard>

          <SpotlightCard className="p-5">
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[var(--text-muted)]">
              <Landmark className="size-4 text-[var(--accent-teal)]" aria-hidden="true" />
              PMS &amp; Admin Operating System
            </div>
            <p className="mt-2 text-sm font-semibold text-[var(--text-primary)]">
              Manage rent rolls, segregated trust deposits, CMS &amp; email campaigns.
            </p>
            <div className="mt-4 grid grid-cols-2 gap-2">
              <Link href="/pms" className="flex items-center justify-center gap-1.5 rounded-[8px] bg-[var(--surface-base)] px-3 py-2 text-xs font-semibold text-[var(--text-primary)] hover:text-[var(--brand-primary)]">
                <Building2 className="size-3.5" /> PMS Console
              </Link>
              <Link href="/admin" className="flex items-center justify-center gap-1.5 rounded-[8px] bg-[var(--brand-primary)] px-3 py-2 text-xs font-semibold text-white">
                <Sparkles className="size-3.5" /> Admin Studio
              </Link>
            </div>
          </SpotlightCard>
        </div>
      </section>

      {/* Catalog Section: All 20 Seeded Properties with Intent Tabs */}
      <section className="mt-12">
        <div className="flex flex-col gap-4 border-b border-[var(--border-subtle)] pb-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h2 className="font-display text-2xl font-bold text-[var(--text-primary)]">
              {t("catalog_heading")}
            </h2>
            <p className="mt-1 text-sm text-[var(--text-muted)]">
              Click any property to inspect verification evidence, carpet-area basis, and charges breakdown.
            </p>
          </div>

          <div role="tablist" aria-label="Filter properties by intent" className="flex flex-wrap gap-1.5">
            {(
              [
                { key: "ALL", label: `All (${SEED_LISTINGS.length})` },
                { key: "RENT", label: "Rent" },
                { key: "SALE", label: "Buy" },
                { key: "LEASE_COMMERCIAL", label: "Commercial" },
                { key: "PG", label: "PG" },
              ] as const
            ).map((tab) => (
              <button
                key={tab.key}
                type="button"
                role="tab"
                aria-selected={activeIntent === tab.key}
                onClick={() => setActiveIntent(tab.key)}
                className={`cursor-pointer rounded-[8px] px-3 py-1.5 text-xs font-semibold transition-colors ${
                  activeIntent === tab.key
                    ? "bg-[var(--brand-primary)] text-white"
                    : "border border-[var(--border-subtle)] bg-[var(--surface-raised)] text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {filteredListings.map((listing, idx) => (
            <ListingCard key={listing.id} listing={listing} featured={idx === 0 && activeIntent === "ALL"} />
          ))}
        </div>
      </section>
    </div>
  );
}
