"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { ShieldCheck, Lock, UserCheck, Chrome, CheckCircle2, AlertCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { FadeIn } from "@/components/motion/MotionPrimitives";
import { useAuth } from "@/lib/auth-context";

/**
 * Dual-Mode Authentication Page (/login):
 * - User Login (Buyer / Owner / Tenant) -> HS256 JWT in HttpOnly BFF cookie
 * - Admin Login (Admin / Finance / Compliance) -> Mandatory 6-digit MFA + JWT
 * - Google Sign-On (OIDC / Local SSO)
 */
export default function LoginPage() {
  const router = useRouter();
  const { refreshSession } = useAuth();
  const [mode, setMode] = useState<"USER" | "ADMIN">("USER");
  const [email, setEmail] = useState("aarav.sharma@propsphere.ai");
  const [password, setPassword] = useState("PropSphere@2027");
  const [mfaCode, setMfaCode] = useState("482910");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  function switchMode(next: "USER" | "ADMIN") {
    setMode(next);
    setError(null);
    setSuccess(null);
    setEmail(next === "ADMIN" ? "admin@propsphere.ai" : "aarav.sharma@propsphere.ai");
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    setSuccess(null);

    try {
      const res = await fetch("/api/bff/session", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email,
          password,
          role: mode === "ADMIN" ? "ADMIN" : "BUYER",
          mfaCode: mode === "ADMIN" ? mfaCode : undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Authentication failed.");
        return;
      }
      await refreshSession();
      setSuccess(`Signed in as ${data.user.email} (${data.user.role}). Redirecting...`);
      router.push(mode === "ADMIN" ? "/admin" : "/");
      router.refresh();
    } catch {
      setError("Network error while signing in.");
    } finally {
      setLoading(false);
    }
  }

  async function handleGoogleSso() {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/bff/auth/google", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ role: mode === "ADMIN" ? "ADMIN" : "BUYER" }),
      });
      const data = await res.json();
      if (data.redirectUrl) {
        window.location.href = data.redirectUrl;
        return;
      }
      if (res.ok) {
        await refreshSession();
        setSuccess(`Google SSO verified (${data.user.email}). Redirecting...`);
        router.push(mode === "ADMIN" ? "/admin" : "/");
        router.refresh();
      }
    } catch {
      setError("Google Sign-On failed.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="mx-auto max-w-md px-4 py-12 sm:px-6">
      <FadeIn>
        <div className="rounded-[18px] border border-[var(--border-subtle)] bg-[var(--surface-raised)] p-6 shadow-sm sm:p-8">
          <div className="flex items-center justify-between">
            <Badge variant="brand">
              <Lock className="size-3" aria-hidden="true" />
              BFF HttpOnly JWT
            </Badge>
            <Badge variant="verified">
              <ShieldCheck className="size-3" aria-hidden="true" />
              Zero Browser Token Exposure
            </Badge>
          </div>

          <h1 className="mt-4 font-display text-2xl font-bold text-[var(--text-primary)]">
            Sign in to PropSphere AI
          </h1>
          <p className="mt-1 text-sm text-[var(--text-muted)]">
            Choose User or Admin portal access. Admins require 6-digit MFA (§8.3).
          </p>

          {/* Role Toggle */}
          <div className="mt-5 grid grid-cols-2 gap-2 rounded-[10px] bg-[var(--surface-base)] p-1">
            <button
              type="button"
              onClick={() => switchMode("USER")}
              className={`flex items-center justify-center gap-1.5 rounded-[8px] py-2 text-sm font-semibold transition-colors ${
                mode === "USER"
                  ? "bg-[var(--surface-raised)] text-[var(--text-primary)] shadow-xs"
                  : "text-[var(--text-muted)]"
              }`}
            >
              <UserCheck className="size-4" aria-hidden="true" />
              User / Owner
            </button>
            <button
              type="button"
              onClick={() => switchMode("ADMIN")}
              className={`flex items-center justify-center gap-1.5 rounded-[8px] py-2 text-sm font-semibold transition-colors ${
                mode === "ADMIN"
                  ? "bg-[var(--surface-raised)] text-[var(--brand-primary)] shadow-xs"
                  : "text-[var(--text-muted)]"
              }`}
            >
              <ShieldCheck className="size-4" aria-hidden="true" />
              Admin (MFA)
            </button>
          </div>

          {/* Google SSO Button */}
          <Button
            type="button"
            variant="secondary"
            onClick={handleGoogleSso}
            disabled={loading}
            className="mt-5 w-full"
          >
            <Chrome className="size-4 text-[var(--brand-primary)]" aria-hidden="true" />
            Continue with Google ({mode === "ADMIN" ? "Admin Workspace" : "Personal"})
          </Button>

          <div className="my-5 flex items-center gap-3 text-xs text-[var(--text-muted)]">
            <div className="h-px flex-1 bg-[var(--border-subtle)]" />
            <span>OR EMAIL &amp; JWT</span>
            <div className="h-px flex-1 bg-[var(--border-subtle)]" />
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label htmlFor="login-email" className="block text-xs font-semibold text-[var(--text-primary)]">
                Work / Personal Email
              </label>
              <input
                id="login-email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="mt-1 h-10 w-full rounded-[8px] border border-[var(--border-subtle)] bg-[var(--surface-base)] px-3 text-sm text-[var(--text-primary)]"
              />
            </div>

            <div>
              <label htmlFor="login-password" className="block text-xs font-semibold text-[var(--text-primary)]">
                Password
              </label>
              <input
                id="login-password"
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="mt-1 h-10 w-full rounded-[8px] border border-[var(--border-subtle)] bg-[var(--surface-base)] px-3 text-sm text-[var(--text-primary)]"
              />
            </div>

            {mode === "ADMIN" && (
              <div>
                <label htmlFor="login-mfa" className="block text-xs font-semibold text-[var(--text-primary)]">
                  6-Digit TOTP MFA Code (§8.3 Mandatory)
                </label>
                <input
                  id="login-mfa"
                  type="text"
                  inputMode="numeric"
                  maxLength={6}
                  required
                  value={mfaCode}
                  onChange={(e) => setMfaCode(e.target.value)}
                  className="mt-1 h-10 w-full rounded-[8px] border border-[var(--border-subtle)] bg-[var(--surface-base)] px-3 font-mono-tabular text-sm tracking-widest text-[var(--text-primary)]"
                />
              </div>
            )}

            {error && (
              <div role="alert" className="flex items-center gap-2 rounded-[8px] bg-[#FEF2F2] p-3 text-xs font-medium text-[#B42318]">
                <AlertCircle className="size-4 shrink-0" aria-hidden="true" />
                <span>{error}</span>
              </div>
            )}

            {success && (
              <div role="status" className="flex items-center gap-2 rounded-[8px] bg-[#E6F4EE] p-3 text-xs font-medium text-[#177245]">
                <CheckCircle2 className="size-4 shrink-0" aria-hidden="true" />
                <span>{success}</span>
              </div>
            )}

            <Button type="submit" disabled={loading} className="w-full" size="lg">
              {loading ? "Authenticating..." : mode === "ADMIN" ? "Sign In to Admin Command Center" : "Sign In"}
            </Button>
          </form>
        </div>
      </FadeIn>
    </div>
  );
}
