"use client";

import { AnimatePresence, motion } from "framer-motion";
import { Sparkles, AlertTriangle } from "lucide-react";

interface FuturisticFieldErrorProps {
  message?: string | null;
  id?: string;
}

/**
 * Futuristic holographic field validation callout replacing legacy browser HTML5 tooltips.
 */
export function FuturisticFieldError({ message, id }: FuturisticFieldErrorProps) {
  return (
    <AnimatePresence mode="wait">
      {message ? (
        <motion.div
          id={id}
          role="alert"
          aria-live="polite"
          initial={{ opacity: 0, y: -6, scale: 0.97 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: -4, scale: 0.97 }}
          transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
          className="relative mt-2 overflow-hidden rounded-xl border border-rose-500/40 bg-gradient-to-r from-rose-500/15 via-amber-500/10 to-rose-500/10 px-3.5 py-2.5 shadow-[0_8px_24px_-6px_rgba(244,63,94,0.28)] backdrop-blur-md"
        >
          <div className="pointer-events-none absolute inset-x-0 top-0 h-[1.5px] bg-gradient-to-r from-transparent via-rose-400 to-transparent opacity-80" />
          <div className="flex items-center gap-2.5 text-xs font-medium text-rose-600 dark:text-rose-200">
            <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-lg bg-rose-500/20 text-rose-500 ring-1 ring-rose-400/40 dark:text-rose-300">
              <AlertTriangle className="h-3.5 w-3.5" aria-hidden="true" />
            </span>
            <span className="flex-1 tracking-wide">{message}</span>
            <Sparkles className="h-3 w-3 shrink-0 text-amber-500/80 dark:text-amber-300/80" aria-hidden="true" />
          </div>
        </motion.div>
      ) : null}
    </AnimatePresence>
  );
}
