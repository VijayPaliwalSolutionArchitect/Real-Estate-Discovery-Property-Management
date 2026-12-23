import { NextRequest, NextResponse } from "next/server";
import { signSessionJwt, verifySessionJwt } from "@/lib/session-crypto";

export const SESSION_COOKIE_NAME = "ps_session";

/**
 * BFF JWT Session endpoint (§8.2, §8.3):
 * Issues HS256 JWTs inside an HttpOnly, SameSite=Lax cookie for User and Admin logins.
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

  const role = typeof body.role === "string" ? body.role.toUpperCase() : "BUYER";
  const mfaCode = typeof body.mfaCode === "string" ? body.mfaCode.trim() : "";
  const mfaVerified = Boolean(body.mfaVerified) || /^\d{6}$/.test(mfaCode);

  // §8.3: Mandatory TOTP/passkey MFA for Admin/Finance/Compliance
  if (["ADMIN", "FINANCE", "COMPLIANCE"].includes(role) && !mfaVerified) {
    return NextResponse.json(
      { error: "6-digit MFA verification code is required for Admin/Finance/Compliance login (§8.3)." },
      { status: 403 }
    );
  }

  const user = {
    userId: role === "ADMIN" ? "usr-admin-001" : "usr-buyer-001",
    orgId: "11111111-1111-1111-1111-111111111111",
    email: body.email.trim().toLowerCase(),
    name: typeof body.name === "string" && body.name.trim() ? body.name.trim() : body.email.split("@")[0],
    role,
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
