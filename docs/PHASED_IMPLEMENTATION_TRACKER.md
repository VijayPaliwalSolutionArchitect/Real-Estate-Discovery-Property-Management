# PropSphere AI — Phased Implementation Tracker (v1.0 MVP Upgrade)

| Field | Value |
|---|---|
| Document ID | `PSP-PHASED-TRACKER-v1.0` |
| Taxonomy | `Planning / Roadmap / Execution Log` |
| Last Updated | 2026-12-23 |
| Current Active Phase | **Phase 3 — Dedicated Tenant Portal (`/tenant`) & PMS Maintenance Kanban** |
| Next Up | **Phase 4 — Streaming SSE AI RAG Copilot & Admin RAG Knowledge Sync** |

---

## Master Phase Overview

| Phase | Scope | Status | Verification & Screens |
|---|---|---|---|
| **Phase 1** | .NET 10 `AddValidation()`, `AddRateLimiter()`, `TypedResults.ServerSentEvents` stream, C# 14 `field` validation, Next.js 16 `proxy.ts` route guard | **DONE** | `dotnet test` 27/27 · `next build` · E2E 6/6 · `screens/phase-1/` |
| **Phase 2** | Split-screen Map + Grid/List `layoutId` transitions, `/saved` Wishlist, PDP Price History & Visit Scheduler, Admin KPI Charts + CRM Kanban + Feature Flags | **DONE** | `next build` 20 routes · E2E 6/6 · `screens/phase-2/` |
| **Phase 3** | Dedicated Tenant Portal (`/tenant`) with Rent Pay & Receipt, Maintenance Work-Order Kanban on `/pms`, Inspection Condition Checklist | **IN PROGRESS** | `screens/phase-3/` |
| **Phase 4** | Streaming SSE AI RAG Copilot with inline mini-property cards, citations, 3-state spring drawer, and Admin RAG Knowledge Base Sync | **PENDING** | `screens/phase-4/` |

---

## Phase 2 — Completed (`screens/phase-2/`)
- [x] Saved/Wishlist (`src/lib/saved-store.tsx`), heart toggle on `ListingCard`, and `/saved` User Portal page
- [x] Upgraded `/search` (`SearchClient.tsx`) with Grid / List / Split-Map `layoutId` switcher & interactive geospatial price pins
- [x] Upgraded `/listings/[id]` (`PdpInteractiveExtras.tsx`) with Price History SVG chart, 360° Tour / Floor Plan tabs, and Visit Slot Picker
- [x] Upgraded `/admin` with CRM Lead Pipeline Kanban and Platform Feature Flags (`ADM-05`)
- [x] Captured 4 screenshots into `screens/phase-2/`

## Phase 3 — Detailed Checklist (Active)
- [ ] Build `/tenant` Tenant Portal: Active Lease card, Pay Monthly Rent modal + Receipt, Maintenance Ticket intake, Society Notices
- [ ] Upgrade `/pms` with interactive Maintenance Work-Order Kanban (`OPEN -> ASSIGNED -> IN_PROGRESS -> RESOLVED`) & Inspection Checklist
- [ ] Add `Tenant` link in `Navbar.tsx`
- [ ] Double-check `dotnet test`, `typecheck`, `lint`, `build`, `test:e2e`, capture `screens/phase-3/`, update tracker & commit + push

## What To Do Next
After Phase 3 passes all checks and is pushed, proceed to **Phase 4** (Streaming SSE AI RAG Copilot + Admin RAG Knowledge Sync).
