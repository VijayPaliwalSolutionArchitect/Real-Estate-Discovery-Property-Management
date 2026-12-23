/**
 * Shared Phase 1 domain types & formatting utilities for PropSphere Web.
 * Mirrors services/api/src/PropSphere.Api/Domain/ contracts.
 */

export type ListingIntent = "SALE" | "RENT" | "LEASE_COMMERCIAL" | "PG";
export type AreaBasis = "CARPET" | "BUILT_UP" | "SUPER_BUILT_UP" | "PLOT";
export type VerificationLevel = "NONE" | "IDENTITY" | "OWNERSHIP" | "SITE_VERIFIED";

export interface ListingSummary {
  id: string;
  propertyId: string;
  title: string;
  description: string;
  intent: ListingIntent;
  unitKind?: string;
  highlights?: string[];
  accentHue?: string;
  imageUrl?: string;
  priceAmount: number;
  currencyCode: string;
  priceBasis: "TOTAL" | "PER_MONTH" | "PER_SQFT" | "PER_BED";
  areaSqFt: number;
  areaBasis: AreaBasis;
  loadingPercent?: number;
  bedrooms?: number;
  bathrooms?: number;
  locality: string;
  city: string;
  country?: string;
  latitude: number;
  longitude: number;
  isVerified: boolean;
  verificationLevel: VerificationLevel;
  verificationEvidence?: string;
  verificationExpiresAt?: string;
  isPromoted: boolean;
  isAiStagedMedia: boolean;
  duplicateAgentCount: number;
  lastConfirmedAt: string;
  expiresAt: string;
  chargesBreakdown: {
    baseLabel: string;
    baseAmount: number;
    maintenanceMonthly?: number;
    brokerageTerms: string;
  };
}

/**
 * Formats INR/currency with tabular numerals and explicit price basis (§3.2 #7).
 */
export function formatListingPrice(amount: number, currencyCode = "INR", basis: ListingSummary["priceBasis"]): string {
  const suffix =
    basis === "PER_MONTH" ? "/mo" :
    basis === "PER_SQFT" ? "/sq.ft" :
    basis === "PER_BED" ? "/bed" : "";

  if (currencyCode === "INR") {
    if (amount >= 10_000_000) {
      return `₹${(amount / 10_000_000).toFixed(2)} Cr${suffix}`;
    }
    if (amount >= 100_000) {
      return `₹${(amount / 100_000).toFixed(2)} L${suffix}`;
    }
    return `₹${amount.toLocaleString("en-IN")}${suffix}`;
  }

  return `${new Intl.NumberFormat("en-US", { style: "currency", currency: currencyCode, maximumFractionDigits: 0 }).format(amount)}${suffix}`;
}

export function formatAreaBasisLabel(basis: AreaBasis): string {
  switch (basis) {
    case "CARPET":
      return "Carpet Area (RERA)";
    case "BUILT_UP":
      return "Built-up Area";
    case "SUPER_BUILT_UP":
      return "Super Built-up Area";
    case "PLOT":
      return "Plot Area";
  }
}

const PROHIBITED_PATTERNS: Array<{ regex: RegExp; reason: string }> = [
  { regex: /\b(no\s+bachelors|bachelors\s+(not\s+allowed|prohibited)|only\s+married\s+couples)\b/i, reason: "Occupancy / marital status restriction" },
  { regex: /\b(only\s+(hindus?|muslims?|christians?|sikhs?|jains?)|no\s+(muslims?|hindus?|christians?))\b/i, reason: "Religious restriction" },
  { regex: /\b(upper\s+caste\s+only|brahmin\s+only|specific\s+caste)\b/i, reason: "Caste or community restriction" },
  { regex: /\b(no\s+children\s+allowed|adults\s+only\s+building)\b/i, reason: "Familial status restriction" },
];

/**
 * Client-side pre-check mirroring FairHousingGuard in .NET (TRUST-05).
 */
export function evaluateFairHousingCopy(title: string, description: string): { allowed: boolean; reasons: string[] } {
  const text = `${title}\n${description}`;
  const reasons = PROHIBITED_PATTERNS.filter((p) => p.regex.test(text)).map((p) => p.reason);
  return { allowed: reasons.length === 0, reasons };
}
