import { NextRequest, NextResponse } from "next/server";
import { SESSION_COOKIE_NAME, verifySessionJwt } from "@/lib/session-crypto";
import {
  getMaskedSettingsView,
  SECRET_KEYS,
  updateVaultSettings,
  type FixedSettings,
  type SecretKey,
} from "@/lib/settings-store";

async function requireMfaAdmin(request: NextRequest) {
  const token = request.cookies.get(SESSION_COOKIE_NAME)?.value;
  const user = await verifySessionJwt(token);
  if (!user) {
    return { error: NextResponse.json({ error: "Authentication required." }, { status: 401 }) };
  }
  if (user.role !== "ADMIN" || !user.mfaVerified) {
    return { error: NextResponse.json({ error: "MFA-verified ADMIN role required." }, { status: 403 }) };
  }
  return { user };
}

/**
 * Admin Runtime Settings & Encrypted Secrets API.
 * - GET returns fixed values + masked secret previews ("••••last4") only. Never plaintext keys.
 * - POST encrypts newly supplied secrets via AES-256-GCM and audits changed key names only.
 */
export async function GET(request: NextRequest) {
  const auth = await requireMfaAdmin(request);
  if ("error" in auth) return auth.error;
  return NextResponse.json(getMaskedSettingsView(), { status: 200 });
}

export async function POST(request: NextRequest) {
  const auth = await requireMfaAdmin(request);
  if ("error" in auth) return auth.error;

  const body = await request.json().catch(() => null);
  if (!body || typeof body !== "object") {
    return NextResponse.json({ error: "Invalid settings payload." }, { status: 400 });
  }

  const fixedInput = body.fixed && typeof body.fixed === "object" ? body.fixed : undefined;
  const fixed: Partial<FixedSettings> | undefined = fixedInput
    ? {
        ...(typeof fixedInput.siteName === "string" ? { siteName: fixedInput.siteName.trim().slice(0, 80) } : {}),
        ...(typeof fixedInput.supportEmail === "string" ? { supportEmail: fixedInput.supportEmail.trim().slice(0, 120) } : {}),
        ...(["none", "gemini", "openai", "anthropic"].includes(fixedInput.defaultLlmProvider)
          ? { defaultLlmProvider: fixedInput.defaultLlmProvider }
          : {}),
        ...(typeof fixedInput.defaultLlmModel === "string"
          ? { defaultLlmModel: fixedInput.defaultLlmModel.trim().slice(0, 80) }
          : {}),
        ...(Number.isFinite(Number(fixedInput.maxUploadMb))
          ? { maxUploadMb: Math.max(1, Math.min(25, Number(fixedInput.maxUploadMb))) }
          : {}),
        ...(Number.isFinite(Number(fixedInput.rateLimitPerMin))
          ? { rateLimitPerMin: Math.max(10, Math.min(600, Number(fixedInput.rateLimitPerMin))) }
          : {}),
        ...(typeof fixedInput.demoBannerEnabled === "boolean"
          ? { demoBannerEnabled: fixedInput.demoBannerEnabled }
          : {}),
      }
    : undefined;

  const secrets: Partial<Record<SecretKey, string>> = {};
  if (body.secrets && typeof body.secrets === "object") {
    for (const key of SECRET_KEYS) {
      const val = (body.secrets as Record<string, unknown>)[key];
      if (typeof val === "string" && val.trim().length > 0) {
        secrets[key] = val.trim();
      }
    }
  }

  const updated = updateVaultSettings({
    actorEmail: auth.user.email,
    fixed,
    secrets,
  });

  return NextResponse.json(updated, { status: 200 });
}
