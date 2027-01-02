# PropSphere AI — Backend Audit & Production Hardening (`2027-01-02`)

**Scope:** `services/api/src/PropSphere.Api/**`, `apps/web/src/app/api/**`, `apps/web/src/lib/**`  
**Status:** 10 Concrete Issues Identified · 3 Resolved in This Pass · 7 Queued  
**Taxonomy:** `docs/BACKEND_AUDIT_AND_HARDENING_2027-01-02.md` (companion to `ENTERPRISE_HARDENING_WORK_ORDERS_2027-01-01.md` & `DEPLOY_VPS.md`)

---

## Executive Summary

| ID | Severity | Category | Status | Location |
| --- | --- | --- | --- | --- |
| `PS-01` | P0 | Cross-Tenant Rent Run Leak | **Fixed** | `services/api/src/PropSphere.Api/Features/PmsEndpoints.cs:105` |
| `PS-02` | P0 | Phone Index Crash / Input Guard | **Fixed** | `services/api/src/PropSphere.Api/Features/LeadsAndTrustEndpoints.cs:38` |
| `PS-03` | P1 | Uncaught Webhook JSON Exception | **Fixed** | `services/api/src/PropSphere.Api/Features/WebhooksEndpoints.cs:57` |
| `PS-04` | P0 | Unauthenticated `CreateLeadAsync` Tenant Check | Open (Backlog) | `LeadsAndTrustEndpoints.cs` |
| `PS-05` | P0 | Split-Brain In-Memory Admin Store | Open (Backlog) | `apps/web/src/lib/admin-store.ts`, `api/bff/admin/route.ts` |
| `PS-06` | P0 | Google OIDC Callback Not Implemented | Open (Backlog) | `apps/web/src/app/api/bff/auth/google/route.ts` |
| `PS-07` | P0 | File-Backed Settings Vault | Open (Backlog) | `apps/web/src/lib/settings-store.ts` |
| `PS-08` | P1 | Refresh Token Endpoint Missing Access JWT Issuance | Open (Backlog) | `services/api/src/PropSphere.Api/Features/AuthEndpoints.cs` |
| `PS-09` | P1 | DB Fallback & Missing Rate Limit Policies | **Partial (Prod DB Fail-Closed Fixed)** | `services/api/src/PropSphere.Api/Program.cs` |
| `PS-10` | P1 | PostgreSQL RLS Policy & Migration Parity | Open (Backlog) | `Program.cs`, `docs/CHANGING_DB_TO_POSTGRESQL.md` |

---

## Detailed Findings & Remediation

### `PS-01` · P0 · Cross-Tenant Data Leak in `RunMonthlyRentAsync`
- **Issue:** `RunMonthlyRentAsync` verified `tenant.OrgId` was present, then queried `db.Leases.Where(l => l.Status == LeaseStatus.Active ...)` **without filtering by `l.OrgId == tenant.OrgId.Value`**. In SQLite or any non-RLS connection, one organization's rent run generated invoices and ledger entries for *every* organization's leases.
- **Fix Applied:** Added explicit `.Where(l => l.OrgId == tenant.OrgId.Value && ...)` tenant filter.

### `PS-02` · P0 · `ArgumentOutOfRangeException` on Short Phone Input in `CreateLeadAsync`
- **Issue:** `req.ContactPhoneE164[^4..]` threw an unhandled 500 error for any phone shorter than 4 characters, with no empty-input validation on `ContactName` or `ContactPhoneE164`.
- **Fix Applied:** Added explicit `400 Bad Request` validation and safe masking fallback (`masked:****`).

### `PS-03` · P1 · Uncaught `JsonException` in Payment Webhook Handler
- **Issue:** `JsonDocument.Parse(rawBody)` in `WebhooksEndpoints.cs` was not wrapped in `try/catch`, returning `500` instead of `400 Bad Request` on malformed signed payloads.
- **Fix Applied:** Caught `JsonException` and returned RFC 9457 `400 Bad Request`.

### `PS-04` · P0 · Lead Consent Encryption Placeholder
- **Issue:** `ContactPhoneEnc` currently stores only `masked:{last4}` rather than AES-GCM encrypted ciphertext tied to tenant/consent reveal workflow (`LEAD-06`).

### `PS-05` · P0 · Split-Brain In-Memory `admin-store.ts`
- **Issue:** `apps/web/src/app/api/bff/admin/route.ts` mutates `getAdminStore()` in Node memory instead of calling the .NET Core API database, causing verification/CMS/campaign state to diverge and reset on restart.

### `PS-06` · P0 · Google OIDC `/callback` Exchange Missing
- **Issue:** `apps/web/src/app/api/bff/auth/google/route.ts` returns Google's authorization URL when `GOOGLE_CLIENT_ID` is set, but there is no `/callback` handler yet to validate `state`/CSRF, exchange the `code`, verify the ID token, and persist the DB user.

### `PS-07` · P0 · File-Backed `settings-vault.enc.json`
- **Issue:** Migrate `settings-store.ts` to an encrypted PostgreSQL table / secret manager and add CSRF + secret revocation endpoints.

### `PS-08` · P1 · `/api/v1/auth/refresh` Only Returns `refreshToken`
- **Issue:** `RefreshAsync` rotates the DB `RefreshToken` hash with reuse-detection family revocation, but does not mint/return a signed short-lived access JWT.

### `PS-09` · P1 · Prod DB Fallback & Missing Rate Limiters on Leads/Webhooks
- **Fixed (DB Fallback):** `Program.cs` now fails closed outside `Development` when neither `ConnectionStrings:DefaultConnection` nor `DATABASE_URL` is configured (removed silent hardcoded Postgres fallback in non-dev environments).
- **Remaining:** Only `auth` and `ai` fixed-window policies exist in `Program.cs`. Add rate limits on `/api/v1/leads` and `/api/v1/webhooks`.

### `PS-10` · P1 · PostgreSQL RLS & Disposable Staging E2E Verification
- **Issue:** Verify `RlsSessionInterceptor` + PostgreSQL RLS policies against a real PostgreSQL 16 + PostGIS database in CI rather than relying solely on SQLite dev mode.
