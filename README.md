# PropSphere AI — Real Estate Discovery & Property Management Platform

Implementation of `PSP-PRD-v2.0-MASTER` (`docs/real-estate-and-property-mgmt-app-main.md`).

## Documentation Suite

- [Architecture Overview](docs/ARCHITECTURE.md)
- [Repository Structure & Implemented Features](docs/STRUCTURE_AND_FEATURES.md)
- [Screens, Routes & User Journeys](docs/SCREENS_AND_ROUTES.md)
- [AI Sidecar Architecture & Guardrails](docs/AI_SIDECAR.md)
- [How to Run on Windows 11 & VS Code](docs/HOW_TO_RUN_WIN11_VSCODE.md)
- [Changing DB from SQLite to PostgreSQL](docs/CHANGING_DB_TO_POSTGRESQL.md)
- [Deploy to a Linux VPS](docs/DEPLOY_VPS.md)
- [Final As-Built PRD](docs/FINAL_IMPLEMENTED_PRD.md)
- [90-Day Global Expansion & Sales Plan](docs/90_DAY_EXPANSION_AND_SALES_PLAN.md)
- [Contributing Guide](CONTRIBUTING.md) · [Security Policy](SECURITY.md)

## Architecture Overview (§8)

- **Web & BFF (`apps/web`)**: Next.js 16 App Router (React 19, TypeScript, Tailwind CSS) acting as a Backend-for-Frontend with HMAC-SHA256 signed `HttpOnly; SameSite=Lax` session cookies, mandatory MFA gating for privileged roles, and WCAG 2.2 AA contrast-checked tokens.
- **Core API (`services/api`)**: .NET 10 LTS Minimal APIs (C# 14, EF Core 10, vertical slices via `MapGroup`) with PostgreSQL RLS + EF query filters (and a `DatabaseProvider=Sqlite` local dev toggle), transactional outbox + background expiry worker, idempotency keys, and `MarketProfile` (India-first).
- **AI Sidecar (`services/ai-sidecar`)**: Python FastAPI orchestration with anti-steering guardrails, prompt-injection sanitization, and tenant-scoped RAG validation.
- **Infrastructure (`infra`)**: PostgreSQL 17 (+ PostGIS + pgvector) with 6 versioned SQL migrations (`001`–`006`), Redis, OpenSearch, and MinIO.

## Implemented Surfaces & Domains

- **Marketplace & Trust (`LST`, `MED`, `MKT`, `GEO`, `LEAD`, `TRUST`, `BIZ`, `ADM`)**:
  - `/` (Home), `/search` (Split List + Keyboard Geo Directory), `/listings/[id]` (PDP), `/post-property` (Fair-Housing Guard), `/compare`, `/projects`, `/admin/verification`.
- **PMS, Rent Ledger, Inspections & Owner (`PMS`, `RCT`, `MNT`, `INS`, `OWN`, `ACC`, `PAY`)**:
  - `/pms` (Leases, Prorated Rent Roll, Double-Entry Ledger, Maintenance COI SLA), `/owner` (Statements & Dual-Approval Payouts), `/api/v1/webhooks/payments/{provider}` (HMAC + replay dedupe).
- **Deals, Screening, Trust Accounting & Society (`DEAL`, `FIN`, `TNT`, `DEP`, `SOC`, `FAC`, `AI`)**:
  - `/deals` (Offers, Indicative EMI, Consent-Gated KYC rejecting raw Aadhaar), `/society` (OTP Visitor Passes & Segregated Trust Accounts), `/api/bff/copilot` -> AI Sidecar.

## Local Development (SQLite Zero-Docker Mode or Docker Postgres)

```powershell
# Option A: Run .NET 10 API with local SQLite (no Docker/Postgres needed)
cd services/api
$env:DatabaseProvider="Sqlite"
dotnet run --project src/PropSphere.Api --urls http://localhost:5100

# Option B: Start full PostgreSQL + PostGIS + pgvector + Redis + OpenSearch + MinIO
docker compose -f infra/docker-compose.yml up -d

# Run Next.js Web + BFF (port 3000)
cd apps/web
npm install
npm run dev

# Run Python AI Sidecar (port 8001)
cd services/ai-sidecar
uvicorn app.main:app --reload --port 8001
```

## Verification Commands

```powershell
# .NET 10 xUnit suite (27 tests)
cd services/api && dotnet test

# Next.js typecheck, ESLint, unit tests, and production build
cd apps/web && npm run typecheck && npm run lint && npm test && npm run build

# Python AI sidecar guardrail tests
cd services/ai-sidecar && python -m unittest discover -s tests -v
```
