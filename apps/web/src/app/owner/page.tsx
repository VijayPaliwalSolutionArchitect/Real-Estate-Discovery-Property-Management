import { TrendingUp, FileCheck2, Landmark, ShieldCheck } from "lucide-react";

const OWNER_STATEMENTS = [
  { id: "stmt-dec", period: "Dec 2026", gross: 239000, fee: 19120, tds: 0, net: 219880, status: "APPROVED" },
  { id: "stmt-nov", period: "Nov 2026", gross: 239000, fee: 19120, tds: 0, net: 219880, status: "SETTLED" },
];

/**
 * Owner Portal & Payouts Console (OWN-01..04, INS-01..03, ACC-02..03).
 */
export default function OwnerPortalPage() {
  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <div>
        <h1 className="font-display text-2xl font-bold text-[var(--text-primary)]">
          Owner Portal, Statements &amp; Payouts
        </h1>
        <p className="text-sm text-[var(--text-muted)]">
          Net yield summary, dual-approved payout runs, depreciation-adjusted inspections, and TDS/GST packs.
        </p>
      </div>

      <div className="mt-6 grid gap-4 sm:grid-cols-3">
        <div className="rounded-[10px] border border-[var(--border-subtle)] bg-[var(--surface-raised)] p-5">
          <div className="flex items-center gap-2 text-xs text-[var(--text-muted)]">
            <TrendingUp className="h-4 w-4 text-[var(--accent-teal)]" aria-hidden="true" />
            Portfolio Occupancy
          </div>
          <div className="mt-2 font-mono-tabular text-2xl font-bold text-[var(--text-primary)]">100%</div>
        </div>
        <div className="rounded-[10px] border border-[var(--border-subtle)] bg-[var(--surface-raised)] p-5">
          <div className="flex items-center gap-2 text-xs text-[var(--text-muted)]">
            <Landmark className="h-4 w-4 text-[var(--brand-primary)]" aria-hidden="true" />
            Latest Net Payout
          </div>
          <div className="mt-2 font-mono-tabular text-2xl font-bold text-[var(--text-primary)]">₹2,19,880</div>
        </div>
        <div className="rounded-[10px] border border-[var(--border-subtle)] bg-[var(--surface-raised)] p-5">
          <div className="flex items-center gap-2 text-xs text-[var(--text-muted)]">
            <FileCheck2 className="h-4 w-4 text-[var(--state-warn)]" aria-hidden="true" />
            Dual-Approval Gate
          </div>
          <div className="mt-2 text-sm font-semibold text-[var(--text-primary)]">Enforced (ADM-02)</div>
        </div>
      </div>

      <section className="mt-8 rounded-[10px] border border-[var(--border-subtle)] bg-[var(--surface-raised)] p-5">
        <h2 className="font-display text-base font-semibold text-[var(--text-primary)]">
          Monthly Owner Statements (OWN-02)
        </h2>
        <div className="mt-4 overflow-x-auto">
          <table className="min-w-full divide-y divide-[var(--border-subtle)] text-left text-sm">
            <thead className="text-xs font-semibold uppercase text-[var(--text-muted)]">
              <tr>
                <th className="py-2.5 pr-4">Period</th>
                <th className="py-2.5 pr-4">Gross Rent</th>
                <th className="py-2.5 pr-4">Mgmt Fee (8%)</th>
                <th className="py-2.5 pr-4">TDS</th>
                <th className="py-2.5 pr-4">Net Payout</th>
                <th className="py-2.5">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-subtle)]">
              {OWNER_STATEMENTS.map((s) => (
                <tr key={s.id}>
                  <td className="py-3 pr-4 font-medium text-[var(--text-primary)]">{s.period}</td>
                  <td className="py-3 pr-4 font-mono-tabular">₹{s.gross.toLocaleString("en-IN")}</td>
                  <td className="py-3 pr-4 font-mono-tabular">₹{s.fee.toLocaleString("en-IN")}</td>
                  <td className="py-3 pr-4 font-mono-tabular">₹{s.tds.toLocaleString("en-IN")}</td>
                  <td className="py-3 pr-4 font-mono-tabular font-semibold">₹{s.net.toLocaleString("en-IN")}</td>
                  <td className="py-3">
                    <span className="inline-flex items-center gap-1 rounded-[6px] bg-[#E6F4EE] px-2 py-0.5 text-xs font-semibold text-[#177245]">
                      <ShieldCheck className="h-3 w-3" aria-hidden="true" />
                      {s.status}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
