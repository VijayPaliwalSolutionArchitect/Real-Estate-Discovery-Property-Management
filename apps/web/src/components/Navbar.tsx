import Link from "next/link";
import { Building2, ShieldCheck, PlusCircle, LayoutDashboard } from "lucide-react";

export function Navbar() {
  return (
    <header className="sticky top-0 z-40 border-b border-[var(--border-subtle)] bg-[var(--surface-raised)]">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        <Link
          href="/"
          className="flex items-center gap-2.5 font-display text-lg font-bold tracking-tight text-[var(--text-primary)]"
        >
          <span className="flex h-9 w-9 items-center justify-center rounded-[10px] bg-[var(--brand-primary)] text-white">
            <Building2 className="h-5 w-5" aria-hidden="true" />
          </span>
          <span>PropSphere AI</span>
        </Link>

        <nav aria-label="Primary navigation" className="flex items-center gap-2 sm:gap-5">
          <Link
            href="/search?intent=SALE"
            className="rounded-[6px] px-2.5 py-1.5 text-sm font-medium text-[var(--text-muted)] hover:text-[var(--text-primary)]"
          >
            Buy
          </Link>
          <Link
            href="/search?intent=RENT"
            className="rounded-[6px] px-2.5 py-1.5 text-sm font-medium text-[var(--text-muted)] hover:text-[var(--text-primary)]"
          >
            Rent
          </Link>
          <Link
            href="/search?intent=LEASE_COMMERCIAL"
            className="hidden rounded-[6px] px-2.5 py-1.5 text-sm font-medium text-[var(--text-muted)] hover:text-[var(--text-primary)] sm:inline-block"
          >
            Commercial
          </Link>
          <Link
            href="/projects"
            className="hidden rounded-[6px] px-2.5 py-1.5 text-sm font-medium text-[var(--text-muted)] hover:text-[var(--text-primary)] lg:inline-block"
          >
            Projects
          </Link>
          <Link
            href="/deals"
            className="hidden rounded-[6px] px-2.5 py-1.5 text-sm font-medium text-[var(--text-muted)] hover:text-[var(--text-primary)] lg:inline-block"
          >
            Deals
          </Link>
          <Link
            href="/owner"
            className="hidden rounded-[6px] px-2.5 py-1.5 text-sm font-medium text-[var(--text-muted)] hover:text-[var(--text-primary)] xl:inline-block"
          >
            Owner
          </Link>
          <Link
            href="/pms"
            className="hidden rounded-[6px] px-2.5 py-1.5 text-sm font-medium text-[var(--text-muted)] hover:text-[var(--text-primary)] md:inline-block"
          >
            PMS
          </Link>
          <Link
            href="/society"
            className="hidden rounded-[6px] px-2.5 py-1.5 text-sm font-medium text-[var(--text-muted)] hover:text-[var(--text-primary)] lg:inline-block"
          >
            Society
          </Link>
          <Link
            href="/admin/verification"
            className="hidden items-center gap-1.5 rounded-[6px] px-2.5 py-1.5 text-sm font-medium text-[var(--text-muted)] hover:text-[var(--text-primary)] md:inline-flex"
          >
            <LayoutDashboard className="h-4 w-4" aria-hidden="true" />
            <span>Ops Queue</span>
          </Link>
          <Link
            href="/post-property"
            className="inline-flex items-center gap-1.5 rounded-[10px] bg-[var(--brand-primary)] px-3.5 py-2 text-sm font-semibold text-white transition-opacity hover:opacity-95"
          >
            <PlusCircle className="h-4 w-4" aria-hidden="true" />
            <span>Post Property</span>
          </Link>
        </nav>
      </div>

      {/* Trust strip (§7.2): honest, non-fabricated platform commitment */}
      <div className="border-t border-[var(--border-subtle)] bg-[var(--surface-base)] px-4 py-1.5 text-xs text-[var(--text-muted)]">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4">
          <span className="inline-flex items-center gap-1.5">
            <ShieldCheck className="h-3.5 w-3.5 text-[var(--accent-teal)]" aria-hidden="true" />
            Every verified badge is evidence-backed and auto-expires if not re-confirmed.
          </span>
          <span className="hidden sm:inline">Market: India (INR · Carpet Area RERA)</span>
        </div>
      </div>
    </header>
  );
}
