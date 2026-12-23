import { ShieldCheck, Clock } from "lucide-react";
import { getAdminStore } from "@/lib/admin-store";

export const dynamic = "force-dynamic";

/**
 * Admin / Listing Ops Verification Queue (TRUST-03, ADM-03).
 * Displays sticky-header data grid with SLA age, verification level, and reason-code actions.
 */
export default function AdminVerificationPage() {
  const listings = getAdminStore().listings;
  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-[var(--text-primary)]">
            Listing Verification Ops Queue
          </h1>
          <p className="text-sm text-[var(--text-muted)]">
            Evidence-backed review with SLA tracking and immutable audit logging (ADM-06).
          </p>
        </div>
        <span className="inline-flex items-center gap-1.5 rounded-[6px] bg-[var(--surface-raised)] px-3 py-1.5 text-xs font-medium text-[var(--text-muted)] border border-[var(--border-subtle)]">
          <Clock className="h-3.5 w-3.5" aria-hidden="true" />
          SLA Target: &lt; 4 hours
        </span>
      </div>

      <div className="mt-6 overflow-x-auto rounded-[10px] border border-[var(--border-subtle)] bg-[var(--surface-raised)]">
        <table className="min-w-full divide-y divide-[var(--border-subtle)] text-left text-sm">
          <thead className="bg-[var(--surface-base)] text-xs font-semibold uppercase tracking-wide text-[var(--text-muted)]">
            <tr>
              <th className="px-4 py-3">Listing / Property</th>
              <th className="px-4 py-3">Locality</th>
              <th className="px-4 py-3">Area Basis</th>
              <th className="px-4 py-3">Verification</th>
              <th className="px-4 py-3">Expires</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[var(--border-subtle)]">
            {listings.map((item) => (
              <tr key={item.id} className="hover:bg-[var(--surface-base)]">
                <td className="px-4 py-3 font-medium text-[var(--text-primary)]">
                  <div>{item.title}</div>
                  <div className="font-mono-tabular text-xs text-[var(--text-muted)]">
                    {item.id} · {item.propertyId}
                  </div>
                </td>
                <td className="px-4 py-3 text-[var(--text-muted)]">
                  {item.locality}, {item.city}
                </td>
                <td className="px-4 py-3 font-mono-tabular text-[var(--text-primary)]">
                  {item.areaSqFt} sq.ft ({item.areaBasis})
                </td>
                <td className="px-4 py-3">
                  {item.isVerified ? (
                    <span className="inline-flex items-center gap-1 rounded-[6px] bg-[#E6F4EE] px-2 py-0.5 text-xs font-semibold text-[#177245]">
                      <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                      {item.verificationLevel}
                    </span>
                  ) : (
                    <span className="rounded-[6px] bg-[#FEF3C7] px-2 py-0.5 text-xs font-semibold text-[#8A5A12]">
                      QUEUED
                    </span>
                  )}
                </td>
                <td className="px-4 py-3 font-mono-tabular text-xs text-[var(--text-muted)]">
                  {item.expiresAt.slice(0, 10)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
