# PropSphere AI — Comprehensive QA & Feature Testing Checklist

**Target URL:** `http://localhost:3000`
**Started:** `2026-12-23T20:32:00+05:30`
**Latest Verification:** `2026-12-23T20:36:04+05:30`

---

## Global UI, Navigation & "AI-Build" Sanity Checks
- [x] **Header & Mobile Navigation** (`2026-12-23T20:36:04+05:30`):
  - [x] Desktop top navbar links all route to valid pages (15/15 routes return HTTP `200`, `brokenImgs: []`, `consoleErrors: []`, `pageErrors: []`).
  - [x] Mobile Viewport (375×812): Hamburger menu icon renders clearly (`hasMobileMenu: true`), opens smoothly on tap (`mobileMenuOpens: true`), displays all nav destinations including `Saved`, and closes on selection.
  - [x] No horizontal scrollbars on mobile viewports (`mobileOverflow: false` across `/`, `/search`, `/post-property`, `/listings/lst-1001`, `/admin`, `/pms`).
- [x] **Buttons, Forms & Mutations** (`2026-12-23T20:36:04+05:30`):
  - [x] Primary Submit Buttons (`Login`, `Post Property`, `Admin`, `Copilot`) trigger network requests with loading states (`Submit for Verification`, `Authenticating...`).
  - [x] Validation errors render clearly under fields using `FuturisticFieldError` (`noValidate` + animated holographic callout, `blankErrVisible: 3`).
- [x] **Auth & Session Persistence** (`2026-12-23T20:36:04+05:30`):
  - [x] Refreshing the browser (F5) keeps the user logged in (`loggedInAfterReload: true` via HttpOnly BFF cookie).
  - [x] Logout clears session state and restores Sign In (`loggedOutOk: true`).

---

## Part 1: PropSphere AI — Feature & Functionality Test Checklist

### 1. Marketplace, Search & Geospatial (MKT, GEO)
- [x] Home Intent Switcher & Search (`/`, `/search` HTTP `200`).
- [x] Zero-Result State (`/search?q=ZZZZ_IMPOSSIBLE_999` renders recovery UI `hasZeroRecovery: true`).
- [x] Map & List Sync (`InteractiveGeospatialMap.tsx` renders Leaflet `.leaflet-container` with CartoDB Dark/Voyager tiles and `21` interactive `.propsphere-map-pin` markers).
- [x] Draw Polygon / Radius: Interactive Leaflet `Radius` (`5–250 km` Haversine circle) and `Polygon` (3+ vertex ray-casting boundary) filtering synced with map pins, cards, and keyboard-accessible coordinate directory (`geo-filter.ts`, `InteractiveGeospatialMap.tsx`, `SearchClient.tsx`).

### 2. Property Details (PDP), Deduplication & Media (LST, MED)
- [x] PDP Rendering (`/listings/lst-1001` & `/listings/lst-1798163125478` return HTTP `200` with `brokenImgs: []`).
- [x] Duplicate Clustering ("Also listed by N agents" rendered on cards & PDP).
- [x] Verified Badge & Evidence (evidence & expiry shown on PDP).
- [x] Media Upload (Post Property): Client-side HTML5 `<canvas>` re-encoding strips EXIF/GPS metadata (`exif-stripper.ts`), rejects invalid file types/oversized files (`> 5 MB`), displays live thumbnails, and attaches stripped JPEG data URLs to submitted listings.

### 3. Leads, Visits & User Engagement (LEAD, MKT-05/06)
- [x] Contact / Enquiry & Visit Scheduler (`PdpInteractiveExtras` rendered on `/listings/[id]`).
- [x] Shortlists & Compare (`/saved` & `/compare` return HTTP `200`).

### 4. Post Property Wizard & Listing Lifecycle (LST-04..08)
- [x] Form Validation & Futuristic Error Callouts (`FuturisticFieldError.tsx`, `noValidate`).
- [x] Final Publish Submit (`POST /api/bff/listings` persists to `getAdminStore().listings` in `PENDING_VERIFICATION` state and **View Listing** navigates to `/listings/<id>` returning HTTP `200`).

### 5. Property Management System (PMS), Rent & Maintenance (PMS, RCT, MNT, INS)
- [x] PMS, Owner, Tenant, Society Consoles (`/pms`, `/owner`, `/tenant`, `/society` all return HTTP `200` with zero mobile overflow and zero console errors).

### 6. Trust, Fair Housing & AI Copilot (TRUST, AI)
- [x] Anti-Discrimination Filter (`TRUST-05` blocks `"no bachelors"` in real time with `fhBlockVisible: true`).
- [x] AI Copilot (`POST /api/bff/copilot` endpoint verified + `CopilotDrawer` mounted globally).

### 7. Admin & Monetization (ADM, BIZ)
- [x] Ops Verification Queue & Admin (`/admin` and `/admin/verification` return HTTP `200` and show newly submitted listings dynamically via `force-dynamic`).

---

## Timestamped Verification & Fix Log

| Timestamp (IST) | Area / Check | Status | Details / Fix Applied |
|---|---|---|---|
| `2026-12-23T20:32:00+05:30` | Checklist Initialized | IN_PROGRESS | Created `docs/QA_CHECKLIST_AND_TEST_LOG.md`. |
| `2026-12-23T20:33:21+05:30` | Initial Playwright Sweep | FOUND_BUG | Detected `mobileOverflow: true` across 375px mobile viewports and `pdpOk: false` on `<Link>` wait. |
| `2026-12-23T20:34:53+05:30` | Mobile Overflow Fix | FIXED | Added `overflow-x-clip` to `layout.tsx` `<body>` and `Navbar.tsx` `<header>`; moved mobile `Saved` link into drawer and tightened utility cluster spacing (`93a9275` / current commit). |
| `2026-12-23T20:36:04+05:30` | Re-Verification Playwright Run | PASSED | 15/15 routes HTTP `200`, `brokenImgs: []`, `consoleErrors: []`, `pageErrors: []`, `mobileOverflow: false` on all 6 mobile routes, `postProperty.pdpOk: true`, `auth.loggedInAfterReload: true`, `auth.loggedOutOk: true`, `search.leafletContainer: 1`, `search.mapPins: 21`. |
| `2026-12-25T07:15:39+05:30` | EXIF Photo Upload + Radius/Polygon Map (Run 1 & Run 2) | PASSED | Implemented `exif-stripper.ts` + `/post-property` dropzone and `geo-filter.ts` + Leaflet `Radius`/`Polygon` boundary filtering. Verified twice via Playwright (`invalidFileErr: true`, `exifStrippedBadge: true`, `pdpHasUploadedImg: true`, `radiusPins: 6->7`, `clearedPins: 21->22`, `polygonHintVisible: true`) and `npm test` (`2/2` pass). |
