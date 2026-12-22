"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Building2, ShieldCheck, PlusCircle, LayoutDashboard, Menu, X } from "lucide-react";
import { cn } from "@/lib/cn";

const NAV_LINKS = [
  { href: "/search?intent=SALE", match: "/search", label: "Buy", hideClass: "" },
  { href: "/search?intent=RENT", match: "/search", label: "Rent", hideClass: "" },
  { href: "/search?intent=LEASE_COMMERCIAL", match: "/search", label: "Commercial", hideClass: "hidden sm:inline-block" },
  { href: "/projects", match: "/projects", label: "Projects", hideClass: "hidden lg:inline-block" },
  { href: "/deals", match: "/deals", label: "Deals", hideClass: "hidden lg:inline-block" },
  { href: "/owner", match: "/owner", label: "Owner", hideClass: "hidden xl:inline-block" },
  { href: "/pms", match: "/pms", label: "PMS", hideClass: "hidden md:inline-block" },
  { href: "/society", match: "/society", label: "Society", hideClass: "hidden lg:inline-block" },
];

export function Navbar() {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    if (!mobileOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setMobileOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [mobileOpen]);

  return (
    <header className="sticky top-0 z-40 border-b border-[var(--border-subtle)] bg-[var(--surface-raised)]/95 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-3 px-4 sm:px-6 lg:px-8">
        <Link
          href="/"
          className="flex shrink-0 items-center gap-2.5 font-display text-lg font-bold tracking-tight text-[var(--text-primary)]"
        >
          <span className="flex h-9 w-9 items-center justify-center rounded-[10px] bg-[var(--brand-primary)] text-white">
            <Building2 className="h-5 w-5" aria-hidden="true" />
          </span>
          <span>PropSphere AI</span>
        </Link>

        <nav aria-label="Primary navigation" className="flex items-center gap-1.5 sm:gap-3">
          {NAV_LINKS.map((item) => {
            const active = pathname === item.match && item.href === pathname;
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "rounded-[6px] px-2.5 py-1.5 text-sm font-medium transition-colors",
                  active
                    ? "bg-[var(--badge-brand-bg)] text-[var(--badge-brand-fg)] font-semibold"
                    : "text-[var(--text-muted)] hover:bg-[var(--surface-base)] hover:text-[var(--text-primary)]",
                  item.hideClass
                )}
              >
                {item.label}
              </Link>
            );
          })}

          <Link
            href="/admin/verification"
            aria-current={pathname.startsWith("/admin") ? "page" : undefined}
            className={cn(
              "hidden items-center gap-1.5 rounded-[6px] px-2.5 py-1.5 text-sm font-medium transition-colors md:inline-flex",
              pathname.startsWith("/admin")
                ? "bg-[var(--badge-brand-bg)] text-[var(--badge-brand-fg)] font-semibold"
                : "text-[var(--text-muted)] hover:bg-[var(--surface-base)] hover:text-[var(--text-primary)]"
            )}
          >
            <LayoutDashboard className="h-4 w-4" aria-hidden="true" />
            <span>Ops Queue</span>
          </Link>

          <Link
            href="/post-property"
            className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-[10px] bg-[var(--brand-primary)] px-3 text-xs font-semibold text-white transition-[transform,opacity] duration-150 ease-[cubic-bezier(0.16,1,0.3,1)] hover:opacity-92 active:scale-[0.985] sm:h-10 sm:px-3.5 sm:text-sm"
          >
            <PlusCircle className="h-4 w-4" aria-hidden="true" />
            <span className="hidden xs:inline sm:inline">Post Property</span>
          </Link>

          <button
            type="button"
            onClick={() => setMobileOpen((o) => !o)}
            className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-[8px] border border-[var(--border-subtle)] text-[var(--text-primary)] xl:hidden cursor-pointer"
            aria-label="Toggle navigation menu"
            aria-expanded={mobileOpen}
            aria-controls="propsphere-mobile-nav"
          >
            {mobileOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
          </button>
        </nav>
      </div>

      {mobileOpen && (
        <nav
          id="propsphere-mobile-nav"
          aria-label="Mobile navigation"
          className="animate-panel-enter border-t border-[var(--border-subtle)] bg-[var(--surface-raised)] px-4 py-4 xl:hidden"
        >
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
            {NAV_LINKS.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setMobileOpen(false)}
                className="rounded-[8px] border border-[var(--border-subtle)] bg-[var(--surface-base)] px-3 py-2.5 text-sm font-medium text-[var(--text-primary)] hover:border-[var(--brand-primary)]"
              >
                {item.label}
              </Link>
            ))}
            <Link
              href="/admin/verification"
              onClick={() => setMobileOpen(false)}
              className="rounded-[8px] border border-[var(--border-subtle)] bg-[var(--surface-base)] px-3 py-2.5 text-sm font-medium text-[var(--text-primary)] hover:border-[var(--brand-primary)]"
            >
              Ops Queue
            </Link>
          </div>
        </nav>
      )}

      {/* Trust strip (§7.2): honest, non-fabricated platform commitment */}
      <div className="border-t border-[var(--border-subtle)] bg-[var(--surface-base)] px-4 py-1.5 text-xs text-[var(--text-muted)]">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4">
          <span className="inline-flex items-center gap-1.5">
            <ShieldCheck className="h-3.5 w-3.5 shrink-0 text-[var(--accent-teal)]" aria-hidden="true" />
            <span>Every verified badge is evidence-backed and auto-expires if not re-confirmed.</span>
          </span>
          <span className="hidden shrink-0 sm:inline">Market: India (INR · Carpet Area RERA)</span>
        </div>
      </div>
    </header>
  );
}
