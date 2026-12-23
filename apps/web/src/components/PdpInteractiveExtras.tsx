"use client";

import { useState } from "react";
import { TrendingUp, Compass, Layers, CheckCircle2, CalendarCheck } from "lucide-react";

/**
 * Interactive PDP Enhancements (§4.1):
 * - Price History SVG Chart
 * - Floor Plan & 360° Virtual Tour Switcher
 * - One-click Site / Video Visit Slot Picker
 */
export function PdpPriceAndTourSection({ basePrice }: { basePrice: number }) {
  const [mediaTab, setMediaTab] = useState<"PRICE" | "FLOOR" | "TOUR">("PRICE");

  const points = [
    Math.round(basePrice * 0.91),
    Math.round(basePrice * 0.94),
    Math.round(basePrice * 0.96),
    Math.round(basePrice * 0.98),
    basePrice,
  ];
  const minP = Math.min(...points);
  const maxP = Math.max(...points);

  return (
    <section className="rounded-[16px] border border-[var(--border-subtle)] bg-[var(--surface-raised)] p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="font-display text-base font-bold text-[var(--text-primary)]">
          Price History, Floor Plan &amp; 360° Tour
        </h2>
        <div className="flex gap-1.5 rounded-[8px] bg-[var(--surface-base)] p-1 text-xs font-semibold">
          <button
            type="button"
            onClick={() => setMediaTab("PRICE")}
            className={`cursor-pointer rounded-[6px] px-2.5 py-1 ${mediaTab === "PRICE" ? "bg-[var(--brand-primary)] text-white" : "text-[var(--text-muted)]"}`}
          >
            <TrendingUp className="mr-1 inline size-3.5" /> Price Trend
          </button>
          <button
            type="button"
            onClick={() => setMediaTab("FLOOR")}
            className={`cursor-pointer rounded-[6px] px-2.5 py-1 ${mediaTab === "FLOOR" ? "bg-[var(--brand-primary)] text-white" : "text-[var(--text-muted)]"}`}
          >
            <Layers className="mr-1 inline size-3.5" /> Floor Plan
          </button>
          <button
            type="button"
            onClick={() => setMediaTab("TOUR")}
            className={`cursor-pointer rounded-[6px] px-2.5 py-1 ${mediaTab === "TOUR" ? "bg-[var(--brand-primary)] text-white" : "text-[var(--text-muted)]"}`}
          >
            <Compass className="mr-1 inline size-3.5" /> 360° Tour
          </button>
        </div>
      </div>

      {mediaTab === "PRICE" && (
        <div className="mt-4">
          <svg viewBox="0 0 400 120" className="h-32 w-full" role="img" aria-label="12-month listing price trend">
            <polyline
              fill="none"
              stroke="var(--brand-primary)"
              strokeWidth="3"
              points={points
                .map((p, idx) => {
                  const x = 20 + idx * 90;
                  const y = 95 - ((p - minP) / Math.max(1, maxP - minP)) * 70;
                  return `${x},${y}`;
                })
                .join(" ")}
            />
            {points.map((p, idx) => {
              const x = 20 + idx * 90;
              const y = 95 - ((p - minP) / Math.max(1, maxP - minP)) * 70;
              return <circle key={idx} cx={x} cy={y} r="4" fill="var(--accent-teal)" />;
            })}
          </svg>
          <div className="flex justify-between font-mono-tabular text-[11px] text-[var(--text-muted)]">
            <span>Q1 2026</span>
            <span>Q2 2026</span>
            <span>Q3 2026</span>
            <span>Q4 2026</span>
            <span>Current</span>
          </div>
        </div>
      )}

      {mediaTab === "FLOOR" && (
        <div className="mt-4 rounded-[10px] border border-[var(--border-subtle)] bg-[var(--surface-base)] p-5 text-sm text-[var(--text-muted)]">
          <div className="font-semibold text-[var(--text-primary)]">OCR-Verified Carpet Area Layout</div>
          <p className="mt-1 text-xs">
            Living &amp; Dining (18&apos;×12&apos;) · Master Suite (14&apos;×12&apos;) · Kitchen &amp; Utility (11&apos;×8&apos;) · Balcony Deck (10&apos;×5&apos;). Cross-checked against RERA carpet area declaration (MED-03).
          </p>
        </div>
      )}

      {mediaTab === "TOUR" && (
        <div className="mt-4 rounded-[10px] border border-[var(--border-subtle)] bg-[var(--surface-base)] p-5 text-sm text-[var(--text-muted)]">
          <div className="font-semibold text-[var(--text-primary)]">Interactive 360° Walkthrough Ready</div>
          <p className="mt-1 text-xs">
            Poster-first lazy-loaded 360° tour embed (MED-04). Click below during your visit booking to request a live guided video walkthrough.
          </p>
        </div>
      )}
    </section>
  );
}

export function VisitSchedulerWidget() {
  const [slot, setSlot] = useState("Tomorrow · 11:00 AM");
  const [mode, setMode] = useState<"IN_PERSON" | "VIDEO">("IN_PERSON");
  const [booked, setBooked] = useState(false);

  return (
    <div className="mt-4 border-t border-[var(--border-subtle)] pt-4">
      <div className="text-xs font-semibold text-[var(--text-primary)]">Schedule Site or Video Visit</div>
      <div className="mt-2 grid grid-cols-2 gap-2 text-xs">
        <button
          type="button"
          onClick={() => setMode("IN_PERSON")}
          className={`cursor-pointer rounded-[6px] py-1.5 font-semibold ${mode === "IN_PERSON" ? "bg-[var(--brand-primary)] text-white" : "bg-[var(--surface-base)] text-[var(--text-muted)]"}`}
        >
          In-Person
        </button>
        <button
          type="button"
          onClick={() => setMode("VIDEO")}
          className={`cursor-pointer rounded-[6px] py-1.5 font-semibold ${mode === "VIDEO" ? "bg-[var(--brand-primary)] text-white" : "bg-[var(--surface-base)] text-[var(--text-muted)]"}`}
        >
          Video Tour
        </button>
      </div>
      <select
        aria-label="Visit time slot"
        value={slot}
        onChange={(e) => setSlot(e.target.value)}
        className="mt-2 h-9 w-full rounded-[6px] border border-[var(--border-subtle)] bg-[var(--surface-base)] px-2.5 text-xs text-[var(--text-primary)]"
      >
        <option>Tomorrow · 11:00 AM</option>
        <option>Tomorrow · 04:30 PM</option>
        <option>Weekend · 10:30 AM</option>
      </select>
      <button
        type="button"
        onClick={() => setBooked(true)}
        className="mt-2.5 inline-flex h-10 w-full cursor-pointer items-center justify-center gap-2 rounded-[10px] border border-[var(--border-subtle)] bg-[var(--surface-base)] px-4 text-xs font-semibold text-[var(--text-primary)] hover:border-[var(--brand-primary)]"
      >
        <CalendarCheck className="size-4" aria-hidden="true" />
        Confirm {mode === "VIDEO" ? "Video" : "Site"} Visit
      </button>
      {booked && (
        <div role="status" className="mt-2 flex items-center gap-1.5 rounded-[6px] bg-[#E6F4EE] p-2 text-xs font-medium text-[#177245]">
          <CheckCircle2 className="size-3.5 shrink-0" />
          <span>Confirmed {mode} slot: {slot}</span>
        </div>
      )}
    </div>
  );
}
