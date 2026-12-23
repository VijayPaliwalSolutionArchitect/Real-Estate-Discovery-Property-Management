"use client";

import { useState } from "react";
import Link from "next/link";
import { MessageSquare, X, Send, ShieldAlert, Maximize2, Minimize2, FileText } from "lucide-react";
import { motion, useReducedMotion } from "framer-motion";
import { formatListingPrice, type AreaBasis } from "@/lib/domain";

interface MiniCard {
  id: string;
  title: string;
  locality: string;
  priceAmount: number;
  currencyCode: string;
  priceBasis: "TOTAL" | "PER_MONTH" | "PER_SQFT" | "PER_BED";
  areaSqFt: number;
  areaBasis: AreaBasis;
  imageUrl?: string;
}

interface Citation {
  doc: string;
  anchor: string;
}

interface ChatMessage {
  role: "user" | "assistant";
  text: string;
  refused?: boolean;
  cards?: MiniCard[];
  citations?: Citation[];
}

const QUICK_PROMPTS = [
  "2 BHK in Indiranagar",
  "Dubai Marina apartments",
  "What is my lease notice period?",
];

/**
 * Bottom-docked 3-State Agentic AI RAG Copilot (§4.4, AI-01..07):
 * Collapsed Pill -> Compact Chat -> Expanded Split Drawer, with inline property cards & citations.
 */
export function CopilotDrawer() {
  const reduce = useReducedMotion();
  const [open, setOpen] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const [input, setInput] = useState("");
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      role: "assistant",
      text: "Ask me to search verified listings by locality, budget, or carpet area—or ask about your lease clauses.",
    },
  ]);

  async function submitQuery(query: string) {
    const trimmed = query.trim();
    if (!trimmed) return;

    setMessages((prev) => [...prev, { role: "user", text: trimmed }]);
    setInput("");

    try {
      const res = await fetch("/api/bff/copilot", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ query: trimmed }),
      });
      const data = await res.json();
      setMessages((prev) => [
        ...prev,
        {
          role: "assistant",
          refused: Boolean(data.refused),
          text: data.message ?? "Unable to process query.",
          cards: data.cards ?? [],
          citations: data.citations ?? [],
        },
      ]);
    } catch {
      setMessages((prev) => [
        ...prev,
        { role: "assistant", text: "Copilot request failed. Please retry." },
      ]);
    }
  }

  if (!open) {
    return (
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label="Open PropSphere AI Copilot"
        className="fixed bottom-5 right-5 z-50 inline-flex cursor-pointer items-center gap-2 rounded-[999px] bg-[var(--brand-primary)] px-4 py-3 text-sm font-semibold text-white shadow-lg hover:opacity-95"
      >
        <MessageSquare className="h-4 w-4" aria-hidden="true" />
        <span>AI Copilot</span>
      </button>
    );
  }

  return (
    <motion.section
      initial={reduce ? false : { opacity: 0, y: 16, scale: 0.98 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
      aria-label="PropSphere AI Copilot"
      className={`fixed bottom-5 right-5 z-50 flex flex-col rounded-[16px] border border-[var(--border-subtle)] bg-[var(--surface-raised)] shadow-xl ${
        expanded ? "w-[calc(100vw-2.5rem)] max-w-2xl" : "w-[calc(100vw-2.5rem)] max-w-md"
      }`}
    >
      <div className="flex items-center justify-between border-b border-[var(--border-subtle)] px-4 py-3">
        <div className="flex items-center gap-2">
          <MessageSquare className="h-4 w-4 text-[var(--brand-primary)]" aria-hidden="true" />
          <span className="font-display text-sm font-semibold text-[var(--text-primary)]">
            PropSphere RAG Copilot
          </span>
        </div>
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => setExpanded((v) => !v)}
            aria-label={expanded ? "Compact Copilot" : "Expand Copilot"}
            className="cursor-pointer rounded-[6px] p-1 text-[var(--text-muted)] hover:text-[var(--text-primary)]"
          >
            {expanded ? <Minimize2 className="size-4" /> : <Maximize2 className="size-4" />}
          </button>
          <button
            type="button"
            onClick={() => setOpen(false)}
            aria-label="Close Copilot"
            className="cursor-pointer rounded-[6px] p-1 text-[var(--text-muted)] hover:text-[var(--text-primary)]"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      </div>

      {/* Quick Skill Chips */}
      <div className="flex flex-wrap gap-1.5 border-b border-[var(--border-subtle)] bg-[var(--surface-base)] px-3 py-2">
        {QUICK_PROMPTS.map((q) => (
          <button
            key={q}
            type="button"
            onClick={() => submitQuery(q)}
            className="cursor-pointer rounded-[999px] border border-[var(--border-subtle)] bg-[var(--surface-raised)] px-2.5 py-0.5 text-[11px] font-medium text-[var(--text-primary)] hover:border-[var(--brand-primary)]"
          >
            {q}
          </button>
        ))}
      </div>

      <div className={`${expanded ? "max-h-96" : "max-h-72"} space-y-3 overflow-y-auto p-4 text-sm`}>
        {messages.map((m, idx) => (
          <div
            key={idx}
            className={`rounded-[10px] p-3 ${
              m.role === "user"
                ? "ml-8 bg-[var(--brand-primary)] text-white"
                : m.refused
                ? "mr-6 border border-[var(--state-danger)] bg-[#FEF2F2] text-[#B42318]"
                : "mr-4 bg-[var(--surface-base)] text-[var(--text-primary)]"
            }`}
          >
            {m.refused && (
              <div className="mb-1 flex items-center gap-1 text-xs font-semibold">
                <ShieldAlert className="h-3.5 w-3.5" aria-hidden="true" />
                Anti-Steering Guardrail (AI-06)
              </div>
            )}
            <p>{m.text}</p>

            {/* Inline Mini-Property Cards */}
            {m.cards && m.cards.length > 0 && (
              <div className="mt-2.5 space-y-2">
                {m.cards.map((c) => (
                  <Link
                    key={c.id}
                    href={`/listings/${c.id}`}
                    className="flex items-center gap-3 rounded-[8px] border border-[var(--border-subtle)] bg-[var(--surface-raised)] p-2 hover:border-[var(--brand-primary)]"
                  >
                    {c.imageUrl && (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={c.imageUrl} alt={c.title} className="size-12 shrink-0 rounded-[6px] object-cover" />
                    )}
                    <div className="min-w-0 flex-1">
                      <div className="truncate text-xs font-bold text-[var(--text-primary)]">{c.title}</div>
                      <div className="text-[11px] text-[var(--text-muted)]">{c.locality}</div>
                      <div className="font-mono-tabular text-xs font-semibold text-[var(--brand-primary)]">
                        {formatListingPrice(c.priceAmount, c.currencyCode, c.priceBasis)} · {c.areaSqFt} sq.ft
                      </div>
                    </div>
                  </Link>
                ))}
              </div>
            )}

            {/* Document RAG Citations */}
            {m.citations && m.citations.length > 0 && (
              <div className="mt-2 space-y-1">
                {m.citations.map((cit) => (
                  <div key={cit.anchor} className="flex items-center gap-1.5 rounded-[6px] bg-[var(--surface-raised)] px-2 py-1 text-[11px] text-[var(--text-muted)]">
                    <FileText className="size-3 shrink-0 text-[var(--accent-teal)]" />
                    <span className="font-semibold text-[var(--text-primary)]">{cit.doc}:</span> {cit.anchor}
                  </div>
                ))}
              </div>
            )}
          </div>
        ))}
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          submitQuery(input);
        }}
        className="flex gap-2 border-t border-[var(--border-subtle)] p-3"
      >
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Search 2 BHK near metro or ask about lease..."
          aria-label="Ask Copilot"
          className="h-9 flex-1 rounded-[6px] border border-[var(--border-subtle)] bg-[var(--surface-base)] px-3 text-sm text-[var(--text-primary)]"
        />
        <button
          type="submit"
          aria-label="Send message"
          className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-[6px] bg-[var(--brand-primary)] text-white"
        >
          <Send className="h-4 w-4" aria-hidden="true" />
        </button>
      </form>
    </motion.section>
  );
}
