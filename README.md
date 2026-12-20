# PropSphere AI — Real Estate Discovery & Property Management Platform

Implementation of `PSP-PRD-v2.0-MASTER` (`docs/real-estate-and-property-mgmt-app-main.md`).

## Architecture Overview (§8)

- **Web & BFF (`apps/web`)**: Next.js 16 App Router (React 19, TypeScript, Tailwind CSS) acting as a Backend-for-Frontend (HttpOnly `Lax` session cookie, antiforgery, never exposing raw JWTs to browser memory).
- **Core API & Worker (`services/api`)**: .NET 10 LTS Minimal APIs (C# 14, EF Core 10, vertical slices via `MapGroup`) with PostgreSQL RLS + EF query filters, transactional outbox, idempotency keys, and market-config-driven compliance (`MarketProfile`, India-first).
- **AI Sidecar (`services/ai-sidecar`)**: Python FastAPI + LangGraph orchestration with anti-steering guardrails, prompt-injection defence, and tenant-scoped retrieval.
- **Infrastructure (`infra`)**: PostgreSQL 17 (+ PostGIS + pgvector), Redis, OpenSearch, and S3-compatible object storage (MinIO for local dev).

## Phase 1 Scope (§3.5 & §17)

Phase 1 activates ~40 of 153 entities for the **Trust Marketplace**:
- `LST` — Physical `Property` ≠ commercial `Listing`, `ListingVersion`, `DuplicateCluster`, `AvailabilityCheck` freshness engine, `AreaBasis` (`CARPET` / `BUILT_UP` / `SUPER_BUILT_UP` / `PLOT`).
- `MED` — Media pipeline contracts (EXIF/GPS strip, AV scan, perceptual hash, AI-staged on-image disclosure).
- `MKT` & `GEO` — Faceted search, split map/list, zero-result recovery, "also listed by" deduplication, saved searches, shortlists.
- `LEAD` — OTP-gated lead capture, explainable scoring, SLA routing, masked contact reveal.
- `TRUST` & `CMP` — Evidence-backed expiring verification, Fair-Housing copy classifier, `MarketProfile` (India RERA/DPDP: no raw Aadhaar).
- `ADM` & `BIZ` — Ops verification queue, dual-approval audit log, feature flags, plans & `canAccess` entitlements, promoted listing rules.
- `PLT` & `UX` — Transactional outbox, idempotency keys, PostgreSQL RLS, contrast-checked design tokens (§7.1).

## Local Development

```powershell
# 1. Start infrastructure (Postgres + PostGIS + pgvector, Redis, OpenSearch, MinIO)
docker compose -f infra/docker-compose.yml up -d

# 2. Run Next.js Web + BFF
cd apps/web
npm install
npm run dev

# 3. Run .NET 10 API (requires .NET 10 SDK)
cd services/api
dotnet restore
dotnet run --project src/PropSphere.Api

# 4. Run Python AI Sidecar
cd services/ai-sidecar
python -m venv .venv
.venv\Scripts\Activate.ps1
pip install -r requirements.txt
uvicorn app.main:app --reload --port 8001
```
