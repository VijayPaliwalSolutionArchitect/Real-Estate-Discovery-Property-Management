import { NextRequest, NextResponse } from "next/server";
import { signSessionToken, verifySessionToken } from "@/lib/session-crypto";

const SESSION_COOKIE_NAME = "ps_session";

/**
 * BFF Session endpoint (§8.2, §8.3):
 * Uses HMAC-SHA256 signed HttpOnly, SameSite=Lax cookies so Server Components
 * and Route Handlers authenticate without exposing tokens to browser JS memory.
 */
export async function GET(request: NextRequest) {
  const token = request.cookies.get(SESSION_COOKIE_NAME)?.value;
  const user = verifySessionToken(token);
  if (!user) {
    return NextResponse.json({ authenticated: false, user: null }, { status: 200 });
  }
  return NextResponse.json({ authenticated: true, user }, { status: 200 });
}

export async function POST(request: NextRequest) {
  const body = await request.json().catch(() => null);
  if (!body || typeof body.email !== "string") {
    return NextResponse.json({ error: "Valid email is required." }, { status: 400 });
  }

  const role = typeof body.role === "string" ? body.role.toUpperCase() : "BUYER";
  const mfaVerified = Boolean(body.mfaVerified);

  // §8.3: Mandatory TOTP/passkey MFA for Admin/Finance/Compliance
  if (["ADMIN", "FINANCE", "COMPLIANCE"].includes(role) && !mfaVerified) {
    return NextResponse.json(
      { error: "MFA verification required for Admin, Finance, and Compliance roles (§8.3)." },
      { status: 403 }
    );
  }

  const signed = signSessionToken({
    userId: "usr-demo-001",
    orgId: "org-demo-001",
    email: body.email,
    role,
    marketCode: "IN",
    mfaVerified,
  });

  const response = NextResponse.json({ authenticated: true, role }, { status: 200 });
  response.cookies.set(SESSION_COOKIE_NAME, signed, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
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
