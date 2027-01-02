import crypto from "crypto";
import { NextRequest, NextResponse } from "next/server";
import { SESSION_COOKIE_NAME, signSessionJwt } from "@/lib/session-crypto";

const OAUTH_STATE_COOKIE = "ps_oauth_state";

/**
 * Google OIDC Sign-On endpoint (§8.3):
 * - If GOOGLE_CLIENT_ID is configured, redirects to Google's OAuth 2.0 consent screen.
 * - Otherwise, completes a local dev Google SSO sandbox login and sets the signed HttpOnly JWT cookie.
 */
export async function POST(request: NextRequest) {
  const body = await request.json().catch(() => ({}));
  const targetRole = body?.role === "ADMIN" ? "ADMIN" : "BUYER";
  const email =
    typeof body?.email === "string" && body.email.includes("@")
      ? body.email
      : targetRole === "ADMIN"
      ? "admin.google@propsphere.ai"
      : "aarav.google@gmail.com";

  if (process.env.GOOGLE_CLIENT_ID) {
    const isHttps =
      request.nextUrl.protocol === "https:" ||
      request.headers.get("x-forwarded-proto") === "https";
    const state = crypto.randomBytes(24).toString("base64url");
    const redirectUri = `${process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000"}/api/bff/auth/google/callback`;
    const authUrl = new URL("https://accounts.google.com/o/oauth2/v2/auth");
    authUrl.searchParams.set("client_id", process.env.GOOGLE_CLIENT_ID);
    authUrl.searchParams.set("redirect_uri", redirectUri);
    authUrl.searchParams.set("response_type", "code");
    authUrl.searchParams.set("scope", "openid email profile");
    authUrl.searchParams.set("state", state);
    const res = NextResponse.json({ redirectUrl: authUrl.toString() });
    res.cookies.set(OAUTH_STATE_COOKIE, state, {
      httpOnly: true,
      sameSite: "lax",
      secure: isHttps,
      path: "/",
      maxAge: 600,
    });
    return res;
  }

  // Fail closed in production when GOOGLE_CLIENT_ID is not configured
  if (process.env.NODE_ENV === "production") {
    return NextResponse.json(
      { error: "Google OIDC is not configured on this server (missing GOOGLE_CLIENT_ID)." },
      { status: 503 }
    );
  }

  // Dev-only sandbox login never grants unverified ADMIN privileges
  const safeDevRole = "BUYER";
  const user = {
    userId: "usr-google-dev",
    orgId: "11111111-1111-1111-1111-111111111111",
    email,
    name: "Sandbox User (Google Dev)",
    role: safeDevRole,
    marketCode: "IN",
    authProvider: "GOOGLE_OIDC" as const,
    mfaVerified: false,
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
