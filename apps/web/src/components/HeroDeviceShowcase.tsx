"use client";

import { useEffect, useState } from "react";

const TOTAL_DEVICES = 4;

/**
 * Animated multi-device screen switcher widget placed in the right Hero section
 * directly below "Verification Architecture · Live Rules".
 * Cycles smoothly across 2 laptop mockups and 2 phone mockups every 3.5s with pulsing ambient glows.
 */
export function HeroDeviceShowcase() {
  const [active, setActive] = useState(0);

  useEffect(() => {
    const id = window.setInterval(() => {
      setActive((prev) => (prev + 1) % TOTAL_DEVICES);
    }, 3500);
    return () => window.clearInterval(id);
  }, []);

  return (
    <div
      aria-label="Animated multi-device platform preview"
      className="hero-device-stage relative mt-4 h-[230px] w-full overflow-hidden rounded-[12px] border border-[var(--border-subtle)] bg-[var(--surface-base)]"
    >
      {/* Pulsing ambient background glows */}
      <div aria-hidden="true" className="hero-glow hero-glow-purple" />
      <div aria-hidden="true" className="hero-glow hero-glow-green" />

      <div className="relative h-full w-full">
        {/* Device 0: Laptop */}
        <div
          data-device="0"
          className={`hero-device hero-device-laptop ${active === 0 ? "is-active" : ""}`}
        >
          <div className="hero-laptop-screen">
            <div className="hero-laptop-content">
              <div className="hero-mockup-bar short" />
              <div className="hero-mockup-bar medium" />
              <div className="hero-mockup-block" />
              <div className="hero-mockup-grid cols-2">
                <div className="hero-mockup-grid-item" />
                <div className="hero-mockup-grid-item" />
              </div>
            </div>
          </div>
          <div className="hero-laptop-base" />
        </div>

        {/* Device 1: Phone */}
        <div
          data-device="1"
          className={`hero-device hero-device-phone ${active === 1 ? "is-active" : ""}`}
        >
          <div className="hero-phone-screen">
            <div className="hero-phone-content">
              <div className="hero-mockup-bar short" />
              <div className="hero-mockup-bar medium" />
              <div className="hero-mockup-block" />
            </div>
          </div>
        </div>

        {/* Device 2: Laptop (Emerald Glow) */}
        <div
          data-device="2"
          className={`hero-device hero-device-laptop emerald ${active === 2 ? "is-active" : ""}`}
        >
          <div className="hero-laptop-screen">
            <div className="hero-laptop-content">
              <div className="hero-mockup-bar long" />
              <div className="hero-mockup-bar short" />
              <div className="hero-mockup-grid cols-3">
                <div className="hero-mockup-grid-item" />
                <div className="hero-mockup-grid-item" />
                <div className="hero-mockup-grid-item" />
              </div>
            </div>
          </div>
          <div className="hero-laptop-base" />
        </div>

        {/* Device 3: Phone (Violet/Plum Glow) */}
        <div
          data-device="3"
          className={`hero-device hero-device-phone violet ${active === 3 ? "is-active" : ""}`}
        >
          <div className="hero-phone-screen">
            <div className="hero-phone-content plum">
              <div className="hero-mockup-bar short" />
              <div className="hero-mockup-block flex-2" />
            </div>
          </div>
        </div>
      </div>

      {/* Subtle screen indicator dots */}
      <div className="absolute bottom-2.5 left-1/2 z-20 flex -translate-x-1/2 items-center gap-1.5">
        {[0, 1, 2, 3].map((idx) => (
          <button
            key={idx}
            type="button"
            aria-label={`Show preview device ${idx + 1}`}
            onClick={() => setActive(idx)}
            className={`h-1.5 cursor-pointer rounded-full transition-all duration-300 ${
              active === idx
                ? "w-5 bg-[var(--accent-teal)]"
                : "w-1.5 bg-[var(--text-muted)]/40 hover:bg-[var(--text-muted)]/75"
            }`}
          />
        ))}
      </div>
    </div>
  );
}
