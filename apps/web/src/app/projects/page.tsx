import { Building, ShieldCheck } from "lucide-react";

const SAMPLE_PROJECTS = [
  {
    id: "prj-01",
    name: "Verdant Enclave — Whitefield",
    reraId: "PRM/KA/RERA/1251/446/PR/202612",
    possession: "Dec 2027",
    availableUnits: 14,
    baseRate: 10500,
  },
];

/**
 * Developer Projects & Unit Inventory (PRJ-01..04).
 */
export default function ProjectsPage() {
  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <h1 className="font-display text-2xl font-bold text-[var(--text-primary)]">
        RERA-Registered Developer Projects
      </h1>
      <p className="text-sm text-[var(--text-muted)]">
        Versioned price sheets, carpet-area quotes, and DB-enforced single-allotment per unit.
      </p>

      <div className="mt-6 grid gap-5 sm:grid-cols-2">
        {SAMPLE_PROJECTS.map((p) => (
          <div
            key={p.id}
            className="rounded-[12px] border border-[var(--border-subtle)] bg-[var(--surface-raised)] p-6"
          >
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--accent-teal)]">
                <ShieldCheck className="h-4 w-4" aria-hidden="true" />
                {p.reraId}
              </span>
              <span className="text-xs text-[var(--text-muted)]">Possession: {p.possession}</span>
            </div>
            <h2 className="mt-3 flex items-center gap-2 font-display text-lg font-bold text-[var(--text-primary)]">
              <Building className="h-5 w-5 text-[var(--brand-primary)]" aria-hidden="true" />
              {p.name}
            </h2>
            <div className="mt-4 flex items-center justify-between border-t border-[var(--border-subtle)] pt-4 text-sm">
              <span className="font-mono-tabular font-semibold text-[var(--text-primary)]">
                Base: ₹{p.baseRate.toLocaleString("en-IN")}/sq.ft (Carpet)
              </span>
              <span className="text-xs text-[var(--text-muted)]">{p.availableUnits} units available</span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
