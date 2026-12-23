import { SignJWT, jwtVerify } from "jose";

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

function getJwtSecretKey(): Uint8Array {
  const secret =
    process.env.BFF_SESSION_SECRET ||
    "dev_only_insecure_fallback_secret_change_in_production_32b";
  return new TextEncoder().encode(secret);
}

/**
 * Signs a real HS256 JWT stored inside the HttpOnly SameSite=Lax BFF cookie (§8.2, §8.3).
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
 * Verifies the HS256 JWT from the HttpOnly BFF cookie.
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
      userId: String(payload.userId ?? payload.sub ?? "usr-001"),
      orgId: String(payload.orgId ?? "org-demo-001"),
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
