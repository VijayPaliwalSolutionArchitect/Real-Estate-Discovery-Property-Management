import crypto from "node:crypto";

export interface BffSessionUser {
  userId: string;
  orgId: string;
  email: string;
  role: string;
  marketCode: string;
  mfaVerified: boolean;
  exp: number;
}

function getSigningSecret(): string {
  return (
    process.env.BFF_SESSION_SECRET ||
    "dev_only_insecure_fallback_secret_change_in_production_32b"
  );
}

/**
 * Signs a BFF session payload using HMAC-SHA256 (§8.3).
 * Format: <base64url(payload)>.<base64url(hmac)>
 */
export function signSessionToken(user: Omit<BffSessionUser, "exp">, ttlSeconds = 60 * 60 * 24 * 7): string {
  const payload: BffSessionUser = {
    ...user,
    exp: Math.floor(Date.now() / 1000) + ttlSeconds,
  };
  const encodedPayload = Buffer.from(JSON.stringify(payload), "utf8").toString("base64url");
  const sig = crypto
    .createHmac("sha256", getSigningSecret())
    .update(encodedPayload)
    .digest("base64url");

  return `${encodedPayload}.${sig}`;
}

/**
 * Verifies an HMAC-SHA256 signed BFF session token using constant-time comparison.
 */
export function verifySessionToken(token: string | undefined): BffSessionUser | null {
  if (!token || !token.includes(".")) return null;
  const [encodedPayload, providedSig] = token.split(".");
  if (!encodedPayload || !providedSig) return null;

  const expectedSig = crypto
    .createHmac("sha256", getSigningSecret())
    .update(encodedPayload)
    .digest("base64url");

  const a = Buffer.from(providedSig, "utf8");
  const b = Buffer.from(expectedSig, "utf8");
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
    return null;
  }

  try {
    const parsed = JSON.parse(Buffer.from(encodedPayload, "base64url").toString("utf8")) as BffSessionUser;
    if (typeof parsed.exp !== "number" || parsed.exp < Math.floor(Date.now() / 1000)) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}
