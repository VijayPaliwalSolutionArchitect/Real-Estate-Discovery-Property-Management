import { NextRequest, NextResponse } from "next/server";
import { timingSafeEqual } from "node:crypto";
import { SESSION_COOKIE_NAME, signSessionJwt, verifySessionJwt } from "@/lib/session-crypto";

const PRIVILEGED_ROLES = new Set(["ADMIN", "FINANCE", "COMPLIANCE"]);

const loginAttempts = new Map<string, { count: number; resetAt: number }>();
const LOGIN_MAX_ATTEMPTS = 5;
const LOGIN_WINDOW_MS = 15 * 60 * 1000;

function checkRateLimit(key: string): boolean {
  const now = Date.now();
  const entry = loginAttempts.get(key);
  if (!entry || now > entry.resetAt) {
    loginAttempts.set(key, { count: 1, resetAt: now + LOGIN_WINDOW_MS });
    return true;
  }
  if (entry.count >= LOGIN_MAX_ATTEMPTS) return false;
  entry.count += 1;
  return true;
}

function safeCompare(a: string, b: string): boolean {
  const bufA = Buffer.from(a, "utf8");
  const bufB = Buffer.from(b, "utf8");
  if (bufA.length !== bufB.length) return false;
  return timingSafeEqual(bufA, bufB);
}

/**
 * BFF JWT Session endpoint (§8.2, §8.3) — Fail-Closed Hardened:
 * - Never trusts client-supplied `mfaVerified` or arbitrary `role` in production.
 * - Verifies admin email allowlist + env-configured password & MFA secret in production.
 * - Requires BFF_SESSION_SECRET (>= 32 chars) in production.
 */
export async function GET(request: NextRequest) {
  const token = request.cookies.get(SESSION_COOKIE_NAME)?.value;
  const user = await verifySessionJwt(token);
  if (!user) {
    return NextResponse.json({ authenticated: false, user: null }, { status: 200 });
  }
  return NextResponse.json({ authenticated: true, user }, { status: 200 });
}

export async function POST(request: NextRequest) {
  const body = await request.json().catch(() => null);
  if (!body || typeof body.email !== "string" || !body.email.includes("@")) {
    return NextResponse.json({ error: "A valid email address is required." }, { status: 400 });
  }

  const email = body.email.trim().toLowerCase();
  const ip = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "local";
  if (!checkRateLimit(`${ip}:${email}`)) {
    return NextResponse.json(
      { error: "Too many login attempts. Please wait 15 minutes before retrying." },
      { status: 429 }
    );
  }
  const password = typeof body.password === "string" ? body.password : "";
  const mfaCode = typeof body.mfaCode === "string" ? body.mfaCode.trim() : "";
  const requestedRole = typeof body.role === "string" ? body.role.toUpperCase() : "BUYER";
  const isProd = process.env.NODE_ENV === "production";
  // Fail-closed: dev sandbox auth is OFF by default and requires explicit ALLOW_DEV_SANDBOX_AUTH=true in non-production.
  const allowDevSandbox = !isProd && process.env.ALLOW_DEV_SANDBOX_AUTH === "true";

  if (!password) {
    return NextResponse.json({ error: "Password is required." }, { status: 400 });
  }

  let resolvedRole: string = "BUYER";
  let mfaVerified = false;

  const adminAllowlist = (process.env.ADMIN_EMAIL_ALLOWLIST ?? "")
    .split(",")
    .map((s) => s.trim().toLowerCase())
    .filter(Boolean);

  if (PRIVILEGED_ROLES.has(requestedRole)) {
    const expectedAdminPass = process.env.ADMIN_BOOTSTRAP_PASSWORD ?? "";
    const expectedMfa = process.env.ADMIN_MFA_CODE ?? "";

    if (!allowDevSandbox) {
      if (!expectedAdminPass || !expectedMfa || adminAllowlist.length === 0) {
        return NextResponse.json(
          { error: "Privileged authentication is disabled until server credentials and MFA are configured." },
          { status: 503 }
        );
      }
      if (!adminAllowlist.includes(email) || !safeCompare(password, expectedAdminPass)) {
        return NextResponse.json({ error: "Invalid administrator credentials." }, { status: 401 });
      }
      if (!safeCompare(mfaCode, expectedMfa)) {
        return NextResponse.json({ error: "Invalid 6-digit MFA code." }, { status: 403 });
      }
      resolvedRole = requestedRole;
      mfaVerified = true;
    } else {
      if (!/^\d{6}$/.test(mfaCode)) {
        return NextResponse.json(
          { error: "6-digit MFA verification code is required for Admin/Finance/Compliance login (§8.3)." },
          { status: 403 }
        );
      }
      resolvedRole = requestedRole;
      mfaVerified = true;
    }
  } else {
    // Standard user login: fail closed in production unless backend auth API verifies credentials
    if (!allowDevSandbox) {
      const apiBase = process.env.API_BASE_URL;
      if (!apiBase) {
        return NextResponse.json(
          { error: "User authentication backend (API_BASE_URL) is not configured." },
          { status: 503 }
        );
      }
      const upstream = await fetch(`${apiBase}/api/v1/auth/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
        signal: AbortSignal.timeout(5000),
      }).catch(() => null);

      if (!upstream || !upstream.ok) {
        return NextResponse.json({ error: "Invalid email or password." }, { status: 401 });
      }
    }
    resolvedRole = "BUYER";
  }

  const user = {
    userId: resolvedRole === "ADMIN" ? "usr-admin-001" : "usr-buyer-001",
    orgId: "11111111-1111-1111-1111-111111111111",
    email,
    name: typeof body.name === "string" && body.name.trim() ? body.name.trim() : email.split("@")[0],
    role: resolvedRole,
    marketCode: "IN",
    authProvider: "PASSWORD" as const,
    mfaVerified,
  };

  const isHttps =
    request.nextUrl.protocol === "https:" ||
    request.headers.get("x-forwarded-proto") === "https";

  const jwt = await signSessionJwt(user);
  const response = NextResponse.json({ authenticated: true, user }, { status: 200 });
  response.cookies.set(SESSION_COOKIE_NAME, jwt, {
    httpOnly: true,
    sameSite: "lax",
    secure: isHttps,
    path: "/",
    maxAge: 60 * 60 * 24 * 7,
  });

  return response;
}

export async function DELETE() {
  const response = NextResponse.json({ authenticated: false }, { status: 200 });
  response.cookies.delete(SESSION_COOKIE_NAME);
  return response;
}
