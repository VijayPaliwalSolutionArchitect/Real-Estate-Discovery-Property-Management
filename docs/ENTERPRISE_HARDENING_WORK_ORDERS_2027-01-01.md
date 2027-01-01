# PropSphere AI — Enterprise Hardening Work Orders (`2027-01-01`)

**Source:** Personal Projects — Enterprise-Grade Gap Report (`2027-01-01`)  
**Status:** Active Execution (MVP/Pilot → Production-Grade)  
**Target Architecture:** Fail-closed Auth + RLS FORCE + Verified Payments + Postgres/PostGIS + CI/Tests + Legal/RERA/DPDP Clearance

---

## P0 — Critical Security & Enforcement Wiring (Must Complete Before Real Money / PII)
- [ ] **WO-PS-01 — Fail-Closed Frontend Auth & Session Secret (`apps/web/src/app/api/bff/session/route.ts`)**:
  - Eliminate hardcoded fallback `BFF_SESSION_SECRET` (fail closed with `500` in production when missing).
  - Stop trusting client-supplied `role: "ADMIN"` during login; derive roles strictly server-side from verified credentials/allowlist.
  - Reject arbitrary 6-digit MFA codes; verify against configured `ADMIN_MFA_TOTP_SECRET` / strict server-side verification in production.
  - Remove prefilled demo passwords from `/login` UI.
- [ ] **WO-PS-02 — Authenticate Admin BFF Route (`apps/web/src/app/api/bff/admin/route.ts`)**:
  - Require verified HttpOnly JWT session cookie with `ADMIN` / `FINANCE` / `COMPLIANCE` role on all `GET` / `POST` / `PATCH` / `DELETE` handlers (`401`/`403` when missing/unauthorized).
- [ ] **WO-PS-03 — Backend Header Signing & Tenancy Fail-Closed (`services/api`)**:
  - Stop trusting unsigned `X-Org-Id` / `X-User-Id` headers in `Program.cs` outside explicit `IsDevelopment()` mode; require signed JWT/mTLS internal gateway secret (`INTERNAL_GATEWAY_SECRET`) in non-dev environments.
  - Enforce `ALTER TABLE ... FORCE ROW LEVEL SECURITY` in PostgreSQL migrations and add cross-tenant negative tests.
- [ ] **WO-PS-04 — Fail-Closed Payments & Webhook Signatures**:
  - Disable free subscription activation when payment gateway secrets are missing in production.
  - Enforce HMAC-SHA256 verification on Razorpay and Stripe webhooks (fail closed with `401`/`503` if secret unset).
- [ ] **WO-PS-05 — Honest SIMULATED Labeling**:
  - Clearly label seeded demo listings and sample verification badges as `SIMULATED` until live RERA/site-verification proof is integrated.

## P1 — Production Readiness & Operations
- [ ] Wire all UI portals (`/pms`, `/owner`, `/tenant`, `/society`, `/admin`) to live .NET 10 API endpoints.
- [ ] Verify fresh PostgreSQL + PostGIS + `pgvector` Docker image builds and reconciles EF Core & SQL migrations cleanly.
- [ ] Add Razorpay live reconciliation, cloud S3/R2 media pipeline, CRM workflows, observability (OpenTelemetry), and automated backups/staging.

## P2 — Scale, AI Evals & Legal
- [ ] Run automated AI anti-steering & PII golden-set evals in CI.
- [ ] Complete RERA & DPDP legal counsel review prior to commercial launch.
- [ ] Multi-market localization and compliance rollout (India first → UAE/UK/US).
