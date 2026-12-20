"use client";

import { useState } from "react";
import { ShieldAlert, CheckCircle2 } from "lucide-react";
import { evaluateFairHousingCopy, type AreaBasis, type ListingIntent } from "@/lib/domain";

/**
 * Post Property Wizard (MKT-08, LST-03, TRUST-05).
 * Enforces explicit AreaBasis and real-time Fair-Housing copy validation before submission.
 */
export default function PostPropertyPage() {
  const [intent, setIntent] = useState<ListingIntent>("RENT");
  const [areaBasis, setAreaBasis] = useState<AreaBasis>("CARPET");
  const [areaSqFt, setAreaSqFt] = useState("1150");
  const [price, setPrice] = useState("42000");
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [submitMessage, setSubmitMessage] = useState<string | null>(null);
  const [errorReasons, setErrorReasons] = useState<string[]>([]);

  const fairHousingCheck = evaluateFairHousingCopy(title, description);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSubmitMessage(null);
    setErrorReasons([]);

    if (!fairHousingCheck.allowed) {
      setErrorReasons(fairHousingCheck.reasons);
      return;
    }

    const res = await fetch("/api/bff/listings", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        intent,
        areaBasis,
        areaSqFt: Number(areaSqFt),
        priceAmount: Number(price),
        title,
        description,
      }),
    });

    const data = await res.json();
    if (!res.ok) {
      setErrorReasons(data.reasons ?? [data.detail ?? "Submission failed"]);
      return;
    }

    setSubmitMessage(`Submitted (${data.id}) — Status: ${data.status}`);
  }

  return (
    <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6">
      <div className="rounded-[16px] border border-[var(--border-subtle)] bg-[var(--surface-raised)] p-6 sm:p-8">
        <h1 className="font-display text-2xl font-bold text-[var(--text-primary)]">
          Post a Property
        </h1>
        <p className="mt-1 text-sm text-[var(--text-muted)]">
          Listings undergo verification and Fair-Housing screening before going live.
        </p>

        <form onSubmit={handleSubmit} className="mt-6 space-y-5">
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="post-intent" className="block text-sm font-medium text-[var(--text-primary)]">
                Listing Intent
              </label>
              <select
                id="post-intent"
                value={intent}
                onChange={(e) => setIntent(e.target.value as ListingIntent)}
                className="mt-1 h-10 w-full rounded-[6px] border border-[var(--border-subtle)] bg-[var(--surface-base)] px-3 text-sm text-[var(--text-primary)]"
              >
                <option value="RENT">Rent</option>
                <option value="SALE">Sale</option>
                <option value="LEASE_COMMERCIAL">Commercial Lease</option>
                <option value="PG">PG</option>
              </select>
            </div>

            <div>
              <label htmlFor="post-price" className="block text-sm font-medium text-[var(--text-primary)]">
                Price (INR)
              </label>
              <input
                id="post-price"
                type="number"
                min={1}
                required
                value={price}
                onChange={(e) => setPrice(e.target.value)}
                className="mt-1 h-10 w-full rounded-[6px] border border-[var(--border-subtle)] bg-[var(--surface-base)] px-3 font-mono-tabular text-sm text-[var(--text-primary)]"
              />
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="post-area" className="block text-sm font-medium text-[var(--text-primary)]">
                Area (sq.ft)
              </label>
              <input
                id="post-area"
                type="number"
                min={1}
                required
                value={areaSqFt}
                onChange={(e) => setAreaSqFt(e.target.value)}
                className="mt-1 h-10 w-full rounded-[6px] border border-[var(--border-subtle)] bg-[var(--surface-base)] px-3 font-mono-tabular text-sm text-[var(--text-primary)]"
              />
            </div>

            <div>
              <label htmlFor="post-basis" className="block text-sm font-medium text-[var(--text-primary)]">
                Area Basis (Required · §5.4)
              </label>
              <select
                id="post-basis"
                value={areaBasis}
                onChange={(e) => setAreaBasis(e.target.value as AreaBasis)}
                className="mt-1 h-10 w-full rounded-[6px] border border-[var(--border-subtle)] bg-[var(--surface-base)] px-3 text-sm text-[var(--text-primary)]"
              >
                <option value="CARPET">Carpet Area (RERA)</option>
                <option value="BUILT_UP">Built-up Area</option>
                <option value="SUPER_BUILT_UP">Super Built-up Area</option>
                <option value="PLOT">Plot Area</option>
              </select>
            </div>
          </div>

          <div>
            <label htmlFor="post-title" className="block text-sm font-medium text-[var(--text-primary)]">
              Listing Headline
            </label>
            <input
              id="post-title"
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Well-ventilated 2 BHK near Indiranagar Metro"
              className="mt-1 h-10 w-full rounded-[6px] border border-[var(--border-subtle)] bg-[var(--surface-base)] px-3 text-sm text-[var(--text-primary)]"
            />
          </div>

          <div>
            <label htmlFor="post-desc" className="block text-sm font-medium text-[var(--text-primary)]">
              Description
            </label>
            <textarea
              id="post-desc"
              rows={4}
              required
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Describe floor, facing, parking, water supply, and nearby transit..."
              className="mt-1 w-full rounded-[6px] border border-[var(--border-subtle)] bg-[var(--surface-base)] p-3 text-sm text-[var(--text-primary)]"
            />
          </div>

          {(!fairHousingCheck.allowed || errorReasons.length > 0) && (
            <div
              role="alert"
              className="flex items-start gap-2.5 rounded-[10px] border border-[var(--state-danger)] bg-[#FEF2F2] p-3.5 text-sm text-[#B42318]"
            >
              <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
              <div>
                <p className="font-semibold">Fair-Housing Policy Block (TRUST-05)</p>
                <ul className="mt-1 list-disc pl-4 text-xs">
                  {(errorReasons.length > 0 ? errorReasons : fairHousingCheck.reasons).map((r) => (
                    <li key={r}>{r}</li>
                  ))}
                </ul>
              </div>
            </div>
          )}

          {submitMessage && (
            <div
              role="status"
              className="flex items-center gap-2 rounded-[10px] bg-[#E6F4EE] p-3.5 text-sm font-medium text-[#177245]"
            >
              <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
              <span>{submitMessage}</span>
            </div>
          )}

          <button
            type="submit"
            disabled={!fairHousingCheck.allowed}
            className="h-11 w-full rounded-[10px] bg-[var(--brand-primary)] px-4 text-sm font-semibold text-white disabled:cursor-not-allowed disabled:opacity-50"
          >
            Submit for Verification
          </button>
        </form>
      </div>
    </div>
  );
}
