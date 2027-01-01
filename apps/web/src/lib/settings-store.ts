import { createCipheriv, createDecipheriv, createHash, randomBytes } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";

/**
 * PropSphere AI — Encrypted Runtime Settings & Secrets Vault.
 *
 * Security Rules:
 * - Secrets (LLM keys, API keys, webhook secrets) are encrypted at rest with AES-256-GCM.
 * - Vault state persists to `data/settings-vault.enc.json` (gitignored) so restarts preserve keys.
 * - Full secret values are NEVER returned to the browser; only masked previews ("••••1234").
 * - In production, SETTINGS_MASTER_KEY (or BFF_SESSION_SECRET) must be set — fails closed.
 * - Audit log entries record ONLY key names changed, never secret values.
 */

const VAULT_FILE = path.join(process.cwd(), "data", "settings-vault.enc.json");

export interface FixedSettings {
  siteName: string;
  supportEmail: string;
  defaultLlmProvider: "none" | "gemini" | "openai" | "anthropic";
  defaultLlmModel: string;
  maxUploadMb: number;
  rateLimitPerMin: number;
  demoBannerEnabled: boolean;
}

export const SECRET_KEYS = [
  "GEMINI_API_KEY",
  "OPENAI_API_KEY",
  "ANTHROPIC_API_KEY",
  "RAZORPAY_KEY_SECRET",
  "WEBHOOK_SECRET_RAZORPAY",
  "STRIPE_SECRET_KEY",
  "WEBHOOK_SECRET_STRIPE",
] as const;

export type SecretKey = (typeof SECRET_KEYS)[number];

interface EncryptedBlob {
  iv: string;
  tag: string;
  data: string;
  last4: string;
  updatedAt: string;
}

interface VaultState {
  fixed: FixedSettings;
  secrets: Partial<Record<SecretKey, EncryptedBlob>>;
  audit: Array<{ at: string; actorEmail: string; changedKeys: string[] }>;
}

const globalForVault = globalThis as unknown as {
  __psSettingsVault?: VaultState;
  __psVaultDevKey?: Buffer;
};

function getMasterKey(): Buffer {
  const raw = process.env.SETTINGS_MASTER_KEY || process.env.BFF_SESSION_SECRET;
  if (raw && raw.length >= 32) {
    return createHash("sha256").update(raw).digest();
  }
  if (process.env.NODE_ENV === "production") {
    throw new Error("CRITICAL: SETTINGS_MASTER_KEY (>= 32 chars) must be set in production.");
  }
  if (!globalForVault.__psVaultDevKey) {
    globalForVault.__psVaultDevKey = randomBytes(32);
  }
  return globalForVault.__psVaultDevKey;
}

function encryptSecret(plaintext: string): EncryptedBlob {
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", getMasterKey(), iv);
  const encrypted = Buffer.concat([cipher.update(plaintext, "utf8"), cipher.final()]);
  const tag = cipher.getAuthTag();
  return {
    iv: iv.toString("base64"),
    tag: tag.toString("base64"),
    data: encrypted.toString("base64"),
    last4: plaintext.length >= 4 ? plaintext.slice(-4) : "****",
    updatedAt: new Date().toISOString(),
  };
}

function decryptSecret(blob: EncryptedBlob): string | null {
  try {
    const decipher = createDecipheriv(
      "aes-256-gcm",
      getMasterKey(),
      Buffer.from(blob.iv, "base64")
    );
    decipher.setAuthTag(Buffer.from(blob.tag, "base64"));
    const decrypted = Buffer.concat([
      decipher.update(Buffer.from(blob.data, "base64")),
      decipher.final(),
    ]);
    return decrypted.toString("utf8");
  } catch {
    return null;
  }
}

function defaultVaultState(): VaultState {
  return {
    fixed: {
      siteName: process.env.SITE_NAME ?? "PropSphere AI",
      supportEmail: process.env.SUPPORT_EMAIL ?? "support@propsphere.example",
      defaultLlmProvider:
        (process.env.DEFAULT_LLM_PROVIDER as FixedSettings["defaultLlmProvider"]) || "none",
      defaultLlmModel: process.env.DEFAULT_LLM_MODEL ?? "gemini-2.0-flash",
      maxUploadMb: Number(process.env.MAX_UPLOAD_MB ?? 5),
      rateLimitPerMin: Number(process.env.RATE_LIMIT_PER_MIN ?? 60),
      demoBannerEnabled: process.env.DEMO_BANNER_ENABLED !== "false",
    },
    secrets: {},
    audit: [],
  };
}

function persistVault(vault: VaultState) {
  try {
    const dir = path.dirname(VAULT_FILE);
    if (!existsSync(dir)) mkdirSync(dir, { recursive: true });
    writeFileSync(VAULT_FILE, JSON.stringify(vault, null, 2), { encoding: "utf8", mode: 0o600 });
  } catch (err) {
    console.error("Failed to persist PropSphere settings vault:", err);
  }
}

function getVault(): VaultState {
  if (!globalForVault.__psSettingsVault) {
    if (existsSync(VAULT_FILE)) {
      try {
        const parsed = JSON.parse(readFileSync(VAULT_FILE, "utf8")) as Partial<VaultState>;
        const defaults = defaultVaultState();
        globalForVault.__psSettingsVault = {
          fixed: { ...defaults.fixed, ...(parsed.fixed ?? {}) },
          secrets: parsed.secrets ?? {},
          audit: Array.isArray(parsed.audit) ? parsed.audit : [],
        };
      } catch {
        globalForVault.__psSettingsVault = defaultVaultState();
      }
    } else {
      globalForVault.__psSettingsVault = defaultVaultState();
    }
  }
  return globalForVault.__psSettingsVault;
}

/**
 * Returns masked metadata safe to display inside the Admin Settings UI.
 * Never returns plaintext secret values.
 */
export function getMaskedSettingsView() {
  const vault = getVault();
  const secretStatus = SECRET_KEYS.map((key) => {
    const encrypted = vault.secrets[key];
    const envVal = process.env[key];
    if (encrypted) {
      return {
        key,
        configured: true,
        source: "admin_vault" as const,
        maskedValue: `••••••••${encrypted.last4}`,
        updatedAt: encrypted.updatedAt,
      };
    }
    if (envVal && envVal.length > 0) {
      return {
        key,
        configured: true,
        source: "env" as const,
        maskedValue: `••••••••${envVal.length >= 4 ? envVal.slice(-4) : "****"}`,
        updatedAt: null,
      };
    }
    return {
      key,
      configured: false,
      source: "unset" as const,
      maskedValue: "",
      updatedAt: null,
    };
  });

  return {
    fixed: { ...vault.fixed },
    secrets: secretStatus,
    recentAudit: vault.audit.slice(0, 15),
  };
}

/**
 * Server-side resolver: checks encrypted Admin vault first, then process.env.
 */
export function getRuntimeSecret(key: SecretKey): string | undefined {
  const blob = getVault().secrets[key];
  if (blob) {
    const dec = decryptSecret(blob);
    if (dec) return dec;
  }
  const envVal = process.env[key];
  return envVal && envVal.trim() ? envVal.trim() : undefined;
}

export function updateVaultSettings(params: {
  actorEmail: string;
  fixed?: Partial<FixedSettings>;
  secrets?: Partial<Record<SecretKey, string>>;
}) {
  const vault = getVault();
  const changedKeys: string[] = [];

  if (params.fixed) {
    for (const [k, v] of Object.entries(params.fixed)) {
      if (v !== undefined && k in vault.fixed) {
        (vault.fixed as unknown as Record<string, unknown>)[k] = v;
        changedKeys.push(`fixed.${k}`);
      }
    }
  }

  if (params.secrets) {
    for (const key of SECRET_KEYS) {
      const val = params.secrets[key];
      if (typeof val === "string" && val.trim().length > 0) {
        vault.secrets[key] = encryptSecret(val.trim());
        changedKeys.push(`secret.${key}`);
      }
    }
  }

  if (changedKeys.length > 0) {
    vault.audit.unshift({
      at: new Date().toISOString(),
      actorEmail: params.actorEmail,
      changedKeys,
    });
    persistVault(vault);
  }

  return getMaskedSettingsView();
}
