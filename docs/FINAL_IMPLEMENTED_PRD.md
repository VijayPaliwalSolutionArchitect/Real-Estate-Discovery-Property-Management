# PropSphere AI — Final As-Built Product & Engineering PRD

| Field | Value |
|---|---|
| Reference Specification | `PSP-PRD-v2.0-MASTER` ([real-estate-and-property-mgmt-app-main.md](real-estate-and-property-mgmt-app-main.md)) |
| Implementation Status | **Core Vertical Slices Implemented & Verified across Phases 1–4** |
| Stack | .NET 10 LTS Minimal API (C# 14, EF Core 10) + Next.js 16 App Router (React 19) + Python FastAPI AI Sidecar |
| Databases | Production: PostgreSQL 17 (+ PostGIS + `pgvector` + RLS) · Local Dev: SQLite (`DatabaseProvider=Sqlite`) |

---

## 1. Executive Summary

PropSphere AI implements a **trust-first real estate marketplace fused with a property-management operating system, trust accounting, society/HOA gate access, and an anti-steering AI copilot**. Every core domain invariant from `PSP-PRD-v2.0-MASTER` is enforced in code and verified by automated tests.

## 2. Implemented Capabilities by Domain

| Domain | PRD IDs | As-Built Implementation | Verification |
|---|---|---|---|
| **Property & Listing Registry** | `LST-01..07` | Physical `Property` ≠ commercial `Listing`, `AreaBasis` coupling invariant, `Listing` state machine, `AvailabilityCheck` freshness cadence (14d rent / 30d sale), auto-expiry worker | `DomainInvariantsTests`, `OutboxAndExpiryTests` |
| **Media Pipeline** | `MED-01..05` | Upload intent & completion requiring `AltText`, `ExifStripped == true`, AV scan status, perceptual hash, and `IsAiStaged` on-image disclosure flag | `MediaEndpoints` |
| **Marketplace & Geo** | `MKT-01..08`, `GEO-01..02` | Home, Split List + Keyboard-accessible Geo Directory (`/search`), PDP (`/listings/[id]`), Compare (`/compare`), Zero-result recovery, OpenSearch sync | `marketplace.spec.ts`, `next build` |
| **Leads & Trust** | `LEAD-01..06`, `TRUST-01..05` | 24h phone-hash dedupe, masked phone storage, expiring `PropertyVerification`, `FairHousingGuard` copy classifier (client + server), Ops queue (`/admin/verification`) | `DomainInvariantsTests`, `marketplace.spec.ts` |
| **Monetization & Billing** | `BIZ-01..04` | `MarketProfile`-driven plans, org entitlements, subscriptions, labelled "Promoted" badges | `BillingAndEntitlementsEndpoints` |
| **PMS, Rent & Maintenance** | `PMS-01..03`, `RCT-01..03`, `MNT-03` | Overlap-guarded leases, idempotent `/rent-run`, mid-month proration to the paisa, payment waterfall, double-entry `LedgerEntry`, fail-closed vendor COI check, `/pms` UI | `PmsLedgerTests` |
| **Trust Accounting & Deposits** | `DEP-01` | Segregated `TRUST_CLIENT` accounts; deposits into `OPERATING` accounts blocked (`422`) | `TrustAndSocietyEndpoints` |
| **Deals, Finance & Screening** | `DEAL-01`, `FIN-01`, `TNT-01..04`, `CMP-06` | Offers, indicative EMI calculator (`/deals`), consent-gated applications rejecting raw Aadhaar numbers, automatic `AdverseActionNotice` on decline | `DealsAndScreeningTests` |
| **Inspections, Owner & Tax** | `INS-02..03`, `OWN-01..03`, `ACC-02..03` | Offline inspection sync, dual-approval `Payout` (blocks same-actor approval), depreciation-adjusted move-out deductions, India TDS 194-IA, `/owner` UI | `OwnerDocsAndTaxTests` |
| **Projects & AVM Valuation** | `PRJ-01..03`, `VAL-01..02` | Developer price-sheet quote math, DB-enforced single allotment per unit, AVM gated by >=5 matching-basis comps, `/projects` UI | `ProjectsAndValuationTests` |
| **Society / HOA & Gate Access** | `SOC-01`, `FAC-02` | Association model, 6-digit OTP visitor passes, `/society` UI | `TrustAndSocietyEndpoints` |
| **AI Copilot & Guardrails** | `AI-01..07` | Bottom-docked `CopilotDrawer`, `/api/bff/copilot` bridge, Python AI Sidecar anti-steering refusal, prompt-injection stripping, tenant-scoped RAG validation | `test_guardrails.py` (4/4) |
| **Auth, Platform & CI** | `PLT-01..07`, `TST-01..05` | HMAC-SHA256 signed `HttpOnly` BFF cookies, MFA gate for privileged roles, rotating refresh tokens with reuse revocation, Idempotency filter, Outbox worker, GitHub Actions CI + Playwright/axe | `AuthRbacTests`, `WebhookAndMediaTests`, `ci.yml` |

## 3. Automated Test Summary

- **`.NET 10` (`services/api`)**: `dotnet test` — **27/27 passed**.
- **`Python` (`services/ai-sidecar`)**: `python -m unittest discover -s tests -v` — **4/4 passed**.
- **`Next.js 16` (`apps/web`)**: `npm run typecheck`, `npm run lint`, `npm test` (**2/2 passed**), and `npm run build` (**15 routes**) all **passed**.

## 4. Remaining Production External Integrations (Buy/Partner per PRD §3.4)

Before commercial launch, connect live credentials/adapters for:
1. **Payments**: Razorpay Route / Stripe Connect live API keys & webhook secrets.
2. **KYC & E-Sign**: DigiLocker/OKYC provider and Leegality/Signzy (India).
3. **Messaging**: Resend/SES email, DLT-registered SMS, and WhatsApp BSP.
4. **LLM Provider**: Connect LangGraph in `services/ai-sidecar` to your chosen zero-retention LLM endpoint.
