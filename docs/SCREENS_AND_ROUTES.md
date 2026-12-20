# PropSphere AI — Screens, Routes & User Journeys

## 1. Web Application Screens (`apps/web`)

| Screen / Route | Primary User | Key Capabilities & PRD Guardrails |
|---|---|---|
| `/` | Buyer / Renter | Intent-first entry (`Rent` / `Buy` / `Commercial` / `PG`), trust strip explaining expiring verification, verified active listings grid |
| `/search` | Buyer / Renter | Split list + keyboard-accessible Geo Pin Directory (WCAG 2.2 AA), URL-synced filters (`intent`, `q`, `verifiedOnly`), honest zero-result recovery |
| `/listings/[id]` | Buyer / Renter | Sticky facts rail, carpet-area basis (`CARPET` / `PLOT`), verification evidence drawer, charges breakdown, AI-staged media badge, OTP-gated lead CTA |
| `/post-property` | Owner / Agent | 5-field listing wizard with mandatory `AreaBasis` and real-time Fair-Housing copy blocker (`TRUST-05`) |
| `/compare` | Buyer / Renter | Side-by-side comparison matrix (up to 4 properties) keeping `AreaBasis` explicit |
| `/projects` | Buyer / Developer | RERA-registered developer inventory, possession dates, base carpet rates |
| `/deals` | Buyer / Agent | Offer negotiation status, live indicative EMI calculator (`FIN-01`), consent-gated screening notices |
| `/pms` | Property Manager | Phase 2 PMS Console: active leases, monthly rent roll, maintenance SLA queue |
| `/owner` | Landlord / Owner | Portfolio occupancy, latest net payout, monthly statements, dual-approval indicator (`ADM-02`) |
| `/society` | Resident / HOA | Active 6-digit visitor OTP passes (`FAC-02`), segregated `TRUST_CLIENT` deposit status (`DEP-01`) |
| `/admin/verification` | Listing Ops | Verification queue with `<4h` SLA target, expiry tracking, audit-logged decisions |
| Global `CopilotDrawer` | All Users | Bottom-docked AI Copilot pill → drawer bridged to `/api/bff/copilot` with anti-steering guardrails |

## 2. Accessibility & Responsive Standards (`TST-05`, `UX-01..04`)

- **Mobile 360px & Desktop Chrome**: Verified via Playwright (`apps/web/playwright.config.ts`).
- **WCAG 2.2 AA**: Zero critical `@axe-core/playwright` violations gated in CI, 2px `brand` focus rings (`:focus-visible`), `prefers-reduced-motion` support, and tabular numerals (`font-mono-tabular`) for all money and area figures.
