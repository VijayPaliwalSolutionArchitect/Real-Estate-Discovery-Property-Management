"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ShieldCheck, KeyRound, Save, ArrowLeft, Lock, CheckCircle2, AlertCircle, History } from "lucide-react";

interface FixedSettings {
  siteName: string;
  supportEmail: string;
  defaultLlmProvider: "none" | "gemini" | "openai" | "anthropic";
  defaultLlmModel: string;
  maxUploadMb: number;
  rateLimitPerMin: number;
  demoBannerEnabled: boolean;
}

interface SecretStatus {
  key: string;
  configured: boolean;
  source: "admin_vault" | "env" | "unset";
  maskedValue: string;
  updatedAt: string | null;
}

interface AuditEntry {
  at: string;
  actorEmail: string;
  changedKeys: string[];
}

/**
 * Comprehensive Admin Settings & Encrypted Secrets Vault UI (/admin/settings).
 * - Plaintext API/LLM keys are NEVER returned by the API or stored in inline code.
 * - Entering a new key encrypts it server-side via AES-256-GCM; leaving it blank preserves the existing key.
 */
export default function AdminSettingsPage() {
  const [fixed, setFixed] = useState<FixedSettings | null>(null);
  const [secrets, setSecrets] = useState<SecretStatus[]>([]);
  const [secretInputs, setSecretInputs] = useState<Record<string, string>>({});
  const [audit, setAudit] = useState<AuditEntry[]>([]);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  async function loadSettings() {
    setErrorMsg(null);
    const res = await fetch("/api/bff/settings", { cache: "no-store" });
    const data = await res.json();
    if (!res.ok) {
      setErrorMsg(data.error ?? "Sign in with an MFA-verified ADMIN account to manage settings.");
      return;
    }
    setFixed(data.fixed);
    setSecrets(data.secrets ?? []);
    setAudit(data.recentAudit ?? []);
  }

  useEffect(() => {
    loadSettings();
  }, []);

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    if (!fixed) return;
    setSaving(true);
    setStatusMsg(null);
    setErrorMsg(null);

    try {
      const res = await fetch("/api/bff/settings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ fixed, secrets: secretInputs }),
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.error ?? "Failed to update settings.");
        return;
      }
      setFixed(data.fixed);
      setSecrets(data.secrets ?? []);
      setAudit(data.recentAudit ?? []);
      setSecretInputs({});
      setStatusMsg("Settings saved securely. Newly supplied secrets were encrypted with AES-256-GCM.");
    } catch {
      setErrorMsg("Network error while saving settings.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <Link
            href="/admin"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--text-muted)] hover:text-[var(--brand-primary)]"
          >
            <ArrowLeft className="size-3.5" aria-hidden="true" />
            Back to Admin Command Center
          </Link>
          <h1 className="mt-2 font-display text-2xl font-bold text-[var(--text-primary)]">
            Runtime Settings &amp; Encrypted Secrets Vault
          </h1>
          <p className="mt-1 text-sm text-[var(--text-muted)]">
            Manage fixed platform values, LLM providers, and payment/webhook keys securely without editing source code.
          </p>
        </div>
        <span className="inline-flex items-center gap-1.5 rounded-[8px] tone-success px-3 py-1.5 text-xs font-semibold">
          <Lock className="size-3.5" aria-hidden="true" />
          AES-256-GCM · Write-Only Secrets
        </span>
      </div>

      {errorMsg && (
        <div role="alert" className="mt-6 flex items-center gap-2 rounded-[10px] tone-danger p-4 text-sm font-medium">
          <AlertCircle className="size-4 shrink-0" aria-hidden="true" />
          <span>{errorMsg}</span>
        </div>
      )}

      {statusMsg && (
        <div role="status" className="mt-6 flex items-center gap-2 rounded-[10px] tone-success p-4 text-sm font-medium">
          <CheckCircle2 className="size-4 shrink-0" aria-hidden="true" />
          <span>{statusMsg}</span>
        </div>
      )}

      {fixed && (
        <form onSubmit={handleSave} className="mt-6 space-y-6">
          {/* Fixed App Configuration */}
          <section className="rounded-[14px] border border-[var(--border-subtle)] bg-[var(--surface-raised)] p-6">
            <h2 className="flex items-center gap-2 font-display text-base font-bold text-[var(--text-primary)]">
              <ShieldCheck className="size-4 text-[var(--accent-teal)]" aria-hidden="true" />
              Fixed Platform Settings
            </h2>
            <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              <div>
                <label htmlFor="cfg-site" className="block text-xs font-semibold text-[var(--text-primary)]">
                  Site Name
                </label>
                <input
                  id="cfg-site"
                  value={fixed.siteName}
                  onChange={(e) => setFixed({ ...fixed, siteName: e.target.value })}
                  className="mt-1 h-10 w-full rounded-[8px] border border-[var(--border-subtle)] bg-[var(--surface-base)] px-3 text-sm text-[var(--text-primary)]"
                />
              </div>
              <div>
                <label htmlFor="cfg-email" className="block text-xs font-semibold text-[var(--text-primary)]">
                  Support Email
                </label>
                <input
                  id="cfg-email"
                  type="email"
                  value={fixed.supportEmail}
                  onChange={(e) => setFixed({ ...fixed, supportEmail: e.target.value })}
                  className="mt-1 h-10 w-full rounded-[8px] border border-[var(--border-subtle)] bg-[var(--surface-base)] px-3 text-sm text-[var(--text-primary)]"
                />
              </div>
              <div>
                <label htmlFor="cfg-provider" className="block text-xs font-semibold text-[var(--text-primary)]">
                  Default LLM Provider
                </label>
                <select
                  id="cfg-provider"
                  value={fixed.defaultLlmProvider}
                  onChange={(e) =>
                    setFixed({ ...fixed, defaultLlmProvider: e.target.value as FixedSettings["defaultLlmProvider"] })
                  }
                  className="mt-1 h-10 w-full rounded-[8px] border border-[var(--border-subtle)] bg-[var(--surface-base)] px-3 text-sm text-[var(--text-primary)]"
                >
                  <option value="none">None (Deterministic RAG)</option>
                  <option value="gemini">Google Gemini</option>
                  <option value="openai">OpenAI</option>
                  <option value="anthropic">Anthropic Claude</option>
                </select>
              </div>
              <div>
                <label htmlFor="cfg-model" className="block text-xs font-semibold text-[var(--text-primary)]">
                  Default LLM Model
                </label>
                <input
                  id="cfg-model"
                  value={fixed.defaultLlmModel}
                  onChange={(e) => setFixed({ ...fixed, defaultLlmModel: e.target.value })}
                  className="mt-1 h-10 w-full rounded-[8px] border border-[var(--border-subtle)] bg-[var(--surface-base)] px-3 font-mono-tabular text-sm text-[var(--text-primary)]"
                />
              </div>
              <div>
                <label htmlFor="cfg-upload" className="block text-xs font-semibold text-[var(--text-primary)]">
                  Max Upload Size (MB)
                </label>
                <input
                  id="cfg-upload"
                  type="number"
                  min={1}
                  max={25}
                  value={fixed.maxUploadMb}
                  onChange={(e) => setFixed({ ...fixed, maxUploadMb: Number(e.target.value) })}
                  className="mt-1 h-10 w-full rounded-[8px] border border-[var(--border-subtle)] bg-[var(--surface-base)] px-3 font-mono-tabular text-sm text-[var(--text-primary)]"
                />
              </div>
              <div>
                <label htmlFor="cfg-rate" className="block text-xs font-semibold text-[var(--text-primary)]">
                  API Rate Limit (req/min)
                </label>
                <input
                  id="cfg-rate"
                  type="number"
                  min={10}
                  max={600}
                  value={fixed.rateLimitPerMin}
                  onChange={(e) => setFixed({ ...fixed, rateLimitPerMin: Number(e.target.value) })}
                  className="mt-1 h-10 w-full rounded-[8px] border border-[var(--border-subtle)] bg-[var(--surface-base)] px-3 font-mono-tabular text-sm text-[var(--text-primary)]"
                />
              </div>
            </div>
          </section>

          {/* Write-Only Encrypted API & LLM Keys */}
          <section className="rounded-[14px] border border-[var(--border-subtle)] bg-[var(--surface-raised)] p-6">
            <h2 className="flex items-center gap-2 font-display text-base font-bold text-[var(--text-primary)]">
              <KeyRound className="size-4 text-[var(--brand-primary)]" aria-hidden="true" />
              API &amp; LLM Keys (Write-Only, Never Displayed in Full)
            </h2>
            <p className="mt-1 text-xs text-[var(--text-muted)]">
              Leave a field blank to keep the current encrypted key or `.env` value unchanged.
            </p>
            <div className="mt-4 grid gap-4 md:grid-cols-2">
              {secrets.map((s) => (
                <div key={s.key} className="rounded-[10px] border border-[var(--border-subtle)] bg-[var(--surface-base)] p-3.5">
                  <div className="flex items-center justify-between gap-2">
                    <label htmlFor={`sec-${s.key}`} className="font-mono-tabular text-xs font-bold text-[var(--text-primary)]">
                      {s.key}
                    </label>
                    <span
                      className={`rounded-[6px] px-2 py-0.5 text-[10px] font-semibold ${
                        s.configured ? "tone-success" : "tone-warn"
                      }`}
                    >
                      {s.configured ? `${s.source} · ${s.maskedValue}` : "Unset"}
                    </span>
                  </div>
                  <input
                    id={`sec-${s.key}`}
                    type="password"
                    autoComplete="new-password"
                    placeholder="Paste new key to rotate (leave blank to keep)"
                    value={secretInputs[s.key] ?? ""}
                    onChange={(e) => setSecretInputs((prev) => ({ ...prev, [s.key]: e.target.value }))}
                    className="mt-2 h-9 w-full rounded-[6px] border border-[var(--border-subtle)] bg-[var(--surface-raised)] px-3 font-mono-tabular text-xs text-[var(--text-primary)]"
                  />
                </div>
              ))}
            </div>
          </section>

          <button
            type="submit"
            disabled={saving}
            className="inline-flex h-11 cursor-pointer items-center gap-2 rounded-[10px] bg-[var(--brand-primary)] px-6 text-sm font-semibold text-white transition hover:opacity-95 disabled:opacity-50"
          >
            <Save className="size-4" aria-hidden="true" />
            {saving ? "Encrypting & Saving..." : "Save Settings & Rotate Keys"}
          </button>
        </form>
      )}

      {/* Key-Name-Only Audit Trail */}
      {audit.length > 0 && (
        <section className="mt-8 rounded-[14px] border border-[var(--border-subtle)] bg-[var(--surface-raised)] p-6">
          <h2 className="flex items-center gap-2 font-display text-sm font-bold text-[var(--text-primary)]">
            <History className="size-4 text-[var(--accent-teal)]" aria-hidden="true" />
            Recent Settings Audit Log (Key Names Only — Zero Secret Values)
          </h2>
          <ul className="mt-3 space-y-2 text-xs text-[var(--text-muted)]">
            {audit.map((a, idx) => (
              <li key={idx} className="flex flex-wrap items-center justify-between gap-2 rounded-[8px] bg-[var(--surface-base)] px-3 py-2">
                <span className="font-mono-tabular text-[var(--text-primary)]">{a.changedKeys.join(", ")}</span>
                <span>
                  {a.actorEmail} · {new Date(a.at).toLocaleString()}
                </span>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
