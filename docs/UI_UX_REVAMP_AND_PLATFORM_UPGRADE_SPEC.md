# PropSphere AI — UI/UX Revamp & Platform Upgrade Specification

| Field | Value |
|---|---|
| Document ID | `PSP-UI-REVAMP-v3.0` |
| Taxonomy Category | `Architecture / UI-UX / Auth / Admin / i18n` |
| Date | 2026-12-23 |
| Status | **Implemented & Verified** |
| Target Surface | `apps/web` (Next.js 16 App Router, React 19, Tailwind CSS v4, Framer Motion, `jose` JWT) |

---

## 1. Objectives & Design Philosophy

1. **Intentional Bento & Editorial Hierarchy:** Replace generic uniform card grids with a curated **Bento showcase**, subtle cursor/radial **spotlight** accents over solid WCAG-AA surfaces (`>= 4.5:1` contrast), and **Framer Motion** compositor-only transitions (`transform`, `opacity`, `useReducedMotion()`).
2. **20 Worthy, Realistic Seeded Properties:** Populate `src/lib/seed-data.ts` with **20 rich, realistic listings** across Tier-1 India (Bengaluru, Mumbai, Gurugram, Hyderabad, Pune), UAE (Dubai), UK (London), and US (Austin), spanning `SALE`, `RENT`, `LEASE_COMMERCIAL`, `PG`, and `PLOT` with custom visual property artwork, RERA/verification evidence, carpet/plot area basis, and full charges breakdowns.
3. **Authentication System (JWT + Google SSO):**
   - **JWT (`HS256` via `jose`)** stored inside an `HttpOnly; SameSite=Lax` BFF cookie (`ps_session`) — never exposed to browser JS memory (§8.2).
   - Separate **User Login** (`BUYER` / `OWNER` / `TENANT`) and **Admin Login** (`ADMIN` with mandatory MFA code verification).
   - **Google Sign-On (SSO):** Dedicated `/api/bff/auth/google` OIDC flow (uses `GOOGLE_CLIENT_ID` when configured, with a seamless local dev Google SSO sandbox mode).
4. **Admin Command Center (`/admin`):**
   - **Real Estate & Property Management:** Approve, verify, feature/promote, or suspend any of the 20+ listings; inspect PMS leases & rent status.
   - **CMS Studio:** Edit homepage hero headline, announcement strip, and featured locality spotlights in real time (persisted via `/api/bff/admin/cms`).
   - **Email Campaigns:** Compose, target segments (Buyers, Tenants, NRI Owners, Agency Leads), preview, and dispatch campaigns via `/api/bff/admin/campaigns` with delivery/open/CTR metrics.
   - **Verification Queue:** Dedicated `/admin/verification` ops workflow linked seamlessly.
5. **Multi-Language (`i18n`) & Multi-Currency:**
   - Instant header switcher supporting **English (`en`)**, **Hindi (`hi`)**, **Arabic (`ar`)**, and **Spanish (`es`)**, plus live currency toggle (`INR`, `AED`, `USD`, `GBP`).
6. **Visual Verification (`/screens`):**
   - Automated capture of **10 Desktop (`1440×900`)** and **10 Mobile (`390×844`)** screenshots saved to `/screens/desktop/` and `/screens/mobile/`.

---

## 2. Planned Route & Component Updates

| Area | Files |
|---|---|
| Design System Primitives (`shadcn/ui` pattern) | `src/lib/utils.ts`, `src/components/ui/button.tsx`, `src/components/ui/badge.tsx`, `src/components/ui/card.tsx`, `src/components/motion/MotionPrimitives.tsx` |
| Multi-Language & Currency | `src/lib/i18n.tsx` (`LocaleProvider`, `en`/`hi`/`ar`/`es` dictionaries, currency converter) |
| 20 Realistic Properties | `src/lib/seed-data.ts` + `src/lib/store.ts` (in-memory BFF store synced with Admin edits & CMS) |
| JWT & Google SSO | `src/lib/session-crypto.ts` (`jose` JWT sign/verify), `src/app/api/bff/session/route.ts`, `src/app/api/bff/auth/google/route.ts`, `src/app/login/page.tsx` |
| Admin Command Center | `src/app/admin/page.tsx` (Overview, Properties, CMS Studio, Email Campaigns), `src/app/api/bff/admin/route.ts` |
| Revamped Public & Portal Pages | `src/app/page.tsx` (Bento + Spotlight Home), `src/components/Navbar.tsx`, `src/components/ListingCard.tsx`, `src/app/search/page.tsx`, `src/app/listings/[id]/page.tsx` |
| Screenshot Suite | `apps/web/e2e/capture-screens.mjs` -> `/screens/desktop/01..10.png` & `/screens/mobile/01..10.png` |
