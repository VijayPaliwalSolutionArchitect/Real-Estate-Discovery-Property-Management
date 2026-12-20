import { Users, KeyRound, ShieldCheck } from "lucide-react";

const SAMPLE_PASSES = [
  { id: "vp-101", unit: "Tower A · 402", visitor: "Rohan Verma (Delivery)", code: "482910", status: "ACTIVE" },
  { id: "vp-102", unit: "Tower B · 901", visitor: "Ananya Iyer (Guest)", code: "739104", status: "ACTIVE" },
];

/**
 * Phase 4 Society / HOA & Gate Access Portal (SOC-01..06, FAC-01..04).
 */
export default function SocietyPortalPage() {
  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <div>
        <h1 className="font-display text-2xl font-bold text-[var(--text-primary)]">
          Society / HOA &amp; Gate Access (Phase 4)
        </h1>
        <p className="text-sm text-[var(--text-muted)]">
          Pre-approved visitor OTP passes, segregated trust deposits, and association notices.
        </p>
      </div>

      <div className="mt-6 grid gap-5 sm:grid-cols-2">
        <section className="rounded-[10px] border border-[var(--border-subtle)] bg-[var(--surface-raised)] p-5">
          <div className="flex items-center gap-2 font-display text-base font-semibold text-[var(--text-primary)]">
            <KeyRound className="h-4 w-4 text-[var(--brand-primary)]" aria-hidden="true" />
            Active Visitor Passes (FAC-02)
          </div>
          <ul className="mt-4 space-y-3">
            {SAMPLE_PASSES.map((p) => (
              <li
                key={p.id}
                className="flex items-center justify-between rounded-[8px] border border-[var(--border-subtle)] bg-[var(--surface-base)] px-4 py-3 text-sm"
              >
                <div>
                  <div className="font-medium text-[var(--text-primary)]">{p.visitor}</div>
                  <div className="text-xs text-[var(--text-muted)]">{p.unit}</div>
                </div>
                <div className="text-right">
                  <div className="font-mono-tabular text-base font-bold text-[var(--brand-primary)]">
                    OTP {p.code}
                  </div>
                  <div className="text-[11px] font-semibold text-[var(--state-success)]">{p.status}</div>
                </div>
              </li>
            ))}
          </ul>
        </section>

        <section className="rounded-[10px] border border-[var(--border-subtle)] bg-[var(--surface-raised)] p-5">
          <div className="flex items-center gap-2 font-display text-base font-semibold text-[var(--text-primary)]">
            <ShieldCheck className="h-4 w-4 text-[var(--accent-teal)]" aria-hidden="true" />
            Segregated Trust &amp; Deposit Protection (DEP-01)
          </div>
          <p className="mt-3 text-sm text-[var(--text-muted)]">
            All tenant security deposits and association sinking funds are routed exclusively to
            segregated <code className="font-mono-tabular">TRUST_CLIENT</code> accounts. Operating
            account commingling is blocked at both API and domain levels.
          </p>
          <div className="mt-4 flex items-center gap-2 rounded-[8px] bg-[var(--surface-base)] p-3 text-xs text-[var(--text-primary)]">
            <Users className="h-4 w-4 text-[var(--brand-primary)]" aria-hidden="true" />
            <span>Resident directory is privacy-gated &amp; opt-in (SOC-04).</span>
          </div>
        </section>
      </div>
    </div>
  );
}
