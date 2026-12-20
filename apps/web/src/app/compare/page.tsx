import { formatAreaBasisLabel, formatListingPrice } from "@/lib/domain";
import { SEED_LISTINGS } from "@/lib/seed-data";

/**
 * Side-by-Side Property Compare Matrix (MKT-06, <=4 properties, identical area-basis clarity).
 */
export default function ComparePage() {
  const compared = SEED_LISTINGS.slice(0, 3);

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <h1 className="font-display text-2xl font-bold text-[var(--text-primary)]">
        Compare Properties (Up to 4)
      </h1>
      <p className="text-sm text-[var(--text-muted)]">
        Price-per-sq.ft comparisons always display exact area basis (§5.4 — never mix carpet with super built-up).
      </p>

      <div className="mt-6 overflow-x-auto rounded-[10px] border border-[var(--border-subtle)] bg-[var(--surface-raised)]">
        <table className="min-w-full divide-y divide-[var(--border-subtle)] text-left text-sm">
          <thead className="bg-[var(--surface-base)]">
            <tr>
              <th className="px-4 py-3 font-semibold text-[var(--text-muted)]">Attribute</th>
              {compared.map((c) => (
                <th key={c.id} className="px-4 py-3 font-display font-semibold text-[var(--text-primary)]">
                  {c.locality} ({c.intent})
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-[var(--border-subtle)]">
            <tr>
              <td className="px-4 py-3 text-[var(--text-muted)]">Price</td>
              {compared.map((c) => (
                <td key={c.id} className="px-4 py-3 font-mono-tabular font-bold text-[var(--text-primary)]">
                  {formatListingPrice(c.priceAmount, c.currencyCode, c.priceBasis)}
                </td>
              ))}
            </tr>
            <tr>
              <td className="px-4 py-3 text-[var(--text-muted)]">Area &amp; Basis</td>
              {compared.map((c) => (
                <td key={c.id} className="px-4 py-3 font-mono-tabular text-[var(--text-primary)]">
                  {c.areaSqFt.toLocaleString("en-IN")} sq.ft · {formatAreaBasisLabel(c.areaBasis)}
                </td>
              ))}
            </tr>
            <tr>
              <td className="px-4 py-3 text-[var(--text-muted)]">Verification</td>
              {compared.map((c) => (
                <td key={c.id} className="px-4 py-3 text-[var(--text-primary)]">
                  {c.isVerified ? c.verificationLevel : "Unverified"}
                </td>
              ))}
            </tr>
            <tr>
              <td className="px-4 py-3 text-[var(--text-muted)]">Brokerage</td>
              {compared.map((c) => (
                <td key={c.id} className="px-4 py-3 text-[var(--text-muted)]">
                  {c.chargesBreakdown.brokerageTerms}
                </td>
              ))}
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  );
}
