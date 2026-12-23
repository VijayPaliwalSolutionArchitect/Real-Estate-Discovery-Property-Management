"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import {
  Building2,
  ShieldCheck,
  PlusCircle,
  LayoutDashboard,
  Globe,
  LogIn,
  LogOut,
  Menu,
  X,
  Sun,
  Moon,
  Heart,
} from "lucide-react";
import { useLocale, type LocaleCode, type CurrencyCode } from "@/lib/i18n";
import { useTheme } from "@/lib/theme";
import { useSaved } from "@/lib/saved-store";
import type { BffSessionUser } from "@/lib/session-crypto";

export function Navbar() {
  const router = useRouter();
  const { locale, setLocale, currency, setCurrency, t } = useLocale();
  const { theme, setTheme } = useTheme();
  const { savedIds } = useSaved();
  const [user, setUser] = useState<BffSessionUser | null>(null);
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    fetch("/api/bff/session")
      .then((r) => r.json())
      .then((d) => {
        if (d.authenticated && d.user) setUser(d.user);
      })
      .catch(() => {});
  }, []);

  async function handleLogout() {
    await fetch("/api/bff/session", { method: "DELETE" });
    setUser(null);
    router.push("/");
    router.refresh();
  }

  return (
    <header className="sticky top-0 z-40 border-b border-[var(--border-subtle)] bg-[var(--surface-raised)]">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-3 px-4 sm:px-6 lg:px-8">
        <Link
          href="/"
          className="flex shrink-0 items-center gap-2.5 font-display text-lg font-bold tracking-tight text-[var(--text-primary)]"
        >
          <span className="flex size-9 items-center justify-center rounded-[10px] bg-[var(--brand-primary)] text-white shadow-xs">
            <Building2 className="size-5" aria-hidden="true" />
          </span>
          <span>{t("brand")}</span>
        </Link>

        <nav aria-label="Primary navigation" className="hidden items-center gap-1 lg:flex">
          <Link href="/search?intent=SALE" className="rounded-[8px] px-2.5 py-1.5 text-sm font-medium text-[var(--text-muted)] hover:bg-[var(--surface-base)] hover:text-[var(--text-primary)]">
            {t("nav_buy")}
          </Link>
          <Link href="/search?intent=RENT" className="rounded-[8px] px-2.5 py-1.5 text-sm font-medium text-[var(--text-muted)] hover:bg-[var(--surface-base)] hover:text-[var(--text-primary)]">
            {t("nav_rent")}
          </Link>
          <Link href="/search?intent=LEASE_COMMERCIAL" className="rounded-[8px] px-2.5 py-1.5 text-sm font-medium text-[var(--text-muted)] hover:bg-[var(--surface-base)] hover:text-[var(--text-primary)]">
            {t("nav_commercial")}
          </Link>
          <Link href="/projects" className="rounded-[8px] px-2.5 py-1.5 text-sm font-medium text-[var(--text-muted)] hover:bg-[var(--surface-base)] hover:text-[var(--text-primary)]">
            {t("nav_projects")}
          </Link>
          <Link href="/deals" className="rounded-[8px] px-2.5 py-1.5 text-sm font-medium text-[var(--text-muted)] hover:bg-[var(--surface-base)] hover:text-[var(--text-primary)]">
            {t("nav_deals")}
          </Link>
          <Link href="/pms" className="rounded-[8px] px-2.5 py-1.5 text-sm font-medium text-[var(--text-muted)] hover:bg-[var(--surface-base)] hover:text-[var(--text-primary)]">
            {t("nav_pms")}
          </Link>
          <Link href="/tenant" className="rounded-[8px] px-2.5 py-1.5 text-sm font-medium text-[var(--text-muted)] hover:bg-[var(--surface-base)] hover:text-[var(--text-primary)]">
            Tenant
          </Link>
          <Link href="/owner" className="rounded-[8px] px-2.5 py-1.5 text-sm font-medium text-[var(--text-muted)] hover:bg-[var(--surface-base)] hover:text-[var(--text-primary)]">
            {t("nav_owner")}
          </Link>
          <Link href="/society" className="rounded-[8px] px-2.5 py-1.5 text-sm font-medium text-[var(--text-muted)] hover:bg-[var(--surface-base)] hover:text-[var(--text-primary)]">
            {t("nav_society")}
          </Link>
          <Link href="/saved" className="inline-flex items-center gap-1 rounded-[8px] px-2.5 py-1.5 text-sm font-medium text-[var(--text-muted)] hover:bg-[var(--surface-base)] hover:text-[var(--text-primary)]">
            <Heart className="size-3.5 text-rose-500" aria-hidden="true" />
            <span className="font-mono-tabular text-xs">{savedIds.length}</span>
          </Link>
          <Link href="/admin" className="inline-flex items-center gap-1 rounded-[8px] px-2.5 py-1.5 text-sm font-medium text-[var(--brand-primary)] hover:bg-[var(--surface-base)]">
            <LayoutDashboard className="size-4" aria-hidden="true" />
            <span>{t("nav_admin")}</span>
          </Link>
        </nav>

        <div className="flex items-center gap-2">
          {/* Multi-Lang & Currency Controls */}
          <div className="hidden items-center gap-1 rounded-[8px] border border-[var(--border-subtle)] bg-[var(--surface-base)] px-2 py-1 sm:flex">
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

          {/* Dual Theme Radio Toggle (Light / Dark) right next to Currency */}
          <div
            role="radiogroup"
            aria-label="Color theme"
            className="inline-flex items-center rounded-[8px] border border-[var(--border-subtle)] bg-[var(--surface-base)] p-0.5"
          >
            <button
              type="button"
              role="radio"
              aria-checked={theme === "light"}
              aria-label="Light theme"
              onClick={() => setTheme("light")}
              className={`inline-flex cursor-pointer items-center gap-1 rounded-[6px] px-2 py-1 text-xs font-semibold transition-colors ${
                theme === "light"
                  ? "bg-[var(--surface-raised)] text-[var(--text-primary)] shadow-xs"
                  : "text-[var(--text-muted)] hover:text-[var(--text-primary)]"
              }`}
            >
              <Sun className="size-3.5" aria-hidden="true" />
              <span className="hidden xl:inline">Light</span>
            </button>
            <button
              type="button"
              role="radio"
              aria-checked={theme === "dark"}
              aria-label="Dark theme"
              onClick={() => setTheme("dark")}
              className={`inline-flex cursor-pointer items-center gap-1 rounded-[6px] px-2 py-1 text-xs font-semibold transition-colors ${
                theme === "dark"
                  ? "bg-[var(--surface-raised)] text-[var(--brand-primary)] shadow-xs"
                  : "text-[var(--text-muted)] hover:text-[var(--text-primary)]"
              }`}
            >
              <Moon className="size-3.5" aria-hidden="true" />
              <span className="hidden xl:inline">Dark</span>
            </button>
          </div>

          {user ? (
            <button
              type="button"
              onClick={handleLogout}
              className="hidden items-center gap-1.5 rounded-[8px] border border-[var(--border-subtle)] bg-[var(--surface-base)] px-2.5 py-1.5 text-xs font-semibold text-[var(--text-primary)] sm:inline-flex"
            >
              <span>{user.role}</span>
              <LogOut className="size-3.5" aria-hidden="true" />
            </button>
          ) : (
            <Link
              href="/login"
              className="hidden items-center gap-1.5 rounded-[8px] border border-[var(--border-subtle)] bg-[var(--surface-base)] px-3 py-1.5 text-xs font-semibold text-[var(--text-primary)] hover:bg-[var(--surface-raised)] sm:inline-flex"
            >
              <LogIn className="size-3.5" aria-hidden="true" />
              <span>{t("nav_login")}</span>
            </Link>
          )}

          <Link
            href="/post-property"
            className="inline-flex items-center gap-1.5 rounded-[10px] bg-[var(--brand-primary)] px-3 py-2 text-xs font-semibold text-white transition-opacity hover:opacity-95 sm:text-sm"
          >
            <PlusCircle className="size-4" aria-hidden="true" />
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
            <Link href="/owner" onClick={() => setMobileOpen(false)} className="rounded-[8px] bg-[var(--surface-base)] px-3 py-2">{t("nav_owner")}</Link>
            <Link href="/society" onClick={() => setMobileOpen(false)} className="rounded-[8px] bg-[var(--surface-base)] px-3 py-2">{t("nav_society")}</Link>
            <Link href="/admin" onClick={() => setMobileOpen(false)} className="rounded-[8px] bg-[var(--surface-base)] px-3 py-2 text-[var(--brand-primary)]">{t("nav_admin")}</Link>
            <Link href="/login" onClick={() => setMobileOpen(false)} className="col-span-2 rounded-[8px] border border-[var(--border-subtle)] px-3 py-2 text-center">{t("nav_login")} (JWT / Google SSO)</Link>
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
