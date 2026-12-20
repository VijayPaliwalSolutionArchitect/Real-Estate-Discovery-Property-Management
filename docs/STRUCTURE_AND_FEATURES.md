# PropSphere AI — Repository Structure & Implemented Features

## 1. Repository Layout

```text
.
├── .github/workflows/ci.yml          # CI: .NET 10, Next.js 16 + Playwright/axe, Python tests
├── .vscode/                          # Recommended extensions & VS Code tasks
├── .env.example                      # Environment template (DatabaseProvider, Postgres, Redis, S3)
├── README.md                         # Quickstart & overview
├── docs/
│   ├── real-estate-and-property-mgmt-app-main.md  # Master PRD v2.0 (PSP-PRD-v2.0-MASTER)
│   ├── ARCHITECTURE.md               # System topology, BFF auth, RLS, invariants
│   ├── STRUCTURE_AND_FEATURES.md     # This file
│   ├── HOW_TO_RUN_WIN11_VSCODE.md    # Windows 11 + VS Code local setup
│   ├── CHANGING_DB_TO_POSTGRESQL.md  # Switching SQLite -> PostgreSQL + PostGIS + RLS
│   ├── DEPLOY_VPS.md                 # Production VPS deployment guide
│   └── FINAL_IMPLEMENTED_PRD.md      # As-built PRD & verification matrix
├── infra/
│   ├── docker-compose.yml            # Postgres 17 (pgvector/PostGIS), Redis 7.4, OpenSearch, MinIO
│   └── db/migrations/
│       ├── 001_phase1_core_schema.sql
│       ├── 002_phase2_pms_core.sql
│       ├── 003_phase3_4_trust_society.sql
│       ├── 004_deals_finance_screening.sql
│       ├── 005_inspections_owner_docs_acc.sql
│       └── 006_projects_valuation_shortlists.sql
├── services/
│   ├── api/                          # .NET 10 LTS Minimal API + EF Core 10 + xUnit (27 tests)
│   │   ├── PropSphere.slnx
│   │   ├── Directory.Build.props
│   │   ├── global.json
│   │   ├── src/PropSphere.Api/
│   │   │   ├── Domain/               # Aggregates, state machines, math & compliance guards
│   │   │   ├── Features/             # Vertical-slice MapGroup endpoints (/api/v1/*)
│   │   │   ├── Infrastructure/       # AppDbContext, RLS, Idempotency, OutboxWorker, DevSeedData
│   │   │   └── Program.cs
│   │   └── tests/PropSphere.Api.Tests/
│   └── ai-sidecar/                   # Python FastAPI AI Sidecar + guardrail tests (4 tests)
│       ├── app/main.py
│       ├── requirements.txt
│       └── tests/test_guardrails.py
└── apps/web/                         # Next.js 16 App Router + React 19 + Tailwind CSS + Playwright
    ├── e2e/marketplace.spec.ts       # Playwright E2E + axe-core WCAG AA checks
    ├── playwright.config.ts
    └── src/
        ├── app/                      # 15 routes (UI pages + BFF route handlers)
        ├── components/               # Navbar, ListingCard, CopilotDrawer
        └── lib/                      # domain.ts, session-crypto.ts, seed-data.ts, unit tests
```

## 2. Implemented Features by Surface

### Web Pages (`apps/web/src/app`)
| Route | Purpose |
|---|---|
| `/` | Intent-first marketplace Home (Rent / Buy / Commercial / PG), trust strip, verified listings |
| `/search` | Split List + Keyboard-accessible Geo Directory (WCAG 2.2 AA), URL-synced filters, zero-result recovery |
| `/listings/[id]` | Property Detail Page: verification evidence & expiry, carpet-area basis, charges breakdown, AI-staged disclosure, OTP lead CTA |
| `/post-property` | Owner/Agent listing wizard with required `AreaBasis` and live Fair-Housing copy check |
| `/compare` | Side-by-side comparison matrix (up to 4 properties) with explicit area basis |
| `/projects` | RERA-registered developer projects & base carpet rates |
| `/deals` | Offers, live indicative EMI calculator, and consent-gated screening notices |
| `/pms` | Phase 2 PMS Console: active leases, monthly rent roll, maintenance SLA queue |
| `/owner` | Owner Portal: occupancy, net payouts, monthly statements, dual-approval indicator |
| `/society` | Society/HOA: active visitor OTP passes & segregated trust deposit status |
| `/admin/verification` | Listing Verification Ops Queue with SLA target & expiration tracking |

### BFF Route Handlers (`apps/web/src/app/api/bff`)
- `GET/POST/DELETE /api/bff/session` — HMAC-SHA256 signed `HttpOnly` cookie + MFA gate.
- `GET/POST /api/bff/listings` — Proxies to `.NET` API with deterministic seed fallback & Fair-Housing pre-check.
- `POST /api/bff/copilot` — Bridges `CopilotDrawer` to Python AI Sidecar (`port 8001`) with offline anti-steering fallback.

### .NET 10 Minimal API Endpoints (`services/api`)
- **Listings (`/api/v1/listings`)**: Cursor-paginated active search, Fair-Housing-checked creation, availability re-confirmation (`LST-07`).
- **Leads & Trust (`/api/v1/leads`, `/api/v1/trust`)**: 24h phone-hash deduplication, explainable lead scoring, masked phone storage, Fair-Housing copy endpoint.
- **Media (`/api/v1/media`)**: Upload intent & completion requiring `AltText`, `ExifStripped == true`, AV scan status, perceptual hash, and `IsAiStaged` flag.
- **Billing (`/api/v1/billing`)**: Market plans, org entitlements, and subscriptions.
- **Admin Ops (`/api/v1/admin/verification-queue`)**: Queue listing and approval/rejection creating expiring `PropertyVerification` + immutable `AuditLog`.
- **PMS (`/api/v1/pms`)**: Overlap-guarded leases, idempotent `/rent-run` with mid-month proration & double-entry `LedgerEntry` posting, maintenance tickets.
- **Deposits & Society (`/api/v1/deposits`, `/api/v1/society`)**: Segregated trust-account enforcement (`DEP-01`), 6-digit OTP visitor passes (`FAC-02`).
- **Auth (`/api/v1/auth`)**: Rotating refresh tokens with `FamilyId` reuse revocation.
- **Webhooks (`/api/v1/webhooks/payments/{provider}`)**: Constant-time HMAC-SHA256 verification for Razorpay/Stripe + replay deduplication.
- **Deals, Finance & Screening (`/api/v1/deals`, `/api/v1/finance`, `/api/v1/applications`)**: Offers, EMI estimate, consent-gated applications rejecting raw Aadhaar, automatic `AdverseActionNotice` on decline.
- **Inspections, Owner & Accounting (`/api/v1/inspections`, `/api/v1/owner`, `/api/v1/accounting`)**: Offline inspection sync, dual-approval payouts, depreciation deduction math, India TDS 194-IA calculator.
- **Projects & Valuation (`/api/v1/projects`, `/api/v1/valuation`)**: Price-sheet quotes, conflict-guarded unit allotments, AVM gated by >=5 matching-basis comps.
