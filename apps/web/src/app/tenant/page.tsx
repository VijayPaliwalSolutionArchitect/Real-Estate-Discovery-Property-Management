"use client";

import { useState } from "react";
import {
  FileText,
  IndianRupee,
  Wrench,
  Bell,
  CheckCircle2,
  ShieldCheck,
  Download,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

/**
 * Dedicated Tenant Portal (§3, §4.2, §7.2):
 * - Active Lease summary + Trust Deposit badge
 * - Pay Monthly Rent in 2 taps + Instant Receipt
 * - Maintenance Ticket intake with consent-to-enter
 * - Society Notices
 */
export default function TenantPortalPage() {
  const [paid, setPaid] = useState(false);
  const [autopay, setAutopay] = useState(true);
  const [category, setCategory] = useState("Plumbing");
  const [priority, setPriority] = useState("MEDIUM");
  const [summary, setSummary] = useState("");
  const [consent, setConsent] = useState(true);
  const [tickets, setTickets] = useState([
    { id: "mnt-301", category: "Plumbing", summary: "Kitchen sink trap minor leak", status: "IN_PROGRESS" },
  ]);

  function handleTicketSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!summary.trim()) return;
    setTickets((prev) => [
      { id: `mnt-${Date.now().toString().slice(-3)}`, category, summary: summary.trim(), status: "OPEN" },
      ...prev,
    ]);
    setSummary("");
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-[var(--text-primary)]">
            Tenant Portal
          </h1>
          <p className="text-sm text-[var(--text-muted)]">
            Manage your active lease, pay monthly rent, track maintenance, and view society notices.
          </p>
        </div>
        <Badge variant="verified">
          <ShieldCheck className="size-3.5" aria-hidden="true" />
          Deposit Held in Segregated Trust A/C
        </Badge>
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-12">
        {/* Left: Today Rent Card + Active Lease */}
        <div className="space-y-6 lg:col-span-5">
          <section className="rounded-[14px] border border-[var(--border-subtle)] bg-[var(--surface-raised)] p-6">
            <div className="flex items-center justify-between">
              <span className="flex items-center gap-2 text-xs font-bold uppercase text-[var(--text-muted)]">
                <IndianRupee className="size-4 text-[var(--brand-primary)]" />
                January 2027 Rent Invoice
              </span>
              <Badge variant={paid ? "verified" : "warning"}>{paid ? "PAID" : "DUE IN 5 DAYS"}</Badge>
            </div>
            <div className="mt-3 font-mono-tabular text-3xl font-extrabold text-[var(--text-primary)]">
              ₹47,500
            </div>
            <p className="mt-1 text-xs text-[var(--text-muted)]">
              Includes ₹44,000 base rent + ₹3,500 society maintenance (INV-202701-501).
            </p>

            <div className="mt-4 flex items-center justify-between rounded-[8px] bg-[var(--surface-base)] px-3 py-2 text-xs">
              <span className="font-medium text-[var(--text-primary)]">UPI Autopay / eNACH Mandate</span>
              <button
                type="button"
                role="switch"
                aria-checked={autopay}
                onClick={() => setAutopay((v) => !v)}
                className={`cursor-pointer rounded-[999px] px-2.5 py-0.5 font-bold ${autopay ? "tone-success" : "border border-[var(--border-subtle)] bg-[var(--surface-raised)] text-[var(--text-muted)]"}`}
              >
                {autopay ? "ON" : "OFF"}
              </button>
            </div>

            {!paid ? (
              <Button onClick={() => setPaid(true)} className="mt-4 w-full" size="lg">
                Pay ₹47,500 Now (UPI / Card)
              </Button>
            ) : (
              <div className="mt-4 flex items-center justify-between rounded-[10px] tone-success p-3 text-xs font-semibold">
                <span className="flex items-center gap-1.5">
                  <CheckCircle2 className="size-4" /> Payment Recorded · Ledger Balanced
                </span>
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="inline-flex cursor-pointer items-center gap-1 underline"
                >
                  <Download className="size-3.5" /> Receipt
                </button>
              </div>
            )}
          </section>

          <section className="rounded-[14px] border border-[var(--border-subtle)] bg-[var(--surface-raised)] p-6">
            <h2 className="flex items-center gap-2 font-display text-base font-bold text-[var(--text-primary)]">
              <FileText className="size-4 text-[var(--accent-teal)]" />
              Active Lease Agreement
            </h2>
            <dl className="mt-4 divide-y divide-[var(--border-subtle)] text-xs">
              <div className="flex justify-between py-2">
                <dt className="text-[var(--text-muted)]">Property</dt>
                <dd className="font-semibold text-[var(--text-primary)]">Indiranagar 2 BHK (prop-501)</dd>
              </div>
              <div className="flex justify-between py-2">
                <dt className="text-[var(--text-muted)]">Term</dt>
                <dd className="font-mono-tabular text-[var(--text-primary)]">01 Apr 2026 – 31 Mar 2027</dd>
              </div>
              <div className="flex justify-between py-2">
                <dt className="text-[var(--text-muted)]">Security Deposit</dt>
                <dd className="font-mono-tabular font-semibold text-[var(--text-primary)]">₹2,20,000 (Trust Held)</dd>
              </div>
              <div className="flex justify-between py-2">
                <dt className="text-[var(--text-muted)]">Notice Period / Lock-in</dt>
                <dd className="text-[var(--text-primary)]">30 Days / 6 Months</dd>
              </div>
            </dl>
          </section>
        </div>

        {/* Right: Maintenance Intake + Notices */}
        <div className="space-y-6 lg:col-span-7">
          <section className="rounded-[14px] border border-[var(--border-subtle)] bg-[var(--surface-raised)] p-6">
            <h2 className="flex items-center gap-2 font-display text-base font-bold text-[var(--text-primary)]">
              <Wrench className="size-4 text-[var(--state-warn)]" />
              Submit Maintenance Request
            </h2>
            <form onSubmit={handleTicketSubmit} className="mt-4 grid gap-3 sm:grid-cols-2">
              <select
                aria-label="Issue category"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="h-10 rounded-[8px] border border-[var(--border-subtle)] bg-[var(--surface-base)] px-3 text-sm text-[var(--text-primary)]"
              >
                <option>Plumbing</option>
                <option>Electrical</option>
                <option>HVAC</option>
                <option>Appliance</option>
              </select>
              <select
                aria-label="Priority"
                value={priority}
                onChange={(e) => setPriority(e.target.value)}
                className="h-10 rounded-[8px] border border-[var(--border-subtle)] bg-[var(--surface-base)] px-3 text-sm text-[var(--text-primary)]"
              >
                <option value="LOW">Low Priority</option>
                <option value="MEDIUM">Medium Priority</option>
                <option value="HIGH">High Priority</option>
                <option value="EMERGENCY">24x7 Emergency</option>
              </select>
              <input
                type="text"
                required
                value={summary}
                onChange={(e) => setSummary(e.target.value)}
                placeholder="Describe the issue (e.g. Bathroom tap dripping)..."
                className="h-10 rounded-[8px] border border-[var(--border-subtle)] bg-[var(--surface-base)] px-3 text-sm text-[var(--text-primary)] sm:col-span-2"
              />
              <label className="flex items-center gap-2 text-xs text-[var(--text-muted)] sm:col-span-2">
                <input type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)} className="size-4 rounded" />
                <span>Grant technician consent to enter with 24h notice (MNT-01)</span>
              </label>
              <Button type="submit" className="sm:col-span-2">Create Maintenance Ticket</Button>
            </form>

            <div className="mt-5 space-y-2.5">
              {tickets.map((t) => (
                <div key={t.id} className="flex items-center justify-between rounded-[8px] border border-[var(--border-subtle)] bg-[var(--surface-base)] px-3.5 py-2.5 text-xs">
                  <div>
                    <span className="font-bold text-[var(--text-primary)]">{t.category}:</span>{" "}
                    <span className="text-[var(--text-muted)]">{t.summary}</span>
                  </div>
                  <Badge variant={t.status === "OPEN" ? "warning" : "brand"}>{t.status}</Badge>
                </div>
              ))}
            </div>
          </section>

          <section className="rounded-[14px] border border-[var(--border-subtle)] bg-[var(--surface-raised)] p-6">
            <h2 className="flex items-center gap-2 font-display text-base font-bold text-[var(--text-primary)]">
              <Bell className="size-4 text-[var(--brand-primary)]" />
              Society &amp; Building Notices
            </h2>
            <ul className="mt-3 space-y-2 text-xs text-[var(--text-muted)]">
              <li className="rounded-[8px] bg-[var(--surface-base)] p-3">
                <span className="font-semibold text-[var(--text-primary)]">Preventive Lift AMC:</span> Tower A lift inspection scheduled Saturday 10:00 AM – 11:30 AM.
              </li>
              <li className="rounded-[8px] bg-[var(--surface-base)] p-3">
                <span className="font-semibold text-[var(--text-primary)]">Water Tank Cleaning:</span> Overhead tank sanitization complete; lab report uploaded to Society Vault.
              </li>
            </ul>
          </section>
        </div>
      </div>
    </div>
  );
}
