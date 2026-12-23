# PropSphere AI — Phased Implementation Tracker (v1.0 MVP Upgrade)

| Field | Value |
|---|---|
| Document ID | `PSP-PHASED-TRACKER-v1.0` |
| Taxonomy | `Planning / Roadmap / Execution Log` |
| Last Updated | 2026-12-23 |
| Current Active Phase | **Phase 4 — Streaming SSE AI RAG Copilot & Admin RAG Knowledge Sync** |
| Next Up | **Final Full-Stack Verification & Completion** |

---

## Master Phase Overview

| Phase | Scope | Status | Verification & Screens |
|---|---|---|---|
| **Phase 1** | .NET 10 `AddValidation()`, `AddRateLimiter()`, `TypedResults.ServerSentEvents` stream, C# 14 `field` validation, Next.js 16 `proxy.ts` route guard | **DONE** | `dotnet test` 27/27 · `next build` · E2E 6/6 · `screens/phase-1/` |
| **Phase 2** | Split-screen Map + Grid/List `layoutId` transitions, `/saved` Wishlist, PDP Price History & Visit Scheduler, Admin KPI Charts + CRM Kanban + Feature Flags | **DONE** | `next build` 20 routes · E2E 6/6 · `screens/phase-2/` |
| **Phase 3** | Dedicated Tenant Portal (`/tenant`) with Rent Pay & Receipt, Maintenance Work-Order Kanban on `/pms`, Inspection Condition Checklist | **DONE** | `next build` 21 routes · E2E 6/6 · `screens/phase-3/` |
| **Phase 4** | Streaming SSE AI RAG Copilot with inline mini-property cards, citations, 3-state spring drawer, and Admin RAG Knowledge Base Sync | **IN PROGRESS** | `screens/phase-4/` |

---

## Phase 3 — Completed (`screens/phase-3/`)
- [x] Built `/tenant` Tenant Portal (`apps/web/src/app/tenant/page.tsx`): Active Lease summary, 2-tap Rent Pay + Receipt, Autopay toggle, Maintenance Ticket intake, and Society Notices
- [x] Upgraded `/pms` (`apps/web/src/app/pms/page.tsx`): Interactive Maintenance Work-Order Kanban (`OPEN -> ASSIGNED -> IN_PROGRESS -> RESOLVED`) & Inspection Checklist summary
- [x] Added `Tenant` navigation link in `Navbar.tsx`
- [x] Captured 2 screenshots into `screens/phase-3/`

## Phase 4 — Detailed Checklist (Active)
- [ ] Upgrade `/api/bff/copilot` to return matched real mini-property cards from `SEED_LISTINGS` and source citations (e.g., Lease Clause / Society Bylaw) alongside anti-steering guardrails
- [ ] Upgrade `CopilotDrawer.tsx` with 3-state spring expansion (`Pill -> Compact -> Expanded`), quick-action chips, inline clickable mini-property cards, and citations
- [ ] Add **RAG Knowledge Base Sync** tab in `/admin` to upload/reindex PDF/Markdown docs into `pgvector`
- [ ] Double-check `dotnet test`, `python -m unittest`, `typecheck`, `lint`, `build`, `test:e2e`, capture `screens/phase-4/`, update tracker to **100% COMPLETE** & commit + push
