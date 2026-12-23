"use client";

import { useState } from "react";
import { FileText, Wrench, IndianRupee, CheckCircle2, ClipboardCheck } from "lucide-react";

const SAMPLE_LEASES = [
  { id: "lse-201", unit: "Indiranagar 2 BHK (prop-501)", tenant: "Aarav Sharma", rent: 44000, nextDue: "2027-01-05", ledgerStatus: "PAID" },
  { id: "lse-202", unit: "MG Road Office Suite (prop-503)", tenant: "Kinetix Labs Pvt Ltd", rent: 195000, nextDue: "2027-01-05", ledgerStatus: "ISSUED" },
];

type TicketStage = "OPEN" | "ASSIGNED" | "IN_PROGRESS" | "RESOLVED";

interface PmsTicket {
  id: string;
  unit: string;
  summary: string;
  priority: string;
  vendor: string;
  stage: TicketStage;
}

const INITIAL_TICKETS: PmsTicket[] = [
  { id: "mnt-301", unit: "Indiranagar 2 BHK", summary: "Kitchen sink trap minor leak", priority: "MEDIUM", vendor: "QuickFix Plumbing (COI Valid)", stage: "IN_PROGRESS" },
  { id: "mnt-302", unit: "MG Road Office", summary: "HVAC thermostat calibration", priority: "HIGH", vendor: "CoolAir Services (COI Valid)", stage: "ASSIGNED" },
  { id: "mnt-303", unit: "Koramangala 3 BHK", summary: "Balcony smart-lock battery swap", priority: "LOW", vendor: "Unassigned", stage: "OPEN" },
];

/**
 * Phase 2/3 PMS Console (§4.2, §7.2):
 * Leases, Double-Entry Rent Ledger, Interactive Maintenance Kanban, and Inspection Checklist.
 */
export default function PmsConsolePage() {
  const [tickets, setTickets] = useState<PmsTicket[]>(INITIAL_TICKETS);

  function advanceTicket(id: string) {
    const order: TicketStage[] = ["OPEN", "ASSIGNED", "IN_PROGRESS", "RESOLVED"];
    setTickets((prev) =>
      prev.map((t) => {
        if (t.id !== id) return t;
        const idx = order.indexOf(t.stage);
        return idx < order.length - 1 ? { ...t, stage: order[idx + 1] } : t;
      })
    );
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <div>
        <h1 className="font-display text-2xl font-bold text-[var(--text-primary)]">
          Property Management Console (PMS)
        </h1>
        <p className="text-sm text-[var(--text-muted)]">
          Idempotent rent runs, double-entry ledger, Maintenance Work-Order Kanban, and Inspection checklists.
        </p>
      </div>

      {/* KPI Strip */}
      <div className="mt-6 grid gap-4 sm:grid-cols-3">
        <div className="rounded-[10px] border border-[var(--border-subtle)] bg-[var(--surface-raised)] p-5">
          <div className="flex items-center gap-2 text-xs font-medium text-[var(--text-muted)]">
            <FileText className="h-4 w-4 text-[var(--brand-primary)]" aria-hidden="true" />
            Active Leases
          </div>
          <div className="mt-2 font-mono-tabular text-2xl font-bold text-[var(--text-primary)]">{SAMPLE_LEASES.length}</div>
        </div>
        <div className="rounded-[10px] border border-[var(--border-subtle)] bg-[var(--surface-raised)] p-5">
          <div className="flex items-center gap-2 text-xs font-medium text-[var(--text-muted)]">
            <IndianRupee className="h-4 w-4 text-[var(--accent-teal)]" aria-hidden="true" />
            Monthly Rent Roll
          </div>
          <div className="mt-2 font-mono-tabular text-2xl font-bold text-[var(--text-primary)]">₹2,39,000</div>
        </div>
        <div className="rounded-[10px] border border-[var(--border-subtle)] bg-[var(--surface-raised)] p-5">
          <div className="flex items-center gap-2 text-xs font-medium text-[var(--text-muted)]">
            <Wrench className="h-4 w-4 text-[var(--state-warn)]" aria-hidden="true" />
            Work Orders
          </div>
          <div className="mt-2 font-mono-tabular text-2xl font-bold text-[var(--text-primary)]">{tickets.length}</div>
        </div>
      </div>

      {/* Leases & Rent Ledger */}
      <section className="mt-8 rounded-[10px] border border-[var(--border-subtle)] bg-[var(--surface-raised)] p-5">
        <h2 className="font-display text-base font-semibold text-[var(--text-primary)]">
          Active Leases &amp; Double-Entry Rent Ledger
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
                  <td className="py-3 pr-4 font-mono-tabular text-[var(--text-primary)]">₹{l.rent.toLocaleString("en-IN")}</td>
                  <td className="py-3 pr-4 font-mono-tabular text-xs text-[var(--text-muted)]">{l.nextDue}</td>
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

      {/* Maintenance Work-Order Kanban */}
      <section className="mt-6">
        <h2 className="mb-3 font-display text-base font-semibold text-[var(--text-primary)]">
          Maintenance Work-Order Kanban (MNT-01..04)
        </h2>
        <div className="grid gap-4 md:grid-cols-4">
          {(["OPEN", "ASSIGNED", "IN_PROGRESS", "RESOLVED"] as const).map((col) => (
            <div key={col} className="rounded-[10px] border border-[var(--border-subtle)] bg-[var(--surface-raised)] p-3.5">
              <div className="mb-3 flex items-center justify-between text-xs font-bold uppercase text-[var(--text-muted)]">
                <span>{col.replace("_", " ")}</span>
                <span className="font-mono-tabular">{tickets.filter((t) => t.stage === col).length}</span>
              </div>
              <div className="space-y-2.5">
                {tickets
                  .filter((t) => t.stage === col)
                  .map((t) => (
                    <div key={t.id} className="rounded-[8px] border border-[var(--border-subtle)] bg-[var(--surface-base)] p-3 text-xs">
                      <div className="font-bold text-[var(--text-primary)]">{t.unit}</div>
                      <div className="mt-1 text-[var(--text-muted)]">{t.summary}</div>
                      <div className="mt-2 text-[11px] font-medium text-[var(--accent-teal)]">{t.vendor}</div>
                      {col !== "RESOLVED" && (
                        <button
                          type="button"
                          onClick={() => advanceTicket(t.id)}
                          className="mt-2.5 w-full cursor-pointer rounded-[6px] bg-[var(--surface-raised)] py-1 font-semibold text-[var(--brand-primary)] hover:bg-[var(--brand-primary)] hover:text-white"
                        >
                          Move Next →
                        </button>
                      )}
                    </div>
                  ))}
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Inspection Condition Checklist Summary */}
      <section className="mt-6 rounded-[10px] border border-[var(--border-subtle)] bg-[var(--surface-raised)] p-5">
        <div className="flex items-center gap-2 font-display text-base font-semibold text-[var(--text-primary)]">
          <ClipboardCheck className="size-4 text-[var(--accent-teal)]" />
          Digital Move-In / Move-Out Inspection Checklists (INS-01..03)
        </div>
        <p className="mt-1 text-xs text-[var(--text-muted)]">
          Offline-first room-by-room scoring with timestamped photo evidence &amp; depreciation-adjusted deposit reconciliation.
        </p>
      </section>
    </div>
  );
}
