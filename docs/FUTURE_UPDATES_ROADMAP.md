# PropSphere AI — Future Updates & Production Roadmap

**Taxonomy:** `docs/FUTURE_UPDATES_ROADMAP.md`  
**Last Updated:** `2026-12-25T07:20:00+05:30`  
**Current Baseline:** `main` (`23e4086`) — Next.js 16.5 + .NET 10 API (SQLite dev / PostgreSQL+PostGIS prod)

---

## 1. Completed Baseline (Verified)
- **Marketplace & Geospatial (`MKT`, `GEO`)**: 20+ audited properties across India, UAE, UK, and US; Split Map / Grid / List views; Leaflet SRID 4326 map with Dark/Light tiles, Radius (`5–250 km`) & Polygon boundary filtering, and zero-result recovery.
- **Listing Lifecycle & Media (`LST`, `MED`, `TRUST`)**: `/post-property` wizard with `noValidate` + `FuturisticFieldError`, client-side HTML5 `<canvas>` EXIF GPS stripping, real-time Fair-Housing copy guard (`TRUST-05`), and live persistence to `/listings/[id]`, `/search`, and `/admin/verification`.
- **Auth & Dual Theme (`SEC`, `UX`)**: JWT + HttpOnly BFF session persistence, Google SSO, Dark (Azure Blue) default + Light/Amber (`#0f0b0a` / `#ff8a3d` / `#ffb547`) theme, and 375px mobile-verified responsive navigation.

---

## 2. Phase Next-A: Cloud Media, Payments & Live Persistence
1. **Object Storage Media Pipeline (`MED-03`)**:
   - Replace client-side `data:image/jpeg` payloads with presigned S3 / Cloudflare R2 / Azure Blob uploads after client-side EXIF stripping, plus server-side ClamAV/magic-byte verification and blurhash placeholders.
2. **PostgreSQL + PostGIS Production Cutover (`INFRA-01`)**:
   - Switch `DatabaseProvider` from `Sqlite` to `Postgres` using `Npgsql` + `NetTopologySuite` (`ST_DWithin`, `ST_Contains`) so Radius & Polygon queries execute natively in PostGIS at scale.
3. **Real Payment Gateway Integration (`RCT-04`)**:
   - Wire Razorpay (India UPI/cards) and Stripe (UAE/UK/US) webhooks into the double-entry trust accounting ledger with idempotency keys and automated TDS/VAT invoice PDFs.

---

## 3. Phase Next-B: Enterprise PMS, Inspections & AI Copilot 2.0
1. **Offline-First Inspection Sync (`INS-03`)**:
   - Add IndexedDB queue + background sync for room-by-room condition checklists and timestamped move-in/move-out photo comparisons.
2. **AI Copilot Streaming & Tool Calling (`AI-03`)**:
   - Upgrade `/api/bff/copilot` to true token-by-token SSE streaming backed by pgvector semantic listing search, rent-yield calculators, and anti-steering guardrails.
3. **Automated Scheduled Alerts (`MKT-09`)**:
   - Cron/worker digest emails for saved searches (instant, daily, weekly) integrated with Admin Email Campaigns.

---

## 4. Phase Next-C: Growth, SEO & Multi-Region Compliance
1. **Programmatic City/Locality SEO Pages (`GROWTH-01`)**:
   - Server-rendered localized landing pages for Tier-1 India, Dubai, London, and US micro-markets (paired with `docs/90_DAY_EXPANSION_AND_SALES_PLAN.md`).
2. **RERA / DLD / Fair-Housing Audit Exports (`ADM-07`)**:
   - One-click signed CSV/PDF compliance exports of verification evidence, SLA metrics, and immutable audit logs.
