import { NextRequest, NextResponse } from "next/server";

const SESSION_COOKIE_NAME = "ps_session";

/**
 * BFF Session endpoint (§8.2, §8.3).
 * Stores session state in an HttpOnly, SameSite=Lax cookie so Server Components
 * and Route Handlers can authenticate without exposing JWTs to browser JS memory.
 */
export async function GET(request: NextRequest) {
  const sessionCookie = request.cookies.get(SESSION_COOKIE_NAME)?.value;
  if (!sessionCookie) {
    return NextResponse.json({ authenticated: false, user: null }, { status: 200 });
  }

  try {
    const parsed = JSON.parse(Buffer.from(sessionCookie, "base64url").toString("utf8"));
    return NextResponse.json({ authenticated: true, user: parsed }, { status: 200 });
  } catch {
    return NextResponse.json({ authenticated: false, user: null }, { status: 200 });
  }
}

export async function POST(request: NextRequest) {
  const body = await request.json().catch(() => null);
  if (!body || typeof body.email !== "string") {
    return NextResponse.json({ error: "Valid email is required." }, { status: 400 });
  }

  const sessionPayload = {
    userId: "usr-demo-001",
    orgId: "org-demo-001",
    email: body.email,
    role: body.role ?? "BUYER",
    marketCode: "IN",
  };

  const encoded = Buffer.from(JSON.stringify(sessionPayload), "utf8").toString("base64url");
  const response = NextResponse.json({ authenticated: true, user: sessionPayload }, { status: 200 });

  response.cookies.set(SESSION_COOKIE_NAME, encoded, {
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
