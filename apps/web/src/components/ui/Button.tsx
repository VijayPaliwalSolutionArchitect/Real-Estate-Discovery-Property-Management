import React from "react";
import { cn } from "@/lib/cn";

export type ButtonVariant = "primary" | "secondary" | "outline" | "ghost";
export type ButtonSize = "sm" | "md" | "lg";

const VARIANT_CLASSES: Record<ButtonVariant, string> = {
  primary: "bg-[var(--brand-primary)] text-white font-semibold hover:opacity-92",
  secondary: "bg-[var(--accent-teal)] text-white font-semibold hover:opacity-92",
  outline:
    "border border-[var(--border-subtle)] bg-[var(--surface-raised)] text-[var(--text-primary)] font-medium hover:border-[var(--brand-primary)]",
  ghost:
    "bg-transparent text-[var(--text-muted)] font-medium hover:bg-[var(--surface-base)] hover:text-[var(--text-primary)]",
};

const SIZE_CLASSES: Record<ButtonSize, string> = {
  sm: "h-9 px-3 text-xs rounded-[6px]",
  md: "h-10 px-4 text-sm rounded-[8px]",
  lg: "h-11 px-5 text-sm rounded-[10px]",
};

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant = "primary", size = "md", type = "button", ...props }, ref) => (
    <button
      ref={ref}
      type={type}
      className={cn(
        "inline-flex items-center justify-center gap-2 cursor-pointer select-none",
        "transition-[transform,opacity,border-color,background-color,color] duration-150 ease-[cubic-bezier(0.16,1,0.3,1)]",
        "active:scale-[0.985] disabled:pointer-events-none disabled:opacity-50",
        "focus-visible:outline-2 focus-visible:outline-[var(--brand-primary)] focus-visible:outline-offset-2",
        VARIANT_CLASSES[variant],
        SIZE_CLASSES[size],
        className
      )}
      {...props}
    />
  )
);

Button.displayName = "Button";
