"use client";

import * as React from "react";
import { motion, useReducedMotion } from "framer-motion";
import { cn } from "@/lib/utils";

/**
 * Compositor-only entrance reveal (transform + opacity) respecting prefers-reduced-motion.
 */
export function FadeIn({
  children,
  className,
  delay = 0,
}: {
  children: React.ReactNode;
  className?: string;
  delay?: number;
}) {
  const reduce = useReducedMotion();

  return (
    <motion.div
      initial={reduce ? false : { opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.24, delay, ease: [0.16, 1, 0.3, 1] }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

/**
 * Interactive Bento Spotlight card: renders a subtle radial highlight on pointer move
 * while keeping all text over solid WCAG-AA surfaces.
 */
export function SpotlightCard({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) {
  const reduce = useReducedMotion();
  const [pos, setPos] = React.useState({ x: -200, y: -200 });

  return (
    <motion.div
      whileHover={reduce ? undefined : { y: -2 }}
      transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
      onMouseMove={(e) => {
        if (reduce) return;
        const rect = e.currentTarget.getBoundingClientRect();
        setPos({ x: e.clientX - rect.left, y: e.clientY - rect.top });
      }}
      onMouseLeave={() => setPos({ x: -200, y: -200 })}
      className={cn(
        "relative overflow-hidden rounded-[16px] border border-[var(--border-subtle)] bg-[var(--surface-raised)] transition-shadow hover:shadow-md",
        className
      )}
    >
      {!reduce && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -inset-px opacity-60 transition-opacity duration-200"
          style={{
            background: `radial-gradient(360px circle at ${pos.x}px ${pos.y}px, rgba(29, 78, 216, 0.08), transparent 70%)`,
          }}
        />
      )}
      <div className="relative z-10 h-full">{children}</div>
    </motion.div>
  );
}
