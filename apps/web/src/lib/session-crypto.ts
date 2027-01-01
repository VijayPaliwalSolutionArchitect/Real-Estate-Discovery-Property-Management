import { SignJWT, jwtVerify } from "jose";

export const SESSION_COOKIE_NAME = "ps_session";

export interface BffSessionUser {
  userId: string;
  orgId: string;
  email: string;
  name: string;
  role: string;
  marketCode: string;
  authProvider: "PASSWORD" | "GOOGLE_OIDC";
  mfaVerified: boolean;
  exp?: number;
}

const globalForSecret = globalThis as unknown as { __psEphemeralDevSecret?: string };

/**
 * Fail-closed JWT signing secret resolution:
 * - In production, BFF_SESSION_SECRET MUST be set (>= 32 chars). Never falls back to a hardcoded string.
 * - In local development only, generates a random per-process ephemeral secret if unset.
 */
function getJwtSecretKey(): Uint8Array {
  const configured = process.env.BFF_SESSION_SECRET;
  if (configured && configured.length >= 32) {
    return new TextEncoder().encode(configured);
  }
  if (process.env.NODE_ENV === "production") {
    throw new Error("CRITICAL: BFF_SESSION_SECRET (>= 32 chars) must be set in production.");
  }
  if (!globalForSecret.__psEphemeralDevSecret) {
    const bytes = new Uint8Array(32);
    crypto.getRandomValues(bytes);
    globalForSecret.__psEphemeralDevSecret = Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
  }
  return new TextEncoder().encode(globalForSecret.__psEphemeralDevSecret);
}

/**
 * Signs an HS256 JWT stored inside the HttpOnly SameSite=Lax BFF cookie (§8.2, §8.3).
 * Browser JavaScript never reads or stores the raw JWT in memory/localStorage.
 */
export async function signSessionJwt(
  user: Omit<BffSessionUser, "exp">,
  ttlSeconds = 60 * 60 * 24 * 7
): Promise<string> {
  return new SignJWT({ ...user })
    .setProtectedHeader({ alg: "HS256", typ: "JWT" })
    .setIssuedAt()
    .setIssuer("propsphere-bff")
    .setAudience("propsphere-web")
    .setSubject(user.userId)
    .setExpirationTime(`${ttlSeconds}s`)
    .sign(getJwtSecretKey());
}

/**
 * Verifies the HS256 JWT from the HttpOnly BFF cookie. Fail-closed on any missing/invalid token.
 */
export async function verifySessionJwt(token: string | undefined): Promise<BffSessionUser | null> {
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, getJwtSecretKey(), {
      issuer: "propsphere-bff",
      audience: "propsphere-web",
    });
    if (typeof payload.email !== "string" || typeof payload.role !== "string") {
      return null;
    }
    return {
      userId: String(payload.userId ?? payload.sub ?? ""),
      orgId: String(payload.orgId ?? ""),
      email: payload.email,
      name: String(payload.name ?? payload.email.split("@")[0]),
      role: payload.role,
      marketCode: String(payload.marketCode ?? "IN"),
      authProvider: payload.authProvider === "GOOGLE_OIDC" ? "GOOGLE_OIDC" : "PASSWORD",
      mfaVerified: Boolean(payload.mfaVerified),
      exp: payload.exp,
    };
  } catch {
    return null;
  }
}
