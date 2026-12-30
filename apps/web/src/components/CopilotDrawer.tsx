"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import {
  MessageSquare,
  X,
  Send,
  ShieldAlert,
  Maximize2,
  Minimize2,
  FileText,
  Mic,
  MicOff,
  Loader2,
} from "lucide-react";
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
  "How many properties do we have?",
  "2 BHK in Indiranagar",
  "Dubai Marina apartments",
  "What is my lease notice period?",
];

interface SpeechRecognitionInstance {
  lang: string;
  interimResults: boolean;
  maxAlternatives: number;
  onresult: ((ev: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
  onerror: ((ev: { error: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

/**
 * Bottom-docked 3-State Agentic AI RAG Copilot (§4.4, AI-01..07):
 * Collapsed Pill -> Compact Chat -> Expanded Split Drawer, with:
 * - Web Speech API Voice Input (Microphone button)
 * - Inventory-aware RAG answers & inline property cards
 * - Lease citations & Anti-Steering guardrails
 */
export function CopilotDrawer() {
  const reduce = useReducedMotion();
  const [open, setOpen] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [listening, setListening] = useState(false);
  const [voiceNote, setVoiceNote] = useState<string | null>(null);
  const recognitionRef = useRef<SpeechRecognitionInstance | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      role: "assistant",
      text: "Ask by text or voice to search verified listings by locality, BHK, or catalog totals—or ask about your lease clauses.",
    },
  ]);

  async function submitQuery(query: string) {
    const trimmed = query.trim();
    if (!trimmed || loading) return;

    setMessages((prev) => [...prev, { role: "user", text: trimmed }]);
    setInput("");
    setVoiceNote(null);
    setLoading(true);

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
    } finally {
      setLoading(false);
    }
  }

  function toggleVoiceInput() {
    if (listening && recognitionRef.current) {
      recognitionRef.current.stop();
      setListening(false);
      return;
    }

    const win = window as unknown as {
      SpeechRecognition?: new () => SpeechRecognitionInstance;
      webkitSpeechRecognition?: new () => SpeechRecognitionInstance;
    };
    const SpeechRec = win.SpeechRecognition ?? win.webkitSpeechRecognition;

    if (!SpeechRec) {
      setVoiceNote("Voice input is not supported in this browser. Try Chrome or Edge.");
      return;
    }

    setVoiceNote(null);
    const rec = new SpeechRec();
    rec.lang = "en-IN";
    rec.interimResults = false;
    rec.maxAlternatives = 1;

    rec.onresult = (event) => {
      const transcript = event.results?.[0]?.[0]?.transcript?.trim() ?? "";
      if (transcript) {
        setInput(transcript);
        submitQuery(transcript);
      }
    };
    rec.onerror = (event) => {
      setVoiceNote(
        event.error === "not-allowed"
          ? "Microphone permission denied. Allow mic access in browser settings."
          : `Voice error: ${event.error}`
      );
      setListening(false);
    };
    rec.onend = () => {
      setListening(false);
    };

    recognitionRef.current = rec;
    setListening(true);
    rec.start();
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
            onClick={() => {
              recognitionRef.current?.stop();
              setListening(false);
              setOpen(false);
            }}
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
            <p className="whitespace-pre-line">{m.text}</p>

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

        {loading && (
          <div className="mr-4 inline-flex items-center gap-2 rounded-[10px] bg-[var(--surface-base)] px-3 py-2 text-xs text-[var(--text-muted)]">
            <Loader2 className="size-3.5 animate-spin text-[var(--brand-primary)]" aria-hidden="true" />
            Searching verified catalog...
          </div>
        )}
      </div>

      {voiceNote && (
        <div role="status" className="border-t border-[var(--border-subtle)] bg-rose-500/10 px-3 py-1.5 text-[11px] text-rose-400">
          {voiceNote}
        </div>
      )}

      <form
        onSubmit={(e) => {
          e.preventDefault();
          submitQuery(input);
        }}
        className="flex items-center gap-2 border-t border-[var(--border-subtle)] p-3"
      >
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder={listening ? "Listening... speak now" : "Search 2 BHK near metro or ask about lease..."}
          aria-label="Ask Copilot"
          className={`h-9 flex-1 rounded-[6px] border bg-[var(--surface-base)] px-3 text-sm text-[var(--text-primary)] outline-none transition ${
            listening
              ? "border-rose-500 ring-2 ring-rose-500/30"
              : "border-[var(--border-subtle)] focus:border-[var(--brand-primary)]"
          }`}
        />
        <button
          type="button"
          onClick={toggleVoiceInput}
          aria-label={listening ? "Stop voice input" : "Start voice input"}
          title={listening ? "Stop listening" : "Speak your query"}
          className={`inline-flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-[6px] border transition ${
            listening
              ? "animate-pulse border-rose-500 bg-rose-500/20 text-rose-400"
              : "border-[var(--border-subtle)] bg-[var(--surface-base)] text-[var(--text-muted)] hover:border-[var(--brand-primary)] hover:text-[var(--brand-primary)]"
          }`}
        >
          {listening ? <MicOff className="h-4 w-4" aria-hidden="true" /> : <Mic className="h-4 w-4" aria-hidden="true" />}
        </button>
        <button
          type="submit"
          disabled={loading}
          aria-label="Send message"
          className="inline-flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-[6px] bg-[var(--brand-primary)] text-white disabled:opacity-50"
        >
          <Send className="h-4 w-4" aria-hidden="true" />
        </button>
      </form>
    </motion.section>
  );
}
