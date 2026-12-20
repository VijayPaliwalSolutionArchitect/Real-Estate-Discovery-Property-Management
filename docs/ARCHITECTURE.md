# PropSphere AI — System Architecture

This document describes the **as-built** architecture of PropSphere AI (`PSP-PRD-v2.0-MASTER`).

## 1. High-Level Topology

```text
Browser (React 19 / Next.js 16 Client)
   │  HttpOnly, SameSite=Lax HMAC-SHA256 signed cookie (ps_session)
   ▼
Next.js 16 App Router + BFF (apps/web, port 3000)
   ├── /api/bff/session   ──► Signed session cookie + MFA gate
   ├── /api/bff/listings  ──► Proxies to .NET API (with offline seed fallback)
   └── /api/bff/copilot   ──► Proxies to Python AI Sidecar (with guardrail fallback)
         │                                       │
         ▼                                       ▼
.NET 10 Minimal API (services/api, port 5100)    Python FastAPI AI Sidecar (services/ai-sidecar, port 8001)
   ├── Vertical Slices (MapGroup /api/v1/*)         ├── Anti-Steering Guardrail (AI-06)
   ├── EF Core 10 + RlsSessionInterceptor           ├── Prompt-Injection Sanitizer (AI-07)
   ├── IdempotencyEndpointFilter (24h window)       └── Tenant-Scoped RAG Validator (AI-04)
   ├── OutboxAndExpiryWorker (BackgroundService)
   └── Database Provider Toggle:
       ├── Production: PostgreSQL 17 (+ PostGIS + pgvector + RLS)
       └── Local Dev:  SQLite (DatabaseProvider=Sqlite + DevSeedData)
```

## 2. Security & Auth Architecture (BFF Pattern)

- **No JWTs in Browser Memory**: The browser never holds raw access or refresh tokens. `apps/web/src/lib/session-crypto.ts` signs session payloads with HMAC-SHA256 and sets `ps_session` as `HttpOnly`, `SameSite=Lax`, `Secure` (in production).
- **Mandatory MFA for Privileged Roles**: `ADMIN`, `FINANCE`, and `COMPLIANCE` roles are rejected at `/api/bff/session` unless `mfaVerified` is `true`, mirrored by `AuthPolicy.CanAccessPrivilegedRoute` in `.NET`.
- **Rotating Refresh Tokens with Reuse Detection**: `AuthEndpoints` (`/api/v1/auth/refresh`) tracks `FamilyId` on `RefreshToken`. If a previously revoked token is replayed, the entire token family is revoked immediately.

## 3. Multi-Tenancy & Defence in Depth

1. **Application Layer (EF Core 10)**: `AppDbContext` applies a named `OrgIsolation` query filter (`x.OrgId == tenantContext.OrgId`) to every `IOrgScoped` entity.
2. **Database Layer (PostgreSQL RLS)**: `RlsSessionInterceptor` executes `SELECT set_config('app.org_id', @orgId, true)` on every opened PostgreSQL connection. All org-scoped tables in `infra/db/migrations/001`–`006` enforce `ENABLE ROW LEVEL SECURITY`.
3. **Public Marketplace Projection**: Active, unexpired listings (`status = 'ACTIVE'`) are explicitly readable across orgs without bypassing RLS on drafts, leads, leases, or financial tables.

## 4. Data & Financial Invariants

- **Physical `Property` ≠ Commercial `Listing`**: A physical unit exists once (`property`), while multiple concurrent or historical offers (`listing`) reference it.
- **Area & Basis Coupling**: Canonical storage is `decimal(12,2)` square feet, and `AreaBasis` (`CARPET`, `BUILT_UP`, `SUPER_BUILT_UP`, `PLOT`) is enforced whenever `AreaSqFt` is set.
- **Double-Entry Ledger**: `RentMath.IsTrialBalanceZero` verifies that every journal balances (`Sum(Debit - Credit) == 0`).
- **Segregated Client Money**: `TrustAccount.EnsureTrustSegregation` and `TrustAndSocietyEndpoints` reject deposits into `OPERATING` accounts (`422 Unprocessable Entity`).
- **Dual Approval on Payouts**: `Payout.Approve(approverUserId)` throws if `InitiatedById == approverUserId`.
- **Idempotency & Outbox**: Mutating endpoints use `IdempotencyEndpointFilter` (`Idempotency-Key` header, 24h replay window, payload hash conflict check) and write `EventOutbox` rows in the same DB transaction before `OutboxAndExpiryWorker` dispatches them.
