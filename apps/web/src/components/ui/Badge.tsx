import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const badgeVariants = cva(
  "inline-flex items-center gap-1 rounded-[6px] px-2.5 py-0.5 text-xs font-semibold transition-colors",
  {
    variants: {
      variant: {
        default: "bg-[var(--surface-base)] text-[var(--text-primary)] border border-[var(--border-subtle)]",
        verified: "bg-[#E6F4EE] text-[#177245] border border-[#BBF7D0]",
        brand: "bg-[#EFF6FF] text-[#1D4ED8] border border-[#BFDBFE]",
        warning: "bg-[#FEF3C7] text-[#8A5A12] border border-[#FDE68A]",
        danger: "bg-[#FEF2F2] text-[#B42318] border border-[#FECACA]",
        muted: "bg-[var(--surface-base)] text-[var(--text-muted)] border border-[var(--border-subtle)]",
      },
    },
    defaultVariants: {
      variant: "default",
    },
  }
);

export interface BadgeProps
  extends React.HTMLAttributes<HTMLSpanElement>,
    VariantProps<typeof badgeVariants> {}

export function Badge({ className, variant, ...props }: BadgeProps) {
  return <span className={cn(badgeVariants({ variant, className }))} {...props} />;
}
