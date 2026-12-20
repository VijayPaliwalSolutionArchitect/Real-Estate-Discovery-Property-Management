import { FileText, Wrench, IndianRupee, CheckCircle2 } from "lucide-react";

const SAMPLE_LEASES = [
  {
    id: "lse-201",
    unit: "Indiranagar 2 BHK (prop-501)",
    tenant: "Aarav Sharma",
    rent: 44000,
    status: "ACTIVE",
    nextDue: "2027-01-05",
    ledgerStatus: "PAID",
  },
  {
    id: "lse-202",
    unit: "MG Road Office Suite (prop-503)",
    tenant: "Kinetix Labs Pvt Ltd",
    rent: 195000,
    status: "ACTIVE",
    nextDue: "2027-01-05",
    ledgerStatus: "ISSUED",
  },
];

const SAMPLE_TICKETS = [
  {
    id: "mnt-301",
    unit: "Indiranagar 2 BHK",
    summary: "Kitchen sink trap minor leak",
    priority: "MEDIUM",
    vendor: "QuickFix Plumbing (COI Valid)",
    sla: "18h remaining",
  },
];

/**
 * Phase 2 PMS Console (§7.2): Leases, Double-Entry Rent Ledger, and Maintenance SLA Board.
 */
export default function PmsConsolePage() {
  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <div>
        <h1 className="font-display text-2xl font-bold text-[var(--text-primary)]">
          Property Management Console (Phase 2)
        </h1>
        <p className="text-sm text-[var(--text-muted)]">
          Idempotent rent runs, double-entry ledger, and fail-closed vendor COI maintenance dispatch.
        </p>
      </div>

      {/* KPI Strip */}
      <div className="mt-6 grid gap-4 sm:grid-cols-3">
        <div className="rounded-[10px] border border-[var(--border-subtle)] bg-[var(--surface-raised)] p-5">
          <div className="flex items-center gap-2 text-xs font-medium text-[var(--text-muted)]">
            <FileText className="h-4 w-4 text-[var(--brand-primary)]" aria-hidden="true" />
            Active Leases
          </div>
          <div className="mt-2 font-mono-tabular text-2xl font-bold text-[var(--text-primary)]">
            {SAMPLE_LEASES.length}
          </div>
        </div>
        <div className="rounded-[10px] border border-[var(--border-subtle)] bg-[var(--surface-raised)] p-5">
          <div className="flex items-center gap-2 text-xs font-medium text-[var(--text-muted)]">
            <IndianRupee className="h-4 w-4 text-[var(--accent-teal)]" aria-hidden="true" />
            Monthly Rent Roll
          </div>
          <div className="mt-2 font-mono-tabular text-2xl font-bold text-[var(--text-primary)]">
            ₹2,39,000
          </div>
        </div>
        <div className="rounded-[10px] border border-[var(--border-subtle)] bg-[var(--surface-raised)] p-5">
          <div className="flex items-center gap-2 text-xs font-medium text-[var(--text-muted)]">
            <Wrench className="h-4 w-4 text-[var(--state-warn)]" aria-hidden="true" />
            Open Maintenance Tickets
          </div>
          <div className="mt-2 font-mono-tabular text-2xl font-bold text-[var(--text-primary)]">
            {SAMPLE_TICKETS.length}
          </div>
        </div>
      </div>

      {/* Leases & Rent Ledger */}
      <section className="mt-8 rounded-[10px] border border-[var(--border-subtle)] bg-[var(--surface-raised)] p-5">
        <h2 className="font-display text-base font-semibold text-[var(--text-primary)]">
          Active Leases &amp; Rent Ledger
        </h2>
        <div className="mt-4 overflow-x-auto">
          <table className="min-w-full divide-y divide-[var(--border-subtle)] text-left text-sm">
            <thead className="text-xs font-semibold uppercase text-[var(--text-muted)]">
              <tr>
                <th className="py-2.5 pr-4">Unit</th>
                <th className="py-2.5 pr-4">Tenant</th>
                <th className="py-2.5 pr-4">Monthly Rent</th>
                <th className="py-2.5 pr-4">Next Due</th>
                <th className="py-2.5">Invoice Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-subtle)]">
              {SAMPLE_LEASES.map((l) => (
                <tr key={l.id}>
                  <td className="py-3 pr-4 font-medium text-[var(--text-primary)]">{l.unit}</td>
                  <td className="py-3 pr-4 text-[var(--text-muted)]">{l.tenant}</td>
                  <td className="py-3 pr-4 font-mono-tabular text-[var(--text-primary)]">
                    ₹{l.rent.toLocaleString("en-IN")}
                  </td>
                  <td className="py-3 pr-4 font-mono-tabular text-xs text-[var(--text-muted)]">
                    {l.nextDue}
                  </td>
                  <td className="py-3">
                    <span className="inline-flex items-center gap-1 rounded-[6px] bg-[#E6F4EE] px-2 py-0.5 text-xs font-semibold text-[#177245]">
                      <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
                      {l.ledgerStatus}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Maintenance SLA Board */}
      <section className="mt-6 rounded-[10px] border border-[var(--border-subtle)] bg-[var(--surface-raised)] p-5">
        <h2 className="font-display text-base font-semibold text-[var(--text-primary)]">
          Maintenance SLA Queue
        </h2>
        <div className="mt-3 space-y-3">
          {SAMPLE_TICKETS.map((t) => (
            <div
              key={t.id}
              className="flex flex-wrap items-center justify-between gap-3 rounded-[8px] border border-[var(--border-subtle)] bg-[var(--surface-base)] p-3.5 text-sm"
            >
              <div>
                <div className="font-medium text-[var(--text-primary)]">
                  {t.unit} — {t.summary}
                </div>
                <div className="text-xs text-[var(--text-muted)]">{t.vendor}</div>
              </div>
              <div className="flex items-center gap-2 text-xs">
                <span className="rounded-[6px] bg-[var(--surface-raised)] px-2 py-0.5 font-semibold text-[var(--text-primary)]">
                  {t.priority}
                </span>
                <span className="font-mono-tabular text-[var(--state-warn)]">{t.sla}</span>
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
