# PropSphere AI — Phased Implementation Tracker (v1.0 MVP Upgrade)

| Field | Value |
|---|---|
| Document ID | `PSP-PHASED-TRACKER-v1.0` |
| Taxonomy | `Planning / Roadmap / Execution Log` |
| Last Updated | 2026-12-23 |
| Current Active Phase | **Phase 2 — Split-Map Search, Wishlist, PDP Charts/Visit, Admin CRM Kanban & Feature Flags** |
| Next Up | **Phase 3 — Dedicated Tenant Portal (`/tenant`) & PMS Maintenance Kanban** |

---

## Master Phase Overview

| Phase | Scope | Status | Verification & Screens |
|---|---|---|---|
| **Phase 1** | .NET 10 `AddValidation()`, `AddRateLimiter()`, `TypedResults.ServerSentEvents` stream, C# 14 `field` validation, Next.js 16 `proxy.ts` route guard | **DONE** | `dotnet test` 27/27 · `next build` · E2E 6/6 · `screens/phase-1/` |
| **Phase 2** | Split-screen Map + Grid/List `layoutId` transitions, `/saved` Wishlist, PDP Price History & Visit Scheduler, Admin KPI Charts + CRM Kanban + Feature Flags | **IN PROGRESS** | `screens/phase-2/` |
| **Phase 3** | Dedicated Tenant Portal (`/tenant`) with Rent Pay & Receipt, Maintenance Work-Order Kanban on `/pms`, Inspection Condition Checklist | **PENDING** | `screens/phase-3/` |
| **Phase 4** | Streaming SSE AI RAG Copilot with inline mini-property cards, citations, 3-state spring drawer, and Admin RAG Knowledge Base Sync | **PENDING** | `screens/phase-4/` |

---

## Phase 1 — Completed (`screens/phase-1/`)
- [x] Added `.NET 10` `AddRateLimiter()` policies (`auth`, `ai`) and `AddValidation()` in `services/api/src/PropSphere.Api/Program.cs`
- [x] Added C# 14 `field` keyword property validation in `services/api/src/PropSphere.Api/Domain/AuthAndRbac.cs`
- [x] Added `TypedResults.ServerSentEvents` streaming endpoint `/api/v1/ai/stream` in `services/api/src/PropSphere.Api/Features/AiStreamEndpoints.cs`
- [x] Added Next.js 16 `apps/web/src/proxy.ts` for BFF cookie verification & security headers
- [x] Verified `dotnet test` (27/27), `npm run typecheck`, `npm run lint`, `npm run build`, `npm run test:e2e` (6/6)
- [x] Captured Phase 1 screenshots into `screens/phase-1/`

## Phase 2 — Detailed Checklist (Active)
- [ ] Add Saved/Wishlist state (`src/lib/saved-store.tsx`), heart toggle on `ListingCard`, and `/saved` User Portal page
- [ ] Upgrade `/search` with Grid / List / Split-Map view switcher using Framer Motion `layoutId` and interactive coordinate pins
- [ ] Upgrade `/listings/[id]` with Price History SVG chart, 360° Tour / Floor Plan tabs, and interactive Visit Slot Picker
- [ ] Upgrade `/admin` with Revenue/Occupancy KPI chart, CRM Lead Pipeline Kanban, and Feature Flags panel
- [ ] Double-check all tests, capture `screens/phase-2/`, update tracker & commit + push

## What To Do Next
After Phase 2 passes all checks and is pushed, proceed to **Phase 3** (Tenant Portal `/tenant` + PMS Maintenance Kanban).
