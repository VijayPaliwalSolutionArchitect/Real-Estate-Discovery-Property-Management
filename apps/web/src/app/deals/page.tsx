"use client";

import { useState } from "react";
import { Calculator, Handshake, ShieldCheck } from "lucide-react";

/**
 * Deals, Mortgage Affordability & Screening Console (DEAL-01, FIN-01, TNT-01..04).
 */
export default function DealsAndFinancePage() {
  const [principal, setPrincipal] = useState(15_000_000);
  const [rate, setRate] = useState(8.5);
  const [years, setYears] = useState(20);

  const monthlyRate = rate / 12 / 100;
  const months = years * 12;
  const factor = Math.pow(1 + monthlyRate, months);
  const emi = monthlyRate > 0 ? Math.round((principal * monthlyRate * factor) / (factor - 1)) : Math.round(principal / months);

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <div>
        <h1 className="font-display text-2xl font-bold text-[var(--text-primary)]">
          Deals, Mortgage &amp; Tenant Screening
        </h1>
        <p className="text-sm text-[var(--text-muted)]">
          Offer audit trail, indicative EMI affordability, and consent-gated KYC (no raw Aadhaar).
        </p>
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        {/* Indicative EMI Calculator (FIN-01) */}
        <section className="rounded-[12px] border border-[var(--border-subtle)] bg-[var(--surface-raised)] p-6">
          <div className="flex items-center gap-2 font-display text-base font-semibold text-[var(--text-primary)]">
            <Calculator className="h-4 w-4 text-[var(--brand-primary)]" aria-hidden="true" />
            Indicative EMI &amp; Affordability (FIN-01)
          </div>

          <div className="mt-4 space-y-4">
            <div>
              <label htmlFor="emi-principal" className="block text-xs font-medium text-[var(--text-muted)]">
                Loan Principal (INR)
              </label>
              <input
                id="emi-principal"
                type="number"
                value={principal}
                onChange={(e) => setPrincipal(Math.max(100000, Number(e.target.value)))}
                className="mt-1 h-10 w-full rounded-[6px] border border-[var(--border-subtle)] bg-[var(--surface-base)] px-3 font-mono-tabular text-sm text-[var(--text-primary)]"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label htmlFor="emi-rate" className="block text-xs font-medium text-[var(--text-muted)]">
                  Interest Rate (% p.a.)
                </label>
                <input
                  id="emi-rate"
                  type="number"
                  step="0.1"
                  value={rate}
                  onChange={(e) => setRate(Math.max(1, Number(e.target.value)))}
                  className="mt-1 h-10 w-full rounded-[6px] border border-[var(--border-subtle)] bg-[var(--surface-base)] px-3 font-mono-tabular text-sm text-[var(--text-primary)]"
                />
              </div>
              <div>
                <label htmlFor="emi-years" className="block text-xs font-medium text-[var(--text-muted)]">
                  Tenure (Years)
                </label>
                <input
                  id="emi-years"
                  type="number"
                  value={years}
                  onChange={(e) => setYears(Math.max(1, Math.min(30, Number(e.target.value))))}
                  className="mt-1 h-10 w-full rounded-[6px] border border-[var(--border-subtle)] bg-[var(--surface-base)] px-3 font-mono-tabular text-sm text-[var(--text-primary)]"
                />
              </div>
            </div>

            <div className="rounded-[8px] bg-[var(--surface-base)] p-4">
              <div className="text-xs text-[var(--text-muted)]">Estimated Monthly EMI</div>
              <div className="mt-1 font-mono-tabular text-2xl font-bold text-[var(--brand-primary)]">
                ₹{emi.toLocaleString("en-IN")}/mo
              </div>
              <p className="mt-1 text-[11px] text-[var(--text-muted)]">
                Indicative calculation only; not a binding lender offer (FIN-01).
              </p>
            </div>
          </div>
        </section>

        {/* Active Offers & Screening Guardrails */}
        <section className="space-y-4 rounded-[12px] border border-[var(--border-subtle)] bg-[var(--surface-raised)] p-6">
          <div className="flex items-center gap-2 font-display text-base font-semibold text-[var(--text-primary)]">
            <Handshake className="h-4 w-4 text-[var(--accent-teal)]" aria-hidden="true" />
            Offers &amp; Screening Compliance (DEAL-01, TNT-03)
          </div>
          <div className="rounded-[8px] border border-[var(--border-subtle)] bg-[var(--surface-base)] p-4 text-sm">
            <div className="flex items-center justify-between">
              <span className="font-medium text-[var(--text-primary)]">Koramangala 3 BHK (lst-1002)</span>
              <span className="rounded-[6px] bg-[#E6F4EE] px-2 py-0.5 text-xs font-semibold text-[#177245]">
                COUNTERED
              </span>
            </div>
            <div className="mt-1 font-mono-tabular text-xs text-[var(--text-muted)]">
              Offer: ₹2.08 Cr · Due-diligence checklist: Title + EC + Society NOC
            </div>
          </div>

          <div className="flex items-start gap-2.5 rounded-[8px] bg-[var(--surface-base)] p-4 text-xs text-[var(--text-muted)]">
            <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[var(--accent-teal)]" aria-hidden="true" />
            <span>
              Tenant screening is assistive-only (no protected-attribute inputs), requires written
              consent, rejects raw Aadhaar numbers (CMP-06), and automatically emits an
              adverse-action notice on decline.
            </span>
          </div>
        </section>
      </div>
    </div>
  );
}
