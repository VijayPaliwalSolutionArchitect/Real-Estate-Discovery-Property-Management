import React from "react";
import { cn } from "@/lib/cn";

export type BadgeVariant = "neutral" | "verified" | "warn" | "danger" | "brand" | "teal";

const BADGE_CLASSES: Record<BadgeVariant, string> = {
  neutral: "border-[var(--border-subtle)] bg-[var(--surface-base)] text-[var(--text-muted)]",
  verified: "border-transparent bg-[var(--badge-verified-bg)] text-[var(--badge-verified-fg)]",
  warn: "border-transparent bg-[var(--badge-warn-bg)] text-[var(--badge-warn-fg)]",
  danger: "border-transparent bg-[var(--badge-danger-bg)] text-[var(--badge-danger-fg)]",
  brand: "border-transparent bg-[var(--badge-brand-bg)] text-[var(--badge-brand-fg)]",
  teal: "border-[var(--accent-teal)]/30 bg-[var(--surface-base)] text-[var(--accent-teal)]",
};

export interface BadgeProps extends React.HTMLAttributes<HTMLSpanElement> {
  variant?: BadgeVariant;
}

export function Badge({ className, variant = "neutral", ...props }: BadgeProps) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-[6px] border px-2 py-0.5 text-xs font-semibold",
        BADGE_CLASSES[variant],
        className
      )}
      {...props}
    />
  );
}
