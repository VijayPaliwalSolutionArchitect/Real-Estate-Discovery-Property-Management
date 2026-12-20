"use client";

import { useState } from "react";
import { MessageSquare, X, Send, ShieldAlert } from "lucide-react";

interface ChatMessage {
  role: "user" | "assistant";
  text: string;
  refused?: boolean;
}

/**
 * Bottom-docked AI Copilot (AI-01, AI-06, §7.2):
 * Collapsible pill -> chat drawer with anti-steering pre-check and zero fabricated inventory.
 */
export function CopilotDrawer() {
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState("");
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      role: "assistant",
      text: "Ask me to search verified listings by locality, budget, or carpet area—or explain a lease clause.",
    },
  ]);

  function handleSend(e: React.FormEvent) {
    e.preventDefault();
    const trimmed = input.trim();
    if (!trimmed) return;

    const steeringPattern = /\b(fewer|less|no|only)\s+(muslims?|hindus?|christians?|sikhs?|jains?|castes?|minorities?|bachelors?)\b/i;
    const isSteering = steeringPattern.test(trimmed);

    const reply: ChatMessage = isSteering
      ? {
          role: "assistant",
          refused: true,
          text: "I cannot filter or recommend properties by protected characteristics (AI-06). I can search by budget, commute, or carpet area instead.",
        }
      : {
          role: "assistant",
          text: `Prepared neutral search for "${trimmed}". Connect the AI sidecar (port 8001) for live tool execution.`,
        };

    setMessages((prev) => [...prev, { role: "user", text: trimmed }, reply]);
    setInput("");
  }

  if (!open) {
    return (
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label="Open PropSphere AI Copilot"
        className="fixed bottom-5 right-5 z-50 inline-flex items-center gap-2 rounded-[999px] bg-[var(--brand-primary)] px-4 py-3 text-sm font-semibold text-white shadow-lg hover:opacity-95"
      >
        <MessageSquare className="h-4 w-4" aria-hidden="true" />
        <span>AI Copilot</span>
      </button>
    );
  }

  return (
    <section
      aria-label="PropSphere AI Copilot"
      className="fixed bottom-5 right-5 z-50 flex w-[calc(100vw-2.5rem)] max-w-md flex-col rounded-[16px] border border-[var(--border-subtle)] bg-[var(--surface-raised)] shadow-xl"
    >
      <div className="flex items-center justify-between border-b border-[var(--border-subtle)] px-4 py-3">
        <div className="flex items-center gap-2">
          <MessageSquare className="h-4 w-4 text-[var(--brand-primary)]" aria-hidden="true" />
          <span className="font-display text-sm font-semibold text-[var(--text-primary)]">
            PropSphere Copilot
          </span>
        </div>
        <button
          type="button"
          onClick={() => setOpen(false)}
          aria-label="Close Copilot"
          className="rounded-[6px] p-1 text-[var(--text-muted)] hover:text-[var(--text-primary)]"
        >
          <X className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>

      <div className="max-h-72 space-y-3 overflow-y-auto p-4 text-sm">
        {messages.map((m, idx) => (
          <div
            key={idx}
            className={`rounded-[10px] p-3 ${
              m.role === "user"
                ? "ml-8 bg-[var(--brand-primary)] text-white"
                : m.refused
                ? "mr-6 border border-[var(--state-danger)] bg-[#FEF2F2] text-[#B42318]"
                : "mr-6 bg-[var(--surface-base)] text-[var(--text-primary)]"
            }`}
          >
            {m.refused && (
              <div className="mb-1 flex items-center gap-1 text-xs font-semibold">
                <ShieldAlert className="h-3.5 w-3.5" aria-hidden="true" />
                Anti-Steering Guardrail (AI-06)
              </div>
            )}
            <p>{m.text}</p>
          </div>
        ))}
      </div>

      <form onSubmit={handleSend} className="flex gap-2 border-t border-[var(--border-subtle)] p-3">
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Search 2 BHK near metro..."
          aria-label="Ask Copilot"
          className="h-9 flex-1 rounded-[6px] border border-[var(--border-subtle)] bg-[var(--surface-base)] px-3 text-sm text-[var(--text-primary)]"
        />
        <button
          type="submit"
          aria-label="Send message"
          className="inline-flex h-9 w-9 items-center justify-center rounded-[6px] bg-[var(--brand-primary)] text-white"
        >
          <Send className="h-4 w-4" aria-hidden="true" />
        </button>
      </form>
    </section>
  );
}
