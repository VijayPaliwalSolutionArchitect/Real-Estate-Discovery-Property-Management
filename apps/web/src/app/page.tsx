import Link from "next/link";
import {
  Search,
  ShieldCheck,
  Layers,
  Clock,
  Building2,
  KeyRound,
  Briefcase,
  Handshake,
  ClipboardCheck,
  ArrowRight,
  CheckCircle2,
} from "lucide-react";
import { ListingCard } from "@/components/ListingCard";
import { HeroDeviceShowcase } from "@/components/HeroDeviceShowcase";
import { Badge } from "@/components/ui/badge";
import { RevealBlock, StaggerGrid, StaggerCard } from "@/components/motion/MotionPrimitives";
import { SEED_LISTINGS } from "@/lib/seed-data";

const OS_MODULES = [
  {
    href: "/pms",
    title: "Property Management OS",
    desc: "Rent ledgers, maintenance SLAs, lease renewals & unit-level PnL.",
    icon: Building2,
    tag: "B2B PMS",
  },
  {
    href: "/owner",
    title: "Owner Portfolio Cockpit",
    desc: "Evidence-backed occupancy, verified offer comparison & yield tracking.",
    icon: KeyRound,
    tag: "Owners",
  },
  {
    href: "/society",
    title: "Society & RWA Ops",
    desc: "Gate compliance, vendor records, notices & common-area ticketing.",
    icon: Briefcase,
    tag: "Societies",
  },
  {
    href: "/deals",
    title: "Transaction & Deal Room",
    desc: "Milestone tracking from token booking to RERA carpet-area verification.",
    icon: Handshake,
    tag: "Closing",
  },
  {
    href: "/admin/verification",
    title: "Trust & Verification Queue",
    desc: "Human-in-the-loop document review & automatic expiry enforcement.",
    icon: ClipboardCheck,
    tag: "Governance",
  },
];

export default function HomePage() {
  const verifiedListings = SEED_LISTINGS.filter((l) => l.isVerified);
  const dedupedCount = SEED_LISTINGS.reduce((acc, l) => acc + l.duplicateAgentCount, 0);

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 sm:py-10 lg:px-8">
      {/* Asymmetric Executive Hero (§7.2): solid raised surfaces, strong hierarchy */}
      <RevealBlock>
        <section className="grid gap-6 lg:grid-cols-12">
          <div className="flex flex-col justify-between rounded-[16px] border border-[var(--border-subtle)] bg-[var(--surface-raised)] p-6 sm:p-9 lg:col-span-7">
            <div>
              <Badge variant="verified">
                <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                Trust-First Marketplace &amp; Property OS · Phase 1 (India RERA)
              </Badge>

              <h1 className="mt-4 font-display text-3xl font-bold tracking-tight text-[var(--text-primary)] sm:text-4xl lg:text-[2.6rem] lg:leading-[1.12]">
                Verified real estate discovery &amp; property management with zero fake duplicates.
              </h1>

              <p className="mt-3 max-w-2xl text-base leading-relaxed text-[var(--text-muted)]">
                Every listing separates the physical property from commercial offers, discloses its
                RERA carpet-area basis upfront, and auto-expires unless re-confirmed.
              </p>

              {/* Intent-first Search Form */}
              <form
                action="/search"
                method="GET"
                className="mt-7 grid gap-3 rounded-[12px] border border-[var(--border-subtle)] bg-[var(--surface-base)] p-3 sm:grid-cols-12"
              >
                <div className="sm:col-span-3">
                  <label htmlFor="intent" className="sr-only">
                    Intent
                  </label>
                  <select
                    id="intent"
                    name="intent"
                    defaultValue="RENT"
                    className="h-11 w-full rounded-[8px] border border-[var(--border-subtle)] bg-[var(--surface-raised)] px-3 text-sm font-medium text-[var(--text-primary)]"
                  >
                    <option value="RENT">Rent</option>
                    <option value="SALE">Buy</option>
                    <option value="LEASE_COMMERCIAL">Commercial</option>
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
                    className="h-11 w-full rounded-[8px] border border-[var(--border-subtle)] bg-[var(--surface-raised)] px-3.5 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)]"
                  />
                </div>

                <div className="sm:col-span-3">
                  <button
                    type="submit"
                    className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-[8px] bg-[var(--brand-primary)] px-4 text-sm font-semibold text-white transition-[transform,opacity] duration-150 hover:opacity-92 active:scale-[0.985] cursor-pointer"
                  >
                    <Search className="h-4 w-4" aria-hidden="true" />
                    Search
                  </button>
                </div>
              </form>
            </div>

            {/* Quick Intent Shortcuts */}
            <div className="mt-6 flex flex-wrap items-center gap-2 border-t border-[var(--border-subtle)] pt-5 text-xs">
              <span className="font-semibold text-[var(--text-muted)]">Quick explore:</span>
              {[
                { href: "/search?intent=SALE", label: "Verified Homes to Buy" },
                { href: "/search?intent=LEASE_COMMERCIAL", label: "Commercial Leases" },
                { href: "/projects", label: "RERA Projects" },
                { href: "/compare", label: "Compare Units" },
              ].map((pill) => (
                <Link
                  key={pill.href}
                  href={pill.href}
                  className="rounded-[999px] border border-[var(--border-subtle)] bg-[var(--surface-base)] px-3 py-1 font-medium text-[var(--text-primary)] transition-colors hover:border-[var(--brand-primary)] hover:text-[var(--brand-primary)]"
                >
                  {pill.label}
                </Link>
              ))}
            </div>
          </div>

          {/* Right Bento Column: Real Seeded Verification & Operating Telemetry */}
          <aside
            aria-label="Platform verification principles"
            className="flex flex-col justify-between gap-4 rounded-[16px] border border-[var(--border-subtle)] bg-[var(--surface-raised)] p-6 lg:col-span-5"
          >
            <div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                  Verification Architecture
                </span>
                <Badge variant="brand">Live Rules</Badge>
              </div>

              <HeroDeviceShowcase listings={verifiedListings} />

              <div className="mt-4 grid grid-cols-2 gap-3">
                <div className="rounded-[10px] border border-[var(--border-subtle)] bg-[var(--surface-base)] p-3.5">
                  <div className="font-mono-tabular text-2xl font-bold text-[var(--text-primary)]">
                    {verifiedListings.length} / {SEED_LISTINGS.length}
                  </div>
                  <div className="mt-1 text-xs text-[var(--text-muted)]">
                    Verified sample listings
                  </div>
                </div>
                <div className="rounded-[10px] border border-[var(--border-subtle)] bg-[var(--surface-base)] p-3.5">
                  <div className="font-mono-tabular text-2xl font-bold text-[var(--text-primary)]">
                    {dedupedCount}
                  </div>
                  <div className="mt-1 text-xs text-[var(--text-muted)]">
                    Agent offers deduplicated
                  </div>
                </div>
              </div>

              <ul className="mt-5 space-y-3.5 text-sm">
                <li className="flex items-start gap-3">
                  <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-[var(--accent-teal)]" aria-hidden="true" />
                  <div>
                    <span className="font-semibold text-[var(--text-primary)]">Expiring Verification</span>
                    <p className="text-xs text-[var(--text-muted)]">
                      Badges require ownership or site evidence and auto-hide on expiry.
                    </p>
                  </div>
                </li>
                <li className="flex items-start gap-3">
                  <Layers className="mt-0.5 h-5 w-5 shrink-0 text-[var(--brand-primary)]" aria-hidden="true" />
                  <div>
                    <span className="font-semibold text-[var(--text-primary)]">Canonical Deduplication</span>
                    <p className="text-xs text-[var(--text-muted)]">
                      Duplicate agent listings cluster cleanly under one canonical property.
                    </p>
                  </div>
                </li>
                <li className="flex items-start gap-3">
                  <Clock className="mt-0.5 h-5 w-5 shrink-0 text-[var(--state-warn)]" aria-hidden="true" />
                  <div>
                    <span className="font-semibold text-[var(--text-primary)]">14d / 30d Freshness Cadence</span>
                    <p className="text-xs text-[var(--text-muted)]">
                      Rentals expire in 14 days and sales in 30 days unless re-confirmed.
                    </p>
                  </div>
                </li>
              </ul>
            </div>

            <div className="rounded-[10px] border border-[var(--border-subtle)] bg-[var(--surface-base)] p-3.5 text-xs text-[var(--text-muted)]">
              <div className="flex items-center gap-1.5 font-semibold text-[var(--text-primary)]">
                <CheckCircle2 className="h-4 w-4 text-[var(--state-success)]" aria-hidden="true" />
                Fair-Housing Guardrail Active (TRUST-05)
              </div>
              <p className="mt-1">
                Protected attributes are never filterable, rankable, or accepted in copy.
              </p>
            </div>
          </aside>
        </section>
      </RevealBlock>

      {/* B2B Property Management OS Bento */}
      <RevealBlock className="mt-10" delay={0.05}>
        <section aria-labelledby="pms-os-heading">
          <div className="mb-4 flex flex-wrap items-end justify-between gap-2">
            <div>
              <h2 id="pms-os-heading" className="font-display text-xl font-bold text-[var(--text-primary)]">
                Property &amp; Portfolio Operating System
              </h2>
              <p className="text-sm text-[var(--text-muted)]">
                Dedicated workflows for portfolio owners, property managers, RWAs, and compliance teams.
              </p>
            </div>
            <Link
              href="/post-property"
              className="inline-flex items-center gap-1 text-sm font-semibold text-[var(--brand-primary)] hover:underline"
            >
              List &amp; Verify Property <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>

          <StaggerGrid className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
            {OS_MODULES.map((mod) => {
              const Icon = mod.icon;
              return (
                <StaggerCard key={mod.href} className="h-full">
                  <Link
                    href={mod.href}
                    className="card-interactive flex h-full flex-col justify-between rounded-[12px] border border-[var(--border-subtle)] bg-[var(--surface-raised)] p-4"
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <span className="flex h-8 w-8 items-center justify-center rounded-[8px] bg-[var(--surface-base)] text-[var(--brand-primary)]">
                          <Icon className="h-4 w-4" aria-hidden="true" />
                        </span>
                        <Badge variant="muted">{mod.tag}</Badge>
                      </div>
                      <h3 className="mt-3 font-display text-sm font-semibold text-[var(--text-primary)]">
                        {mod.title}
                      </h3>
                      <p className="mt-1 text-xs leading-relaxed text-[var(--text-muted)]">{mod.desc}</p>
                    </div>
                    <span className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-[var(--brand-primary)]">
                      Open module <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                    </span>
                  </Link>
                </StaggerCard>
              );
            })}
          </StaggerGrid>
        </section>
      </RevealBlock>

      {/* Active Verified Listings */}
      <RevealBlock className="mt-12" delay={0.08}>
        <section aria-labelledby="verified-listings-heading">
          <div className="mb-5 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 id="verified-listings-heading" className="font-display text-xl font-bold text-[var(--text-primary)]">
                Verified Active Listings
              </h2>
              <p className="text-sm text-[var(--text-muted)]">
                Prices shown with carpet/built-up area basis and brokerage terms.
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
      </RevealBlock>
    </div>
  );
}
