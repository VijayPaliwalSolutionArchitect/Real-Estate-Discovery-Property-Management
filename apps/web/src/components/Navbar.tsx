"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import {
  ShieldCheck,
  PlusCircle,
  LayoutDashboard,
  Globe,
  LogIn,
  LogOut,
  Menu,
  X,
  Palette,
  Flame,
  Heart,
  ChevronDown,
  Compass,
  Briefcase,
  UserCheck,
} from "lucide-react";
import { useLocale, type LocaleCode, type CurrencyCode } from "@/lib/i18n";
import { useTheme } from "@/lib/theme";
import { useSaved } from "@/lib/saved-store";
import { useAuth } from "@/lib/auth-context";

/**
 * Clean, compact header with:
 * - Explore dropdown (Buy, Rent, Commercial, Projects, Compare)
 * - Manage dropdown (PMS Console, Tenant Portal, Owner Portal, Society/HOA, Deals & EMI)
 * - Admin Command Center link
 * - Compact utility cluster: Saved Heart, EN|INR, Dark/Light Radio Toggle, User/Sign-In Pill, Post CTA
 */
export function Navbar() {
  const router = useRouter();
  const { locale, setLocale, currency, setCurrency, t } = useLocale();
  const { theme, setTheme } = useTheme();
  const { savedIds } = useSaved();
  const { user, logout } = useAuth();
  const [openMenu, setOpenMenu] = useState<"EXPLORE" | "MANAGE" | null>(null);
  const [mobileOpen, setMobileOpen] = useState(false);
  const navRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleOutside(e: MouseEvent) {
      if (navRef.current && !navRef.current.contains(e.target as Node)) {
        setOpenMenu(null);
      }
    }
    document.addEventListener("mousedown", handleOutside);
    return () => document.removeEventListener("mousedown", handleOutside);
  }, []);

  async function handleLogout() {
    await logout();
    router.push("/");
    router.refresh();
  }

  return (
    <header className="sticky top-0 z-40 overflow-x-clip border-b border-[var(--border-subtle)] bg-[var(--surface-raised)]">
      <div ref={navRef} className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-2 px-3 sm:gap-4 sm:px-6 lg:px-8">
        {/* Left: Brand + Compact 3-Item Nav */}
        <div className="flex min-w-0 items-center gap-4 lg:gap-6">
          <Link
            href="/"
            className="flex shrink-0 items-center gap-2 font-display text-base font-bold tracking-tight text-[var(--text-primary)] sm:gap-2.5 sm:text-lg"
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/brand/logo.png"
              alt="PropSphere AI Brand Logo"
              className="size-9 rounded-[10px] bg-white/95 object-contain p-0.5 shadow-xs"
            />
            <span>{t("brand")}</span>
          </Link>

          <nav aria-label="Primary navigation" className="hidden items-center gap-1 lg:flex">
            {/* Explore Dropdown */}
            <div className="relative">
              <button
                type="button"
                aria-expanded={openMenu === "EXPLORE"}
                onClick={() => setOpenMenu((m) => (m === "EXPLORE" ? null : "EXPLORE"))}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-[8px] px-3 py-2 text-sm font-medium text-[var(--text-primary)] hover:bg-[var(--surface-base)]"
              >
                <Compass className="size-4 text-[var(--brand-primary)]" aria-hidden="true" />
                <span>Explore</span>
                <ChevronDown className="size-3.5 text-[var(--text-muted)]" aria-hidden="true" />
              </button>

              {openMenu === "EXPLORE" && (
                <div className="absolute left-0 mt-1.5 w-52 rounded-[12px] border border-[var(--border-subtle)] bg-[var(--surface-raised)] p-1.5 shadow-lg">
                  <Link href="/search?intent=SALE" onClick={() => setOpenMenu(null)} className="block rounded-[8px] px-3 py-2 text-sm font-medium text-[var(--text-primary)] hover:bg-[var(--surface-base)]">
                    {t("nav_buy")} Properties
                  </Link>
                  <Link href="/search?intent=RENT" onClick={() => setOpenMenu(null)} className="block rounded-[8px] px-3 py-2 text-sm font-medium text-[var(--text-primary)] hover:bg-[var(--surface-base)]">
                    {t("nav_rent")} Homes
                  </Link>
                  <Link href="/search?intent=LEASE_COMMERCIAL" onClick={() => setOpenMenu(null)} className="block rounded-[8px] px-3 py-2 text-sm font-medium text-[var(--text-primary)] hover:bg-[var(--surface-base)]">
                    {t("nav_commercial")} Spaces
                  </Link>
                  <Link href="/projects" onClick={() => setOpenMenu(null)} className="block rounded-[8px] px-3 py-2 text-sm font-medium text-[var(--text-primary)] hover:bg-[var(--surface-base)]">
                    RERA {t("nav_projects")}
                  </Link>
                  <Link href="/compare" onClick={() => setOpenMenu(null)} className="block rounded-[8px] px-3 py-2 text-sm font-medium text-[var(--text-primary)] hover:bg-[var(--surface-base)]">
                    Compare Matrix
                  </Link>
                </div>
              )}
            </div>

            {/* Manage Dropdown */}
            <div className="relative">
              <button
                type="button"
                aria-expanded={openMenu === "MANAGE"}
                onClick={() => setOpenMenu((m) => (m === "MANAGE" ? null : "MANAGE"))}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-[8px] px-3 py-2 text-sm font-medium text-[var(--text-primary)] hover:bg-[var(--surface-base)]"
              >
                <Briefcase className="size-4 text-[var(--accent-teal)]" aria-hidden="true" />
                <span>Portals</span>
                <ChevronDown className="size-3.5 text-[var(--text-muted)]" aria-hidden="true" />
              </button>

              {openMenu === "MANAGE" && (
                <div className="absolute left-0 mt-1.5 w-52 rounded-[12px] border border-[var(--border-subtle)] bg-[var(--surface-raised)] p-1.5 shadow-lg">
                  <Link href="/pms" onClick={() => setOpenMenu(null)} className="block rounded-[8px] px-3 py-2 text-sm font-medium text-[var(--text-primary)] hover:bg-[var(--surface-base)]">
                    PMS &amp; Rent Ledger
                  </Link>
                  <Link href="/tenant" onClick={() => setOpenMenu(null)} className="block rounded-[8px] px-3 py-2 text-sm font-medium text-[var(--text-primary)] hover:bg-[var(--surface-base)]">
                    Tenant Portal
                  </Link>
                  <Link href="/owner" onClick={() => setOpenMenu(null)} className="block rounded-[8px] px-3 py-2 text-sm font-medium text-[var(--text-primary)] hover:bg-[var(--surface-base)]">
                    Owner Payouts
                  </Link>
                  <Link href="/society" onClick={() => setOpenMenu(null)} className="block rounded-[8px] px-3 py-2 text-sm font-medium text-[var(--text-primary)] hover:bg-[var(--surface-base)]">
                    Society / HOA Gate
                  </Link>
                  <Link href="/deals" onClick={() => setOpenMenu(null)} className="block rounded-[8px] px-3 py-2 text-sm font-medium text-[var(--text-primary)] hover:bg-[var(--surface-base)]">
                    Deals &amp; EMI Calculator
                  </Link>
                </div>
              )}
            </div>

            <Link
              href="/admin"
              className="inline-flex items-center gap-1.5 rounded-[8px] px-3 py-2 text-sm font-semibold text-[var(--brand-primary)] hover:bg-[var(--surface-base)]"
            >
              <LayoutDashboard className="size-4" aria-hidden="true" />
              <span>{t("nav_admin")}</span>
            </Link>
          </nav>
        </div>

        {/* Right: Compact Utility Cluster */}
        <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
          <Link
            href="/saved"
            aria-label={`Saved wishlist (${savedIds.length})`}
            className="hidden h-9 items-center gap-1.5 rounded-[8px] border border-[var(--border-subtle)] bg-[var(--surface-base)] px-2.5 text-xs font-semibold text-[var(--text-primary)] hover:border-[var(--brand-primary)] sm:inline-flex"
          >
            <Heart className="size-3.5 text-rose-500" aria-hidden="true" />
            <span className="font-mono-tabular">{savedIds.length}</span>
          </Link>

          {/* Language & Currency */}
          <div className="hidden h-9 items-center gap-1 rounded-[8px] border border-[var(--border-subtle)] bg-[var(--surface-base)] px-2 sm:flex">
            <Globe className="size-3.5 text-[var(--text-muted)]" aria-hidden="true" />
            <label htmlFor="lang-select" className="sr-only">Language</label>
            <select
              id="lang-select"
              value={locale}
              onChange={(e) => setLocale(e.target.value as LocaleCode)}
              className="bg-transparent text-xs font-semibold text-[var(--text-primary)] focus:outline-none"
            >
              <option value="en">EN</option>
              <option value="hi">HI</option>
              <option value="ar">AR</option>
              <option value="es">ES</option>
            </select>
            <span className="text-[var(--border-subtle)]">|</span>
            <label htmlFor="currency-select" className="sr-only">Currency</label>
            <select
              id="currency-select"
              value={currency}
              onChange={(e) => setCurrency(e.target.value as CurrencyCode)}
              className="bg-transparent font-mono-tabular text-xs font-semibold text-[var(--text-primary)] focus:outline-none"
            >
              <option value="INR">INR</option>
              <option value="AED">AED</option>
              <option value="USD">USD</option>
              <option value="GBP">GBP</option>
            </select>
          </div>

          {/* Dual Theme Radio Toggle (Prism RGB / Warm Amber) */}
          <div
            role="radiogroup"
            aria-label="Color theme"
            className="inline-flex h-9 items-center rounded-[8px] border border-[var(--border-subtle)] bg-[var(--surface-base)] p-0.5"
          >
            <button
              type="button"
              role="radio"
              aria-checked={theme === "dark"}
              aria-label="Prism RGB theme"
              title="Prism RGB Theme"
              onClick={() => setTheme("dark")}
              className={`inline-flex h-7 cursor-pointer items-center gap-1 rounded-[6px] px-2 text-xs font-semibold transition-colors ${
                theme === "dark"
                  ? "bg-[var(--surface-raised)] text-[var(--text-primary)] shadow-xs ring-1 ring-[#3b9eff]/35"
                  : "text-[var(--text-muted)] hover:text-[#10d990]"
              }`}
            >
              <Palette className="size-3.5 text-[#10d990]" aria-hidden="true" />
              <span className="hidden xl:inline prism-grad font-bold">RGB</span>
            </button>
            <button
              type="button"
              role="radio"
              aria-checked={theme === "light"}
              aria-label="Amber theme"
              title="Amber Theme"
              onClick={() => setTheme("light")}
              className={`inline-flex h-7 cursor-pointer items-center gap-1 rounded-[6px] px-2 text-xs font-semibold transition-colors ${
                theme === "light"
                  ? "bg-[var(--surface-raised)] text-amber-400 shadow-xs"
                  : "text-[var(--text-muted)] hover:text-amber-400"
              }`}
            >
              <Flame className="size-3.5 fill-amber-400/30 text-amber-400" aria-hidden="true" />
              <span className="hidden xl:inline">Amber</span>
            </button>
          </div>

          {/* Auth User Pill or Sign In */}
          {user ? (
            <div className="inline-flex h-9 items-center gap-1.5 rounded-[8px] border border-[var(--accent-teal)]/40 bg-[var(--surface-base)] px-2 text-xs">
              <UserCheck className="size-3.5 text-[var(--accent-teal)]" aria-hidden="true" />
              <span className="hidden max-w-[110px] truncate font-semibold text-[var(--text-primary)] sm:inline">
                {user.name}
              </span>
              <span className="rounded bg-[var(--surface-raised)] px-1.5 py-0.5 font-mono-tabular text-[10px] font-bold text-[var(--brand-primary)]">
                {user.role}
              </span>
              <button
                type="button"
                onClick={handleLogout}
                aria-label="Sign out"
                title="Sign out"
                className="cursor-pointer rounded p-0.5 text-[var(--text-muted)] hover:text-[var(--state-danger)]"
              >
                <LogOut className="size-3.5" aria-hidden="true" />
              </button>
            </div>
          ) : (
            <Link
              href="/login"
              className="inline-flex h-9 items-center gap-1.5 rounded-[8px] border border-[var(--border-subtle)] bg-[var(--surface-base)] px-2.5 text-xs font-semibold text-[var(--text-primary)] hover:border-[var(--brand-primary)]"
            >
              <LogIn className="size-3.5" aria-hidden="true" />
              <span className="hidden sm:inline">{t("nav_login")}</span>
            </Link>
          )}

          <Link
            href="/post-property"
            className="inline-flex h-9 items-center gap-1.5 rounded-[8px] bg-[var(--brand-primary)] px-3 text-xs font-semibold text-white transition-opacity hover:opacity-95"
          >
            <PlusCircle className="size-3.5" aria-hidden="true" />
            <span className="hidden sm:inline">{t("nav_post")}</span>
          </Link>

          <button
            type="button"
            onClick={() => setMobileOpen((v) => !v)}
            aria-label={mobileOpen ? "Close menu" : "Open menu"}
            className="inline-flex size-9 items-center justify-center rounded-[8px] border border-[var(--border-subtle)] text-[var(--text-primary)] lg:hidden"
          >
            {mobileOpen ? <X className="size-4" /> : <Menu className="size-4" />}
          </button>
        </div>
      </div>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <nav aria-label="Mobile navigation" className="border-t border-[var(--border-subtle)] bg-[var(--surface-raised)] px-4 py-3 lg:hidden">
          <div className="grid grid-cols-2 gap-2 text-sm font-medium">
            <Link href="/search?intent=SALE" onClick={() => setMobileOpen(false)} className="rounded-[8px] bg-[var(--surface-base)] px-3 py-2">{t("nav_buy")}</Link>
            <Link href="/search?intent=RENT" onClick={() => setMobileOpen(false)} className="rounded-[8px] bg-[var(--surface-base)] px-3 py-2">{t("nav_rent")}</Link>
            <Link href="/projects" onClick={() => setMobileOpen(false)} className="rounded-[8px] bg-[var(--surface-base)] px-3 py-2">{t("nav_projects")}</Link>
            <Link href="/deals" onClick={() => setMobileOpen(false)} className="rounded-[8px] bg-[var(--surface-base)] px-3 py-2">{t("nav_deals")}</Link>
            <Link href="/pms" onClick={() => setMobileOpen(false)} className="rounded-[8px] bg-[var(--surface-base)] px-3 py-2">{t("nav_pms")}</Link>
            <Link href="/tenant" onClick={() => setMobileOpen(false)} className="rounded-[8px] bg-[var(--surface-base)] px-3 py-2">Tenant</Link>
            <Link href="/owner" onClick={() => setMobileOpen(false)} className="rounded-[8px] bg-[var(--surface-base)] px-3 py-2">{t("nav_owner")}</Link>
            <Link href="/society" onClick={() => setMobileOpen(false)} className="rounded-[8px] bg-[var(--surface-base)] px-3 py-2">{t("nav_society")}</Link>
            <Link href="/saved" onClick={() => setMobileOpen(false)} className="rounded-[8px] bg-[var(--surface-base)] px-3 py-2">Saved ({savedIds.length})</Link>
            <Link href="/admin" onClick={() => setMobileOpen(false)} className="rounded-[8px] bg-[var(--surface-base)] px-3 py-2 text-[var(--brand-primary)]">{t("nav_admin")}</Link>
            {user ? (
              <button
                type="button"
                onClick={() => {
                  setMobileOpen(false);
                  handleLogout();
                }}
                className="rounded-[8px] border border-[var(--border-subtle)] px-3 py-2 text-left text-[var(--state-danger)]"
              >
                Sign Out ({user.role})
              </button>
            ) : (
              <Link href="/login" onClick={() => setMobileOpen(false)} className="rounded-[8px] border border-[var(--border-subtle)] px-3 py-2 text-center">
                {t("nav_login")}
              </Link>
            )}
          </div>
        </nav>
      )}

      {/* Trust strip (§7.2) */}
      <div className="border-t border-[var(--border-subtle)] bg-[var(--surface-base)] px-4 py-1.5 text-xs text-[var(--text-muted)]">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4">
          <span className="inline-flex items-center gap-1.5">
            <ShieldCheck className="size-3.5 shrink-0 text-[var(--accent-teal)]" aria-hidden="true" />
            <span>{t("trust_strip")}</span>
          </span>
          <span className="hidden font-mono-tabular sm:inline">20 Audited Properties · India / UAE / UK / US</span>
        </div>
      </div>
    </header>
  );
}
