# PropSphere AI — Real Estate Discovery & Property Management Platform
## Master Product Requirements Document (v2.0)

| Field | Value |
|---|---|
| Document ID | `PSP-PRD-v2.0-MASTER` |
| Date | 2026-12-20 |
| Status | **Specification — target state. Not implemented.** Supersedes `PropSphere AI v1.0 MVP` PRD |
| Working title | PropSphere AI (trademark clearance pending — do not publish as final brand) |
| Architecture | .NET 10 LTS Minimal APIs (C# 14, EF Core 10) + Next.js 16.x App Router (React 19) |
| Data | PostgreSQL 17/18 + PostGIS + pgvector + Redis + object storage |
| Owner | Vijay Paliwal (Product + Architecture) |
| Scope discipline | This is a 24-month target architecture covering **three products** (marketplace, PMS, community ops). §3.5 gates what gets built when. Do not build all 153 entities. |
| Version note | Pin exact SDK/framework versions at kickoff (`global.json`, `package.json`). Feature claims below marked ⚠ must be re-verified against release notes at kickoff. |

---

## 0. How to read this document

- **§2** is the gap audit of your v1.0 — read this first, it is the "what I forgot" answer.
- **§5** is the canonical domain model. Everything else depends on it. Get this wrong and the rest is unfixable.
- **§6** is the requirement matrix: **178 requirements across 31 domains**, each with a stable ID for sign-off and ticket linkage.
- **§7** is the UI/UX pro program (tokens, components, page-level upgrades, field/mobile, print, accessibility).
- **§8–§14** are engineering, AI, data, API, compliance and non-functional contracts.
- **§17** is the phased plan. **Phase 1 activates ~40 of 153 entities.**
- Every compliance statement marked **[verify]** requires counsel/CA sign-off in the target jurisdiction before that market activates. Nothing in this document is legal advice.

---

## 1. Executive summary

### 1.1 Vision
PropSphere AI is a **trust-first property marketplace fused with a full property-management operating system**. Discovery (buy/rent/commercial/plots/PG) generates demand; the PMS (leases, rent ledger, deposits, maintenance, inspections) and community ops (society/HOA, amenities, visitors) retain supply and create recurring revenue; an agentic copilot compresses both into conversation.

The strategic insight your v1.0 missed: **marketplaces alone are a commodity; marketplaces that also run the building's money and maintenance are infrastructure.** Supply that runs its rent roll on you does not churn to a competitor portal.

### 1.2 The 15 most important things missing from v1.0

| # | Missing | Why it is fatal |
|---|---|---|
| 1 | **§6 data schema was a placeholder** — zero entities defined | Nothing can be built, reviewed or estimated |
| 2 | **`Property` (physical) vs `Listing` (offer) not separated** | Same flat listed by 5 agents = 5 "properties"; no dedupe, no comps, no history, no trust |
| 3 | **No verification, freshness or expiry engine** | Stale/fake listings are the #1 reason users abandon property portals |
| 4 | **No trust / client-money accounting** | Holding tenant deposits & owner rent in your operating account is illegal in UK/US/AU and audit-fatal everywhere |
| 5 | **No deposit protection / scheme integration** | UK 30-day prescribed-information duty; US state caps & interest; AU bond lodgement |
| 6 | **No tenant-screening law layer** | US FCRA permissible purpose + adverse-action notices; HUD criminal-record guidance; India police verification |
| 7 | **No Fair Housing / anti-discrimination controls** — including AI steering | Discriminatory filters, "bachelors not allowed" copy, or an AI that steers by protected class = lawsuits, delisting |
| 8 | **No AML/KYC programme** | Real estate is a designated high-risk AML sector in UK/UAE/EU and increasingly India |
| 9 | **No business model** — pricing, plans, entitlements, billing, dunning | "Production-ready" with no revenue mechanics |
| 10 | **Society / HOA / association engine absent** | The single biggest India wedge and the strongest lock-in; also US condo/HOA market |
| 11 | **No accounting core** (double-entry, GST/VAT/TDS, e-invoicing, owner statements) | A rent "ledger" that is not a ledger cannot be audited or filed from |
| 12 | **No platform discipline** — jobs, outbox, idempotency, RLS, observability, migrations, testing | Rent runs twice, webhooks duplicate, tenants see each other's leases |
| 13 | **No media/privacy pipeline** | EXIF GPS leaks a tenant's home address; no AV scan; AI-staged photos undisclosed |
| 14 | **No AI guardrails, tenant-scoped RAG, or evals** | Cross-tenant lease leakage and hallucinated legal answers are catastrophic, not "bugs" |
| 15 | **No offline field capability** | Inspections happen in basements and new builds with no signal; guards need a gate app |

### 1.3 Three technical landmines in v1.0 (corrected in §8)

1. **"JWT access token in memory" + Next.js RSC** — server components and route handlers cannot read browser memory. Authenticated SSR will silently render logged-out. Fix: BFF cookie pattern (§8.3).
2. **`SameSite=Strict` refresh cookie + Google SSO** — the top-level cross-site return from Google will not carry a `Strict` cookie. Login loops. Fix: `Lax` for the web session cookie + `Strict` only for sensitive mutation cookies, plus antiforgery (§8.3).
3. **"API p95 < 120 ms" for PostGIS + faceted search** — not achievable cold, at scale, with joins. Fix: tiered SLOs (§14.1). Also: glassmorphic cards over aurora gradients routinely fail WCAG 4.5:1 (§7.1).

---

## 2. Gap audit — v1.0 → v2.0

| Area | v1.0 state | Gap | v2.0 IDs |
|---|---|---|---|
| Data model | Placeholder, no entities | 153-entity model, invariants, keys, indexes | §10 |
| Property identity | "Property" only | Property/Project/Building/Unit/LandParcel hierarchy; ownership records | LST-01..03 |
| Listing | Implicit = property | Separate Listing + versions + lifecycle + expiry + dedupe | LST-04..09 |
| Verification | "verified badge" (undefined) | Criteria, evidence, expiry, re-verification, ops queue | TRUST-01..03 |
| Freshness | Absent | Availability re-check, auto-expire, sold detection | LST-07..08 |
| Attributes | BHK/sqft/furnishing | Per-intent/type attribute sets; carpet vs built-up vs super-built-up; regional units | §5.4, LST-03 |
| New projects | Absent | Developer inventory, price sheets, floor-rise/PLC, payment plans, RERA | PRJ-01..04 |
| Media | "gallery, 360, video" | EXIF strip, AV scan, re-encode, watermark, floor-plan OCR, staging disclosure | MED-01..05 |
| Search | "smart search" | Search platform, ranking, typo/synonym, facets, zero-result ops | MKT-01..08 |
| Map | bbox + POI | Clustering, draw-polygon, isochrone, URL state, a11y alternative | GEO-01..05 |
| Valuation | price history chart | AVM + comps + confidence + provenance; no fabricated data | VAL-01..04 |
| Leads | enquiry + kanban | OTP verification, scoring, routing, SLA, dedupe, spam | LEAD-01..06 |
| Buyer journey | stops at "site visit" | Offers, negotiation, earnest money, due diligence, milestones, closing | DEAL-01..05 |
| Mortgage | EMI calculator | Eligibility, pre-approval, lender marketplace, doc checklist | FIN-01..03 |
| Tenant onboarding | "KYC vault" | Application, co-occupants, screening, FCRA adverse action, decision audit | TNT-01..05 |
| Lease | templates + reminders | Parties, terms, escalation, lock-in, break, addenda, holdover, jurisdiction packs | PMS-01..07 |
| Rent | invoices + late fee | Schedule, proration, charge waterfall, arrears aging, collections, mandates | RCT-01..08 |
| Deposits | "tracking" | Segregated trust account, protection scheme, deductions, disputes, returns | DEP-01..04 |
| Owner | "analytics" | Owner statements, expense approval, payouts, tax docs | OWN-01..04 |
| Maintenance | Kanban + vendor | SLA, emergency, entry notice/consent, quotes/approvals, preventive, assets, COI | MNT-01..07 |
| Inspections | room photos | Templates, condition scoring, tenant sign-off, depreciation-based deductions | INS-01..03 |
| Society/HOA | absent | Members, charges, budgets, corpus, meetings, votes, notices, audits | SOC-01..06 |
| Facilities | absent | Amenity booking, visitor passes, gate/guard app, parking, access log | FAC-01..04 |
| Documents | e-sign "integration" | Template merge, versioning, legal validity, vault ACL, redaction, expiry | DOC-01..05 |
| Payments | "gateway hooks" | Mandates/autopay, split settlement, reconciliation, chargebacks, offline capture | PAY-01..05 |
| Accounting | "master ledger" | Double-entry, periods, GST/VAT/TDS, e-invoice, credit notes, exports | ACC-01..05 |
| Trust/fraud | absent | Duplicate-photo detection, scam patterns, report/takedown, blocklist | TRUST-04..06 |
| Compliance | RERA ID field only | Per-market packs: RERA/GST/TDS, UK EPC/Right-to-Rent/Tenant Fees, US FHA/FCRA/lead paint, UAE Trakheesi/Ejari, AU bond | CMP-01..07 |
| Privacy | absent | Consent, DSAR, retention, residency, Aadhaar handling, vendor register | CMP-05..07 |
| AI | tool-calling copilot | Orchestration, tenant-scoped RAG, injection defence, **anti-steering**, evals, cost, HITL | AI-01..09 |
| Admin | 6 sections | Data-grid discipline, dual approval, audit diff, ops queues, migration tools | ADM-01..06 |
| Monetization | **absent** | Plans, entitlements, metering, billing, dunning, trials, seats | BIZ-01..04 |
| Analytics/SEO | absent | Tracking plan, funnel, programmatic SEO, feeds/IDX, warehouse | ANA-01..05 |
| Platform | rate limit + CORS | Jobs, outbox, idempotency, RLS, cache, search sync, versioning, observability, DR | PLT-01..09 |
| Testing | absent | Pyramid, property/concurrency/isolation tests, load, a11y, AI evals | TST-01..06 |
| Ops/business | absent | Seed supply, listing ops, support SLA, data migration, training | OPS-01..04 |
| UX | aesthetic paragraph | Tokens, contrast rules, state kit, field offline, print, admin density, motion budget | UX-01..10 |

---

## 3. Strategy, scope and guardrails

### 3.1 Market decision (v1.0 left this open — decided here)

| Option | Compliance load | Supply acquisition | Time to revenue | Verdict |
|---|---|---|---|---|
| **India first** (RERA/GST/Razorpay/UPI) | Medium, fragmented by state | High — no MLS, portals are stale, society ops unsolved | Fastest | **Phase 1** |
| UAE/GCC | Medium (Trakheesi, Ejari, RERA card) | Medium, broker-driven | Medium | Phase 3 |
| UK | High (EPC, deposit schemes, Tenant Fees, CMP/redress, AML) | Medium | Medium | Phase 3 |
| US | **Very high** (MLS/IDX licensing, FCRA, FHA, 50-state landlord law, trust accounting) | Low without MLS deals | Slowest | Phase 4 |
| AU/SG | High | Low | Slow | Phase 5 |

**Decision:** India-first, but **market-config-driven from day one** (`MarketProfile` controls currency, units, tax, legal pack, document templates, payment methods, listing rules). Never hard-code a market. Adding UK/US later is a compliance pack + adapters, not a re-platform.

### 3.2 Integrity guardrails (non-negotiable, extend to every surface incl. AI)
1. **No fabricated inventory, prices, comps, reviews, occupancy or "X people viewing this" counters.** Empty states are honest.
2. **No discriminatory targeting, filtering, ranking or copy** — protected characteristics are not queryable, not rankable, not inferable (§6 TRUST-05, §9.4).
3. **Verified badges expire** and are evidence-backed; auto-hide on expiry.
4. **AI never gives legal, tax or investment advice**; it summarises documents with citations and routes to a professional.
5. **AI-staged / AI-enhanced photos are labelled** on the image itself, not in fine print.
6. **Client money is never mixed with operating money** (§6 DEP-01).
7. **Every price is shown with its basis** — carpet/built-up area, charges included/excluded, brokerage, taxes.

### 3.3 Non-goals (explicit)
Short-term/vacation rental channel manager (Airbnb sync); mortgage origination (refer, don't lend); title insurance underwriting; construction ERP; IoT/BMS control loops; native consumer apps before 25k MAU; blockchain title registry; automated eviction decisions.

### 3.4 Build / Buy / Defer

| Capability | Decision | Trigger to revisit |
|---|---|---|
| Payments, mandates, payouts | Buy: Razorpay Route + Stripe Connect | — |
| E-sign | Buy: Leegality/Signzy (IN), DocuSign (intl) | — |
| KYC/identity | Buy: DigiLocker/OKYC provider; **never store raw Aadhaar number** | — |
| Screening/credit | Buy per market (US: FCRA-compliant CRA) | US activation |
| Geocoding/maps | Buy: Mapbox + OSM; self-host tiles at scale | >2M map loads/mo |
| Search | Buy/self-host OpenSearch or Typesense | Day one (Postgres FTS is not enough) |
| Email/SMS/WhatsApp | Buy: Resend/SES + DLT-registered SMS + WhatsApp BSP | — |
| Accounting export | Buy connectors (Tally/Zoho/Xero/QBO); **build the ledger** | — |
| Trust accounting | **Build** (double-entry, audited) | Day one of PMS |
| Society/HOA engine | **Defer** | 3 signed societies OR 500 managed units |
| AVM | **Defer** | ≥5,000 verified comps in one city |
| MLS/IDX | **Defer** | Signed US MLS agreement |
| Native field app | **Defer** → offline PWA first | 20 field users OR store-presence requirement |
| Short-term rentals | Won't do | — |

### 3.5 Scope discipline
Phase 1 = **Marketplace + Verification + Leads + Admin + Monetization**. PMS-lite (lease + rent invoice + receipt + maintenance ticket) ships Phase 2. Trust accounting, deposits, screening, society, AVM and multi-market are later phases with hard gates. **Do not activate an entity group before its phase.**

### 3.6 Monetization (absent from v1.0)

| Line | Model | Phase |
|---|---|---|
| Agent/broker subscription | Tiered monthly: listings, leads, featured credits, seats | 1 |
| Featured & boosted listings | Credit packs, locality-priced, labelled "Promoted" | 1 |
| Owner self-list | Free core; paid verification & boost | 1 |
| PMS SaaS | Per-unit/month, tiered by units; society per-flat/month | 2 |
| Payments take rate | Convenience fee on rent/deposit rails (where legal — **UK Tenant Fees Act bans tenant fees [verify]**) | 2 |
| Transaction services | Legal/title check, inspection, loan referral (RESPA-compliant in US [verify]) | 3 |
| Data & API | Locality reports, valuation API, partner feeds | 4 |

---

## 4. Requirement scope map

| Domain | Prefix | Rows | Phase | Primary role |
|---|---|---|---|---|
| Property & listing registry | LST | 9 | 1 | Listing Ops |
| Projects & developer inventory | PRJ | 4 | 3 | Developer |
| Media pipeline | MED | 5 | 1 | Platform |
| Marketplace & discovery | MKT | 8 | 1 | Buyer/Renter |
| Geospatial | GEO | 5 | 1 | Platform |
| Valuation & market data | VAL | 4 | 4 | Analyst |
| Leads, visits, CRM | LEAD | 6 | 1 | Agent |
| Offers & transaction | DEAL | 5 | 3 | Buyer/Agent |
| Mortgage & finance | FIN | 3 | 3 | Buyer |
| Applications & screening | TNT | 5 | 3 | Manager |
| Lease lifecycle | PMS | 7 | 2 | Manager |
| Rent ledger & collections | RCT | 8 | 2 | Finance |
| Deposits & trust accounting | DEP | 4 | 3 | Finance |
| Maintenance, vendors, assets | MNT | 7 | 2 | Manager |
| Inspections | INS | 3 | 2 | Inspector |
| Society / HOA | SOC | 6 | 4 | Association |
| Amenities, visitors, access | FAC | 4 | 4 | Resident/Guard |
| Owner portal & payouts | OWN | 4 | 2 | Landlord |
| Documents & e-sign | DOC | 5 | 2 | Manager |
| Payments & reconciliation | PAY | 5 | 2 | Finance |
| Accounting & tax | ACC | 5 | 3 | Accountant |
| Trust, fraud, fair housing | TRUST | 6 | 1 | Compliance |
| Compliance & privacy | CMP | 7 | 1→5 | Compliance |
| AI copilot & agents | AI | 9 | 2→4 | All |
| Admin command center | ADM | 6 | 1 | Admin |
| Monetization & entitlements | BIZ | 4 | 1 | Admin |
| Analytics, SEO, growth | ANA | 5 | 1→3 | Growth |
| Platform engineering | PLT | 9 | 1 | Platform |
| Verification & testing | TST | 6 | 1 | QA |
| Business ops & migration | OPS | 4 | 1 | Ops |
| Design system & UX | UX | 10 | 1 | Design |
| **Total** | **31** | **178** | | |

---

## 5. Canonical domain model (get this right first)

### 5.1 Property ≠ Listing
- **`Property`** — a physical thing that exists once: a unit, a parcel, a shop. Immutable identity, canonical address, geo, attributes. Never deleted, only archived.
- **`Listing`** — a commercial offer about a Property by a Party (owner/agent/developer), with intent (SALE/RENT/LEASE_COMMERCIAL/PG), price, terms, media, lifecycle. A Property can have **many Listings over time** and **several concurrent** (sale + rent, or 3 agents).
- **`DuplicateCluster`** — perceptual-hash + address + geo + attribute similarity groups concurrent listings; the UI shows "Also listed by 2 agents" instead of 3 fake results.
- **`ListingVersion`** — every price/status/attribute change is versioned; powers price history and audit.

### 5.2 Physical hierarchy
`Project/Society → Building/Tower → Floor → Unit` and separately `LandParcel → Subdivision → Plot`. Commercial suites are Units with `UnitKind=COMMERCIAL`. Mixed-use projects carry both. Association (society/HOA) attaches to Project, not to Listing.

### 5.3 State machines

**Listing:** `DRAFT → PENDING_VERIFICATION → ACTIVE → UNDER_OFFER → CLOSED(SOLD/RENTED) → ARCHIVED`, plus `WITHDRAWN`, `EXPIRED`, `REJECTED`, `SUSPENDED`. Auto-expire after N days without an `AvailabilityCheck` (N per market, default 30 sale / 14 rent). Reactivation requires a fresh check.

**Lease:** `DRAFT → PENDING_SIGNATURE → ACTIVE → RENEWAL_OFFERED → RENEWED | NOTICE_SERVED → ENDED → SETTLED`, plus `TERMINATED`, `DISPUTED`, `HOLDOVER`.

**Maintenance:** `REPORTED → TRIAGED → ASSIGNED → QUOTED → APPROVED → IN_PROGRESS → RESOLVED → VERIFIED → CLOSED`, plus `REJECTED`, `ESCALATED`, `TENANT_CHARGEABLE_PENDING`.

**Application:** `STARTED → SUBMITTED → SCREENING → DECISION_PENDING → APPROVED | DECLINED | WITHDRAWN` (declined **must** emit an adverse-action record where FCRA applies).

**Transaction:** `OFFER → NEGOTIATION → AGREED → EARNEST_PAID → DUE_DILIGENCE → FINANCING → REGISTRATION → CLOSED | FALLEN_THROUGH`.

### 5.4 Area & unit canonicalisation
Canonical storage: **square feet, `decimal(12,2)`**, plus `AreaBasis ∈ {CARPET, BUILT_UP, SUPER_BUILT_UP, PLOT}` and `LoadingPercent`. UI renders the market's preferred unit (sqft/sqmt/sqyd/acre/hectare/cent/guntha/marla/kanal) with the basis always visible. **RERA markets must display carpet area prominently [verify].** Price-per-area comparisons normalise on the same basis only — never compare carpet to super-built-up.

### 5.5 Attribute sets per intent/type
Apartment/villa/independent-house/plot/commercial-office/retail/warehouse/industrial/agricultural/PG-bed/student-housing each get a typed attribute schema (JSONB validated by schema-per-kind, not free-form). Examples: carpet/built-up, floor & total floors, facing, age, ownership (freehold/leasehold/co-op), parking (covered/open/none + count), lift, power backup, water supply, furnishing, pet policy, accessibility features, commercial CAM/escalation/lock-in/fit-out/power kVA/clear height, PG sharing/food/notice/deposit.

---

## 6. Functional requirements (178)

### 6.1 LST — Property & listing registry (9)
| ID | Requirement |
|---|---|
| LST-01 | Property registry with canonical address, geocode, parcel/unit identity; fuzzy-address + geo dedupe on create; merge tool with audit |
| LST-02 | Project/Building/Floor/Unit and LandParcel hierarchy; parent-child listings; mixed-use support |
| LST-03 | Typed attribute schemas per `UnitKind`/intent (§5.5); canonical area + basis + loading %; validation rejects unknown keys |
| LST-04 | Listing as separate aggregate: intent, party, price basis, terms, media, lifecycle; concurrent sale+rent allowed |
| LST-05 | `ListingVersion` + `ListingStatusEvent` immutable history; price history public where market permits |
| LST-06 | Duplicate clustering (perceptual hash + address + geo + attributes) with "also listed by" UI and ops merge queue |
| LST-07 | Freshness engine: `AvailabilityCheck` cadence, owner/agent one-tap re-confirm, decay scoring, auto-expire, sold detection |
| LST-08 | Bulk import (CSV/XLSX) with schema validation, dry-run report, row errors, idempotent re-import, rollback |
| LST-09 | Ownership records with document evidence and share %; transfer history; conflict flags when two parties claim ownership |

### 6.2 PRJ — Projects & developer inventory (4)
| ID | Requirement |
|---|---|
| PRJ-01 | Developer project entity: RERA/registration IDs, approvals (CC/OC), possession date, amenities, towers, unit matrix |
| PRJ-02 | Unit-level inventory with facing/floor/size; availability states; booking/allotment; no double-allotment (DB constraint) |
| PRJ-03 | Versioned price sheets: base rate, floor-rise, PLC, parking, club, corpus, GST, stamp duty; effective-dated; quote from sheet |
| PRJ-04 | Construction-linked payment plans, demand letters, delay/interest disclosure; buyer ledger per unit |

### 6.3 MED — Media pipeline (5)
| ID | Requirement |
|---|---|
| MED-01 | Upload pipeline: MIME sniff, AV scan, size/dimension caps, re-encode, **EXIF/GPS strip**, perceptual hash, AVIF/WebP variants, blurhash |
| MED-02 | Ordering, alt-text requirement, captioning, watermarking, face/number-plate blur option; rights/consent record per asset |
| MED-03 | Floor-plan processing: OCR of room labels + optional vectorisation; area cross-check against declared carpet area (flag mismatch) |
| MED-04 | 360° tour + video: external embeds (Matterport/Kuula/YouTube) or hosted transcode with captions; lazy-loaded, poster-first |
| MED-05 | **AI-staged/enhanced imagery flagged on-image**; unedited original retained for verification; takedown/DMCA workflow |

### 6.4 MKT — Marketplace & discovery (8)
| ID | Requirement |
|---|---|
| MKT-01 | Search platform (OpenSearch/Typesense) synced from Postgres via outbox; typo tolerance, synonyms (2BHK/2 BHK/two-bed), locality autocomplete, transliteration |
| MKT-02 | Faceted search with counts, URL-synced state, canonical rules for crawlable facets, cursor pagination, sort strategies |
| MKT-03 | Ranking model: relevance × verification × freshness × completeness × responsiveness; **protected attributes never features**; documented & tunable |
| MKT-04 | Zero-result recovery (relax filters, suggest adjacent localities) + zero-result dashboard feeding supply acquisition |
| MKT-05 | Saved searches with instant/daily/weekly alerts, dedupe, price-drop/new/back-on-market triggers, fatigue caps, quiet hours |
| MKT-06 | Shortlists: private + **shared with family/colleagues**, comments, votes, weighted compare matrix (≤4), visit tracking, notes |
| MKT-07 | PDP: gallery, floor plan, tour, verified badge with evidence, price history, charges breakdown, locality insights, similar/compare, contact/visit CTA |
| MKT-08 | Owner self-list (FSBO) flow with ownership verification, spam controls, owner dashboard, upgrade-to-agent path |

### 6.5 GEO — Geospatial (5)
| ID | Requirement |
|---|---|
| GEO-01 | PostGIS geography (SRID 4326) + GiST indexes; `ST_DWithin` radius; polygon parcels; approximate pin until verified (privacy) |
| GEO-02 | Map search: clustering, bbox debounce, draw-polygon, price pins, list/map sync, mobile bottom-sheet, URL state, marker caps |
| GEO-03 | Commute isochrones (drive/transit/walk) from a saved destination; "≤30 min to office" search |
| GEO-04 | Layers: schools/catchments, transit, hospitals, flood/seismic zone, airport noise, zoning/master-plan, CRZ/green-belt where licensed |
| GEO-05 | Locality polygons + aliases; canonical locality pages; geocode confidence stored; manual pin correction with audit |

### 6.6 VAL — Valuation & market data (4)
| ID | Requirement |
|---|---|
| VAL-01 | Comp store from verified closed transactions + listings, with **provenance and confidence**; no synthetic comps ever |
| VAL-02 | AVM with comparable selection, adjustments, confidence interval and "not an appraisal" disclaimer; disabled below data threshold |
| VAL-03 | Locality analytics: price/sqft trend, days-on-market, absorption, rental yield, inventory months — methodology published |
| VAL-04 | Affordability suite: EMI, rent-vs-buy, stamp duty/registration by state, total cost of ownership incl. maintenance/tax |

### 6.7 LEAD — Leads, visits, CRM (6)
| ID | Requirement |
|---|---|
| LEAD-01 | Lead capture with OTP phone verification, bot defence, rate limits, dedupe by phone+property+window |
| LEAD-02 | Lead scoring (intent, budget fit, engagement, responsiveness) — explainable, no protected attributes |
| LEAD-03 | Routing rules: locality specialist, round-robin, load-balanced, performance-weighted; SLA timers; auto-reassign on breach |
| LEAD-04 | Agent workspace: pipeline kanban, activity log, call/WhatsApp/email logging with consent, templates, next-best-action |
| LEAD-05 | Visit scheduling: agent calendar, slots, in-person vs video, reminders, reschedule, no-show tracking, post-visit feedback |
| LEAD-06 | Anti-spam: contact-detail masking until consent, no scraping of owner contacts, audit of every contact reveal |

### 6.8 DEAL — Offers & transaction (5)
| ID | Requirement |
|---|---|
| DEAL-01 | Offer/counter-offer thread with terms, conditions, expiry, e-accept; full audit; no binding claim without counsel-approved templates |
| DEAL-02 | Earnest money/token booking with escrow reference, receipt, refund rules, forfeiture terms per market [verify] |
| DEAL-03 | Due-diligence checklist: title, encumbrance, approvals, tax receipts, society NOC, litigation; per-item status + document link |
| DEAL-04 | Transaction milestones with owners, dates, reminders, document requirements; fall-through reason analytics |
| DEAL-05 | Closing pack: sale deed draft, stamp duty/registration appointment, TDS challan guidance, mutation/khata follow-up tasks |

### 6.9 FIN — Mortgage & finance (3)
| ID | Requirement |
|---|---|
| FIN-01 | Eligibility engine (income, obligations, LTV, tenure, rate) + pre-approval indicator; clearly indicative, not a lender offer |
| FIN-02 | Lender/product comparison marketplace with disclosure of referral compensation; **RESPA compliance in US [verify]** |
| FIN-03 | Loan application tracking with document checklist, co-applicant, status webhooks from lender, disbursement milestones |

### 6.10 TNT — Applications & screening (5)
| ID | Requirement |
|---|---|
| TNT-01 | Rental application: occupants, guarantor, employment/income, references, pets, vehicles, move-in date; autosave + resume |
| TNT-02 | Identity/KYC per market: DigiLocker/OKYC (IN — **no raw Aadhaar storage**), ID + address proof, Right to Rent (UK) [verify] |
| TNT-03 | Screening via licensed provider with **permissible purpose + written consent**; FCRA (US) adverse-action notice workflow [verify] |
| TNT-04 | Decision engine is **assistive only**: affordability ratio + policy rules; human decision recorded with reason; no protected-attribute inputs |
| TNT-05 | Police/tenant verification (IN cities requiring it) and society move-in NOC tracking; export pack for authorities |

### 6.11 PMS — Lease lifecycle (7)
| ID | Requirement |
|---|---|
| PMS-01 | Jurisdiction lease packs: IN leave-&-license, UK AST, US residential lease, AU RTA, UAE Ejari — templates + required clauses [verify] |
| PMS-02 | Parties: tenants, co-tenants, guarantors, landlord, manager; joint-and-several flag; signature order |
| PMS-03 | Terms: start/end, rent, deposit, lock-in, notice, break clause, escalation (%/flat, anniversary), rent-free, holdover |
| PMS-04 | Charge catalogue: base rent, CAM/maintenance, parking, storage, pet rent, utilities responsibility matrix, repair responsibility matrix |
| PMS-05 | Addenda: pets, parking, alterations, subletting, right-of-entry notice period; versioned and signed |
| PMS-06 | Renewals: automated offers at 90/60/30 days, rent-increase caps per market (rent control/stabilisation) [verify], e-sign renewal |
| PMS-07 | Move-in/move-out workflow: checklist, keys, meter readings, welcome pack, utility transfers, deposit return clock starts |

### 6.12 RCT — Rent ledger & collections (8)
| ID | Requirement |
|---|---|
| RCT-01 | Rent schedule generation with mid-period proration, escalation application, concessions; **idempotent monthly run** |
| RCT-02 | Invoices with sequential per-series numbering, tax lines, due date, grace period, attachments; immutable once issued |
| RCT-03 | Payment allocation waterfall (fees → interest/late → oldest principal → current) with manual override + reason + audit |
| RCT-04 | Late fees with **jurisdiction caps and grace rules** [verify]; waiver workflow; never compound illegally |
| RCT-05 | Arrears: aging buckets, dunning ladder (reminder → notice → escalation), payment plans, promise-to-pay, write-off approval |
| RCT-06 | Autopay mandates: UPI Autopay/eNACH (IN), ACH/SEPA/card (intl); mandate consent, pre-debit notice, retry & revoke |
| RCT-07 | Offline payments: cash/cheque/UPI-ref capture with proof, reconciliation, **cheque-bounce workflow** (NI Act 138, IN) [verify] |
| RCT-08 | Tenant ledger is **double-entry** per tenancy; credits, refunds, advances, deposits kept in distinct control accounts |

### 6.13 DEP — Deposits & trust accounting (4)
| ID | Requirement |
|---|---|
| DEP-01 | **Segregated trust/client account ledger**; every tenant deposit and owner rent receipt traceable to a trust transaction; never commingled |
| DEP-02 | Deposit protection scheme integration + prescribed-information deadlines (UK 30 days), bond lodgement (AU), state caps/interest (US) [verify] |
| DEP-03 | Deductions with photo evidence, **depreciation-adjusted** (not replacement cost), tenant dispute window, ADR route |
| DEP-04 | Deposit return SLA per jurisdiction, partial refunds, interest, statement to tenant and owner, audit-ready export |

### 6.14 MNT — Maintenance, vendors, assets (7)
| ID | Requirement |
|---|---|
| MNT-01 | Ticket intake (tenant/app/WhatsApp/inspector) with category, priority, media, location, consent to enter |
| MNT-02 | SLA by priority incl. 24×7 emergency triage; breach alerts; escalation matrix; tenant status visibility |
| MNT-03 | Vendor registry: licence, insurance/COI expiry (fail-closed assignment), ratings, rates, service areas, compliance docs |
| MNT-04 | Quotes → approval thresholds (owner approval above ₹X) → work order → completion photos → tenant verification → invoice |
| MNT-05 | Preventive maintenance plans (lift AMC, DG, water tank, pest, fire extinguisher, HVAC) with recurrence, checklists, certificates |
| MNT-06 | Asset register: serial, warranty, install date, location, depreciation, AMC link, spares; QR scan to open asset history |
| MNT-07 | Cost allocation: owner vs tenant responsibility rules, tenant-chargeable repairs with evidence and dispute path |

### 6.15 INS — Inspections (3)
| ID | Requirement |
|---|---|
| INS-01 | Templated room-by-room checklists with condition scoring, meter readings, key handover, timestamped geotagged photos |
| INS-02 | **Offline-first** capture with background sync, conflict resolution, and tamper-evident photo metadata |
| INS-03 | Tenant sign-off + dispute window; move-out comparison report; depreciation-based deduction proposal → DEP-03 |

### 6.16 SOC — Society / HOA (6)
| ID | Requirement |
|---|---|
| SOC-01 | Association entity: registration, bye-laws, member/owner register, share certificates, tenant members, parking allocation |
| SOC-02 | Association billing: per-sqft/flat/slab charges, interest policy, sinking/corpus fund, common-area income, budgets vs actual |
| SOC-03 | Meetings: AGM/EGM notices, quorum, agenda, minutes, resolutions, **voting/polls with eligibility & audit** |
| SOC-04 | Notices/circulars, resident directory (**privacy-gated, opt-in**), complaint forum with moderation, emergency contacts |
| SOC-05 | Statutory & compliance register: fire NOC, lift licence, insurance, water tests, audit reports with expiry alerts |
| SOC-06 | Association accounting: double-entry, audited annual accounts export, member statements, arrears dashboard |

### 6.17 FAC — Amenities, visitors, access (4)
| ID | Requirement |
|---|---|
| FAC-01 | Amenity inventory + booking slots, capacity, cancellation rules, charges, no-show policy |
| FAC-02 | Visitor pre-approval + gate pass with OTP/QR, expected-visitor list, delivery/staff management, entry/exit log |
| FAC-03 | Guard app (offline-tolerant, low-bandwidth, large targets, local language): scan pass, log entry, panic alert, shift handover |
| FAC-04 | Access audit: who entered, when, authorised by whom; retention per privacy policy; smart-lock integration optional |

### 6.18 OWN — Owner portal & payouts (4)
| ID | Requirement |
|---|---|
| OWN-01 | Portfolio dashboard: occupancy, rent collected, arrears, expenses, net yield, vacancy days, documents |
| OWN-02 | Monthly owner statement PDF: rent, expenses, management fee, tax deducted, net payout; itemised with source documents |
| OWN-03 | Payout runs: schedule, hold rules (reserve balance), bank verification, settlement reconciliation, failure retry |
| OWN-04 | Approvals inbox: maintenance quotes, rent concessions, lease renewals, price changes; delegation & thresholds |

### 6.19 DOC — Documents & e-sign (5)
| ID | Requirement |
|---|---|
| DOC-01 | Template engine with merge fields, jurisdiction packs, versioning, preview, and counsel-approved clause library |
| DOC-02 | E-sign integration with audit trail, signer authentication, order, reminders; ESIGN/UETA/eIDAS/IN Aadhaar-eSign validity [verify] |
| DOC-03 | Encrypted vault with per-document ACL (owner/tenant/manager/association), access log, watermarking, redaction |
| DOC-04 | Expiry & renewal alerts: leases, licences, insurance, COI, compliance certificates, mandates |
| DOC-05 | Extraction pipeline: OCR + structured extraction of lease/EC/title/invoices into typed fields **with human confirmation** |

### 6.20 PAY — Payments & reconciliation (5)
| ID | Requirement |
|---|---|
| PAY-01 | Provider abstraction: Razorpay (IN: UPI/cards/netbanking/eNACH), Stripe (intl); **zero card data stored**, tokenised methods only |
| PAY-02 | Split settlement/marketplace payouts (Route/Connect) with sub-merchant KYC, fees, refunds and reserve handling |
| PAY-03 | Webhook inbox: signature verification, **idempotent dedupe**, replay tooling, out-of-order tolerance, dead-letter queue |
| PAY-04 | Nightly reconciliation: gateway settlements ↔ invoices ↔ ledger ↔ bank; exception queue with owner and SLA |
| PAY-05 | Refunds, partial refunds, chargebacks/disputes with evidence bundle (invoice, receipt, lease, delivery/entry proof) |

### 6.21 ACC — Accounting & tax (5)
| ID | Requirement |
|---|---|
| ACC-01 | Double-entry ledger, chart of accounts, financial periods with locking, accrual/cash views, trial balance must be zero (CI invariant) |
| ACC-02 | Tax engine per market: GST (commercial rent, brokerage, under-construction), VAT, sales tax; RCM cases; effective-dated rates [verify] |
| ACC-03 | Withholding: TDS on property sale (194-IA), rent (194-IB), contractor payments; challan/certificate tracking; US 1099-K/MISC [verify] |
| ACC-04 | Statutory documents: tax invoices, credit notes, e-invoicing (IRP/IRN where applicable), sequential numbering per series |
| ACC-05 | Exports/connectors: Tally/Zoho/Xero/QuickBooks, GST/VAT return packs, owner tax statements, audit export |

### 6.22 TRUST — Verification, fraud, fair housing (6)
| ID | Requirement |
|---|---|
| TRUST-01 | Verification levels with published criteria: identity, ownership, licence, physical/site, price, media; evidence + expiry + re-check |
| TRUST-02 | Agent/agency licence verification (RERA agent no., CEA, state licence, Trakheesi permit where required) [verify] |
| TRUST-03 | Listing ops queue: SLA, checklist, rejection reasons, appeals, auditor sampling, verifier accountability |
| TRUST-04 | Fraud signals: duplicate photos across listings, price anomalies, bait-and-switch, advance-payment scam patterns, impersonation |
| TRUST-05 | **Fair-housing controls**: protected attributes not stored as filters, not ranked, not inferred; discriminatory copy classifier + block; equal-opportunity notice; steering tests in CI |
| TRUST-06 | Report-listing/report-user flow, takedown SLA, blocklist, repeat-offender escalation, transparency metrics |

### 6.23 CMP — Compliance & privacy (7)
| ID | Requirement |
|---|---|
| CMP-01 | `MarketProfile` legal pack drives required fields, disclosures, documents, fees, timelines; **fail-closed activation gate** |
| CMP-02 | India pack: RERA registration & carpet area, GST/TDS, stamp duty by state, leave-&-license registration, tenant police verification [verify] |
| CMP-03 | UK pack: EPC before marketing, gas safety, EICR, Right to Rent, deposit protection, Tenant Fees Act, redress + CMP membership, HMO licensing [verify] |
| CMP-04 | US pack: Fair Housing, FCRA, lead-paint disclosure (pre-1978), state deposit/notice rules, trust accounts, IDX/RESO display rules [verify] |
| CMP-05 | Privacy: consent management, lawful-basis registry, DSAR (export/correct/delete with legal hold), retention schedule, residency, sub-processor register |
| CMP-06 | Sensitive-data rules: **no raw Aadhaar numbers**, masked documents, KYC minimisation, financial-data scoping, photo-EXIF removal |
| CMP-07 | AML/KYC programme: identity + source-of-funds for high-value transactions, sanctions/PEP screening, suspicious-activity escalation, record keeping [verify] |

### 6.24 AI — Copilot & agents (9)
| ID | Requirement |
|---|---|
| AI-01 | Bottom-docked copilot with SSE streaming, collapsible pill → chat → split view; keyboard accessible; mobile-safe; cancel/stop control |
| AI-02 | NL→structured search tool with **server-side validation**; renders real listing cards from live API, never invented inventory |
| AI-03 | Document RAG over approved corpus (brochures, bye-laws, policies) **and the caller's own lease only**, with citations and page anchors |
| AI-04 | **Tenant-scoped retrieval enforced at the data layer** (pre-filter by org/party before ANN); cross-tenant retrieval is a release-blocking test |
| AI-05 | Write tools (schedule visit, draft ticket, compare, draft offer) require **explicit user confirmation + idempotency key + scoped token**; never move money |
| AI-06 | **Anti-steering guardrail**: refuses protected-characteristic queries ("only families", "which area has fewer X"), redirects to neutral criteria; logged |
| AI-07 | Prompt-injection defence: uploaded documents are untrusted data; tool allowlists; output schema validation; no secrets in context; PII redaction pre-provider |
| AI-08 | Eval harness in CI: groundedness ≥0.95, citation precision ≥0.90, cross-tenant leakage 0, steering refusal ≥0.98, price/math correctness 100% (server recomputed) |
| AI-09 | Cost & ops: model cascade, semantic cache, per-user/day budget, cost ledger, traces, hallucination incident → corpus patch + regression case, kill switch |

### 6.25 ADM — Admin command center (6)
| ID | Requirement |
|---|---|
| ADM-01 | Data-grid discipline: virtualised, saved views, column chooser, density, bulk actions with dry-run, undo window, CSV in/out |
| ADM-02 | Safe editing: ETag optimistic locking + conflict diff, reason codes, **dual approval** for payouts, refunds, trust transfers, listing bans |
| ADM-03 | Ops queues: verification, fraud, duplicates, reconciliation exceptions, arrears, SLA breaches — each with owner, age, SLA |
| ADM-04 | Live Site Studio: CMS blocks, banners, locality pages, SEO metadata, redirects; `revalidateTag` invalidation; scheduled publish; preview |
| ADM-05 | Feature flags & kill switches per org/market/module; audited; gradual rollout; emergency maintenance mode |
| ADM-06 | Immutable audit log with actor, reason, before/after diff, IP hash; searchable; export; retention per policy |

### 6.26 BIZ — Monetization & entitlements (4)
| ID | Requirement |
|---|---|
| BIZ-01 | Plans & pricing per market (agent tiers, PMS per-unit, society per-flat); trials, coupons, annual discount; transparent totals |
| BIZ-02 | Entitlement service: single `canAccess(org,user,feature)` with plan limits (listings, seats, units, leads, API quota), grace, downgrade rules |
| BIZ-03 | Metering & billing: usage records, invoice generation, tax, dunning ladder, payment-method update, cancel-with-reason, refunds |
| BIZ-04 | Promoted listings labelled "Promoted", auction-free credit pricing, no pay-to-hide-verification; fairness rules documented |

### 6.27 ANA — Analytics, SEO, growth (5)
| ID | Requirement |
|---|---|
| ANA-01 | Versioned tracking plan (events, props, PII policy, consent class); client + **server-side** emit via outbox; schema validated in CI |
| ANA-02 | Funnels: search→view→lead→visit→offer→close; rent: invoice→pay→arrears; supply: list→verify→active→close |
| ANA-03 | Programmatic SEO: locality × intent pages, canonical/dedupe rules, sitemap sharding, `RealEstateListing`/`Residence`/`Offer`/`Breadcrumb` JSON-LD, sold-page policy |
| ANA-04 | Feeds: partner/portal export, RESO/IDX-compliant display + attribution where licensed [verify]; feed parity checks (price/availability) |
| ANA-05 | Warehouse models: supply quality, verification throughput, lead SLA, arrears aging, unit economics, CAC/LTV per channel |

### 6.28 PLT — Platform engineering (9)
| ID | Requirement |
|---|---|
| PLT-01 | Vertical-slice Minimal API modules (`MapGroup`), API versioning, `ProblemDetails` error contract, cursor pagination, OpenAPI 3.1 + contract tests |
| PLT-02 | **Transactional outbox → dispatcher**; at-least-once delivery with consumer dedupe; domain events never fire without a committed write |
| PLT-03 | Background jobs (Hangfire/Quartz) with retries, backoff, DLQ, replay UI: rent run, dunning, alerts, expiry, reconciliation, indexing, exports |
| PLT-04 | **Idempotency keys** on every mutating endpoint (payments, bookings, rent run, imports); 24h replay window with stored response |
| PLT-05 | Multi-tenant isolation: EF named query filters **plus PostgreSQL RLS** as defence in depth; `org_id` on every scoped row; isolation tests release-blocking |
| PLT-06 | Caching: Redis distributed cache, hybrid cache, output caching, `revalidateTag` on Next; cache keys include org+market+role; stampede protection |
| PLT-07 | Search/index sync via outbox → indexer with alias swap, backfill job, lag metric, and reconciliation sweep |
| PLT-08 | Resilience & config: Polly (retry/circuit breaker/timeout), health checks, options validation at startup, Key Vault secrets, no secrets in client |
| PLT-09 | Observability & DR: OpenTelemetry traces/metrics/logs, Sentry release tagging, SLOs + error budgets, PITR backups, **monthly timed restore drill** |

### 6.29 TST — Verification & testing (6)
| ID | Requirement |
|---|---|
| TST-01 | Pyramid: unit (money, proration, escalation, tax) → integration (Testcontainers Postgres/Redis) → contract → E2E (Playwright) |
| TST-02 | **Property-based tests**: ledger sums to zero, allocation waterfall, proration, escalation, deposit deduction, currency rounding |
| TST-03 | Concurrency tests: double booking of a unit/slot, duplicate webhook, double rent run, parallel payment allocation, seat allotment |
| TST-04 | Isolation & security tests: cross-org/cross-tenant reads and RAG retrieval, IDOR, mass assignment, CSRF, RLS bypass, upload attacks, SSRF |
| TST-05 | Experience tests: axe zero critical, manual screen-reader pass, keyboard map alternative, 360 px, reduced motion, contrast on glass surfaces |
| TST-06 | Load & resilience: k6/NBomber search+map+checkout profiles, exam-season-equivalent rent-day spike, chaos (DB failover, provider outage), DR drill |

### 6.30 OPS — Business ops & migration (4)
| ID | Requirement |
|---|---|
| OPS-01 | Supply seeding plan: society partnerships, developer inventory, broker onboarding; **no scraped/fake inventory** |
| OPS-02 | Listing-ops runbook: verification SLA, rejection taxonomy, appeal path, verifier QA sampling |
| OPS-03 | Data migration toolkit: mapping templates from spreadsheets/other PMS, dry-run, validation report, rollback, opening-balance import with audit |
| OPS-04 | Support: shared inbox, WhatsApp, SLA, macros, CSAT, help centre, in-app guides, onboarding checklists per role |

### 6.31 UX — Design system & experience (10)
| ID | Requirement |
|---|---|
| UX-01 | Token single source → Tailwind theme + CSS vars + Figma variables; **contrast validated in CI** for light/dark and glass surfaces |
| UX-02 | **Glass rule**: text never sits directly on gradient/photo; scrim ≥70% opacity or solid surface behind text; verified 4.5:1 |
| UX-03 | Fluid type scale, variable fonts subset, metric-matched fallbacks (zero CLS), tabular numerals for money/areas |
| UX-04 | Motion spec: 120/200/320/480 ms, standard/decelerate/spring; `prefers-reduced-motion` variant for **every** animation incl. parallax hero |
| UX-05 | Component library (~70) in Storybook with props contracts, states, a11y notes; visual regression + interaction tests gate merges |
| UX-06 | State kit: shape-matched skeletons, empty-with-next-action, error taxonomy (recoverable/blocked/fatal) + retry, offline banner, optimistic UI + undo |
| UX-07 | Long-form UX: multi-step with autosave + resume, inline validation, address autocomplete, currency/area inputs with unit switch, OTP input |
| UX-08 | Admin density kit: virtualised grid, sticky headers, keyboard nav, saved views, bulk dry-run, conflict diff, reason-code modals |
| UX-09 | Field/offline kit: big targets, one-handed use, camera-first capture, queue + sync chip, conflict resolution, local-language labels |
| UX-10 | Print kit: lease, receipt, invoice, inspection report, owner statement, demand notice, property brochure — A4 + thermal, page-break rules, no ink-heavy fills |

---

## 7. UI/UX pro program

### 7.1 Tokens (concrete, contrast-checked)

| Token | Light | Dark | Rule |
|---|---|---|---|
| `surface/base` | `#F7F8FA` | `#0B1220` | Page |
| `surface/raised` | `#FFFFFF` | `#121A2A` | Cards, sheets |
| `surface/glass` | white @ 72% + blur | `#121A2A` @ 78% + blur | **Only over solid scrim; never behind body text alone** |
| `brand/primary` | `#1D4ED8` | `#7AA2FF` | CTA fill (light) / text-on-dark |
| `accent/teal` | `#0E9384` | `#2ED3B7` | Verified, success-adjacent decor |
| `state/success` | `#177245` | `#4ADE80` | Always icon + text |
| `state/warn` | `#8A5A12` | `#F5A524` | Arrears, expiring docs |
| `state/danger` | `#B42318` | `#FF6B6B` | Fraud, overdue, failed payment |
| `text/primary` | `#0B1220` | `#F5F8FC` | ≥15:1 |
| `text/muted` | `#5A6675` | `#9CABC0` | ≥4.5:1 — verify in CI |
| Spacing | 4pt: 4/8/12/16/24/32/48/64/96 | | No arbitrary values |
| Radius | 6 / 10 / 16 / 999 | | Cards 10, sheets 16 |
| Elevation | 3 levels; dark uses 1px borders not shadows | | |
| Focus | 2px `brand` + 2px offset, never obscured | | WCAG 2.4.11 |
| Fonts | Plus Jakarta Sans (display), Inter (UI), JetBrains Mono (money/metrics) | | Subset, swap, tabular nums |

### 7.2 Page-level upgrades

| Surface | Pro upgrade |
|---|---|
| Home | Intent-first entry (Buy/Rent/Commercial/PG/Plots), locality autocomplete, poster-first hero, map lazy, trust strip explaining verification |
| Search results | Split map/list with synced hover, clustered price pins, draw-polygon, commute filter, URL state, facet counts, skeleton grid, "also listed by" dedupe badge |
| PDP | Sticky media + facts rail, verified badge → evidence drawer, charges breakdown, carpet-area basis, price history, floor plan viewer, tour, similar/compare, sticky contact/visit CTA |
| Compare | Weighted scoring, diff highlighting, share link, export PDF |
| Shortlist | Shared with family, comments/votes, visit tracker, notes |
| Post property | 5-step wizard, autosave, ownership proof upload, instant dedupe warning, verification ETA |
| Agent workspace | Day timeline, lead SLA timers, one-tap WhatsApp/call with consent, visit calendar, pipeline |
| Tenant portal | Today card (rent due, ticket status, notices), pay in 2 taps, autopay toggle, documents, receipts, ledger clarity |
| Owner portal | Yield card, statement archive, approvals inbox, payout timeline |
| Manager console | Portfolio grid, arrears heat strip, maintenance SLA board, lease-expiry timeline |
| Inspection (field) | Offline camera-first, room stepper, condition chips, signature capture, sync chip |
| Guard app | Ultra-simple: scan pass, log entry, panic; local language; works on 2G |
| Society | Notices, votes, amenity booking, visitor pre-approve, dues |
| Admin | Command palette, saved views, ops queues, dual-approval inbox, audit diff viewer |
| Copilot | Pill → chat → split; listing cards inline; citations; "confirm action" sheet; stop button; cost-aware |
| Global | Toast + undo, offline banner, error boundary with retry, 404 with search, notification centre |

### 7.3 Performance budgets
LCP ≤2.5 s (map/PDP, p75 mobile 4G) · INP ≤200 ms · CLS ≤0.1 · initial route JS ≤220 KB gz · map SDK lazy-loaded on interaction · images AVIF + responsive `srcset` + blurhash · fonts subset · tour/video never on critical path.

### 7.4 Accessibility
WCAG 2.2 AA: 2.4.11 focus not obscured, 2.5.7 dragging alternatives (**map polygon draw and Kanban must have keyboard paths**), 2.5.8 targets ≥24 px, 3.3.7 redundant entry, 3.3.8 accessible auth. Map has a list/table equivalent. Published accessibility statement + ACR. Reduced-motion parity for the parallax hero and drawer springs.

---

## 8. Architecture

### 8.1 Topology
```
Next.js 16 (RSC/PPR, BFF route handlers)
   │  HttpOnly session cookie
   ▼
.NET 10 Minimal API (vertical slices, MapGroup, versioned)
   ├── PostgreSQL 17/18 (+PostGIS, +pgvector, RLS)
   ├── Redis (cache, rate limit, locks)
   ├── Object storage (S3/Azure Blob) + CDN
   ├── OpenSearch/Typesense (listing index)
   ├── Hangfire/Quartz worker (same repo, separate process)
   └── AI sidecar (Python FastAPI + LangGraph)  ← §9.1
```

### 8.2 Corrections to v1.0 assumptions

| v1.0 claim | Reality | v2.0 decision |
|---|---|---|
| Access JWT in memory | RSC/route handlers can't read it | **BFF**: Next server holds HttpOnly cookie, forwards to .NET; browser never holds tokens |
| Refresh `SameSite=Strict` | Breaks OAuth top-level return | Session cookie `Lax` + antiforgery tokens; `Strict` only for step-up cookie |
| EF named query filters = isolation | Bypassable via `IgnoreQueryFilters`/raw SQL | **Postgres RLS as second wall**, `SET LOCAL app.org_id` per request |
| p95 < 120 ms everywhere | Not for geo+facet search | Tiered SLOs (§14.1) |
| Lighthouse ≥95 with map + motion | Not on map pages cold | Budget per page class; map deferred |
| Glassmorphism aesthetic | Fails contrast over gradients | UX-02 glass rule, CI contrast gate |

### 8.3 Auth
ASP.NET Core Identity + OIDC (Google) + short-lived access token **inside the BFF**, rotating refresh with reuse detection (family revocation), device sessions, optional passkeys, **mandatory TOTP/passkey MFA for Admin/Finance/Compliance**, step-up for payouts/trust transfers/bans. Antiforgery on all cookie-authenticated mutations. Rate limits stored in Redis.

### 8.4 Multi-tenancy
`Org` (agency/developer/society/landlord) is the tenant root. Every scoped row carries `org_id`; RLS policies enforce it; EF filters mirror it. Cross-org sharing (a listing visible publicly) is an explicit projection, not a filter bypass.

```sql
ALTER TABLE lease ENABLE ROW LEVEL SECURITY;
CREATE POLICY lease_org_isolation ON lease
  USING (org_id = current_setting('app.org_id', true)::uuid);
```

### 8.5 Data & money
Money `decimal(19,4)` + `currency` (or bigint minor units — pick one, document it); **never float**. Areas `decimal(12,2)` canonical sqft + basis. Timestamps UTC `timestamptz`; local rendering by market timezone. Ledger is append-only double-entry; corrections are reversing entries, never updates.

### 8.6 Geospatial & vector
`geography(Point,4326)` + GiST; `ST_DWithin` for radius; polygons for parcels/catchments. pgvector HNSW with **tenant pre-filtering** (partitioned index or pgvector iterative scan) — post-filtering alone silently destroys recall for small tenants ⚠ verify at kickoff.

### 8.7 Writes, jobs, events
Outbox → dispatcher → handlers. Idempotency keys on all mutations. Distributed locks for rent runs and payout runs. Optimistic concurrency (ETag/`xmin`) on editable aggregates. Unique/exclusion constraints prevent double allotment and double booking at the DB, not in app code.

### 8.8 Realtime
`TypedResults.ServerSentEvents` for AI tokens, notification feed, ops queues. Polling fallback. No WebSocket unless collaborative editing is added.

### 8.9 Developer experience (VS Code)
Devcontainer (.NET 10 + Node 22 + Postgres + Redis), `tasks.json` (restore, build, test, watch, db-migrate, seed, e2e, evals), compound `launch.json` (API + worker + web + ai-sidecar), recommended extensions (C# Dev Kit, EF Core, Playwright, Tailwind, Ruff), `global.json` + `Directory.Build.props` pinned, `.env` schema validated at startup.

---

## 9. AI program

### 9.1 Orchestration decision

| Option | Pros | Cons | Verdict |
|---|---|---|---|
| .NET Semantic Kernel only | One stack, one deploy, native DI/auth | Weaker eval/experiment ecosystem | Good for tools + auth |
| **Python sidecar (FastAPI + LangGraph) + .NET tools** | Best orchestration/eval/tracing ecosystem; matches team upskilling | Two runtimes, one extra hop | **Recommended** |

**Pattern:** .NET owns identity, authorization, data access and **all tool execution**. The sidecar plans and reasons; it calls back into .NET with a scoped, short-lived token. The sidecar never touches the database directly. Traces via OpenTelemetry + LangSmith-style run tracking.

### 9.2 Tool catalogue
`search_listings`, `get_listing`, `compare_listings`, `estimate_costs`, `schedule_visit`, `draft_maintenance_ticket`, `get_my_lease_clause`, `get_my_ledger`, `explain_document`, `escalate_to_human`. Every write tool: schema-validated args → user confirmation sheet → idempotency key → audit entry. **No payment, no lease signing, no eviction action via AI.**

### 9.3 Retrieval
Hybrid BM25 + vector, reranked, corpus versioned. Public corpus (brochures, bye-laws, policies) vs private corpus (the caller's lease, ledger, tickets) are **separate indexes with separate ACLs**. Every answer cites document + page; unanswerable → "not in your documents" + human route.

### 9.4 Safety guardrails (the ones that get you sued)
- **Anti-steering**: protected-characteristic queries refused and reframed to neutral criteria; refusal tested in CI across languages.
- **No legal/tax/investment advice**; summarise + cite + recommend a professional.
- **No fabricated inventory or prices** — all figures recomputed server-side.
- **Injection defence**: document text is data, never instructions.
- **PII redaction** before any external provider; zero-retention contract; per-market residency.
- **Minor-safe**: no profiling of children; society directory never exposed to AI search.

### 9.5 Evals & operations
Golden set ≥250 cases (search intent, cost math, lease clauses, injection, steering, cross-tenant). Gates: groundedness ≥0.95, citation precision ≥0.90, leakage 0, steering refusal ≥0.98. Prompt registry with version + eval pass + canary + rollback. Cost ledger, per-user budget, semantic cache, model cascade, kill switch per market.

---

## 10. Data model (153 entities)

| Group | Entities | Count |
|---|---|---|
| Identity, orgs & access | User, Org, OrgMembership, Role, Permission, RolePermission, Team, Invitation, RefreshToken, ApiKey | 10 |
| Party & KYC | PersonProfile, KycRecord, IdentityDocument, ConsentRecord, SanctionsScreening, BackgroundCheck | 6 |
| Property registry | Project, Building, Unit, LandParcel, PropertyAddress, PropertyAttribute, PropertyDocument, PropertyVerification, OwnershipRecord, PropertyMedia | 10 |
| Listing | Listing, ListingVersion, ListingPriceHistory, ListingStatusEvent, ListingSyndication, ListingReport, DuplicateCluster, AvailabilityCheck | 8 |
| Geography & market data | Locality, LocalityAlias, GeoArea, Poi, CommuteIsochrone, MarketStat | 6 |
| Search & engagement | SavedSearch, Alert, Shortlist, ShortlistItem, Comparison, RecentlyViewed | 6 |
| Leads & visits | Lead, LeadActivity, LeadAssignmentRule, Visit, VisitFeedback, AgentProfile | 6 |
| Deals | Offer, OfferEvent, EarnestBooking, Transaction, TransactionMilestone, DueDiligenceItem | 6 |
| Finance partners | LoanApplication, Lender, LoanProduct | 3 |
| Applications & screening | RentalApplication, ApplicantOccupant, ScreeningReport, AdverseActionNotice | 4 |
| Lease | Lease, LeaseParty, LeaseTerm, LeaseCharge, LeaseAddendum, RenewalOffer, LeaseEvent | 7 |
| Rent & AR | RentSchedule, Invoice, InvoiceLine, RentPayment, PaymentAllocation, CreditNote, ArrearsCase, PaymentMandate | 8 |
| Deposits & trust | Deposit, DepositProtection, DepositDeduction, TrustAccount, TrustTransaction | 5 |
| Owner accounting | OwnerAccount, OwnerStatement, Payout, Expense, ManagementFeeRule | 5 |
| Maintenance & assets | MaintenanceTicket, WorkOrder, Vendor, VendorCompliance, VendorQuote, Asset, PreventivePlan, VendorInvoice | 8 |
| Inspections | InspectionTemplate, Inspection, InspectionItem, InspectionPhoto | 4 |
| Society/HOA | Association, AssociationMember, AssociationCharge, AssociationBudget, Meeting, Vote | 6 |
| Facilities & access | Amenity, AmenityBooking, VisitorPass, AccessLog, GuardShift, ParkingSlot | 6 |
| Documents | DocumentTemplate, DocumentInstance, SignatureRequest, DocumentAccessLog | 4 |
| Payments infra | PaymentIntent, PaymentWebhookEvent, Settlement, ReconciliationException | 4 |
| Accounting | LedgerAccount, LedgerEntry, TaxRule, TaxReturn, FinancialPeriod | 5 |
| Monetization | Plan, Subscription, Entitlement, UsageRecord, BillingInvoice | 5 |
| Trust & moderation | VerificationTask, FraudSignal, ModerationCase, BlocklistEntry, AuditLog | 5 |
| AI | KbDocument, KbChunk, AgentRun, AgentToolCall, EvalCase, EvalRun, AiCostLedger | 7 |
| Platform | JobRun, IdempotencyRecord, EventOutbox, FeatureFlag, Notification, NotificationPreference | 6 |
| Privacy | DsarRequest, RetentionPolicy, DataProcessingAgreement | 3 |
| CMS & analytics | CmsBlock, SeoMetadata, Redirect, AnalyticsEventSpec | 4 |
| **Total** | | **153** |

**Invariants (CI-enforced):** ledger trial balance = 0 · trust account balance = Σ trust transactions · payment allocations ≤ payment amount · invoice immutable after issue · deposit ≤ jurisdiction cap · one active allotment per unit · no overlapping lease for the same unit · listing price > 0 · area basis present when area present · every scoped row has `org_id`.

**Phase 1 activates ~40 entities** (identity/org, property/listing, geo, search/engagement, leads/visits, trust/moderation, monetization, platform, CMS, audit).

---

## 11. API inventory (~207 operations)

| Group | Ops | Notes |
|---|---|---|
| Auth & identity | 10 | register, login, refresh, logout, me, OIDC callback, MFA enroll/verify, passkey options/verify |
| Orgs, users, RBAC | 8 | org CRUD, members, roles, invitations, seats, teams, API keys |
| Property registry | 10 | property CRUD, units, parcels, ownership, attributes, documents, merge, verify |
| Listings | 12 | CRUD, versions, status transitions, availability check, duplicate resolve, bulk import (dry-run/commit), syndication |
| Media | 5 | upload intent, complete, reorder, alt-text, tour/video attach |
| Search & geo | 8 | search, suggest, facets, bbox, polygon, isochrone, localities, POIs |
| Saved/shortlist/alerts | 7 | saved searches CRUD, alerts, shortlists CRUD, share, compare |
| Leads & visits | 9 | lead create/list/assign/activity, visit book/reschedule/feedback, contact reveal |
| Offers & deals | 8 | offer/counter/accept, earnest booking, transaction milestones, due diligence |
| Loans | 4 | eligibility, compare, apply, status |
| Applications & screening | 7 | application CRUD, consent, order screening, decision, adverse action |
| Leases | 10 | CRUD, parties, terms, addenda, sign, renew, notice, move-in/out |
| Rent, invoices, payments | 12 | schedule, invoice, allocate, credit note, arrears, mandate, offline payment, refund |
| Deposits & trust | 6 | deposit, protect, deduct, dispute, return, trust transfer (dual approval) |
| Owner & payouts | 6 | statements, approvals, payout run, payout status, documents |
| Maintenance, vendors, assets | 12 | ticket CRUD, triage, assign, quote, approve, work order, complete, preventive, asset, vendor compliance |
| Inspections | 6 | template, start, items, photos, sign, report |
| Society & facilities | 12 | members, charges, budgets, meetings, votes, notices, amenities, bookings, visitor pass, access log |
| Documents & e-sign | 7 | templates, generate, send for signature, status, vault ACL, redact, extract |
| Accounting & tax | 7 | ledger, periods, tax rules, returns, e-invoice, exports |
| Billing & plans | 6 | plans, subscribe, entitlements, usage, invoices, cancel |
| Admin, CMS, flags | 10 | ops queues, audit, CMS blocks, SEO, redirects, flags, dual approvals, impersonation |
| AI | 8 | message (SSE), tool-confirm, session, feedback, KB upload, reindex, evals run, kill switch |
| Compliance & privacy | 6 | consents, DSAR, retention, vendors, AML screening, legal pack |
| Inbound webhooks | 6 | payments ×2, e-sign, screening, lender, WhatsApp |
| Reports & exports | 5 | rent roll, arrears, owner pack, tax pack, analytics |

**Contract rules:** versioned (`/api/v1`), `Idempotency-Key` required on mutations, RFC 9457 `ProblemDetails`, cursor pagination, strict DTO validation (no mass assignment), org scoping in the query layer **and** RLS, OpenAPI 3.1 generated + contract-tested in CI, rate limits per endpoint class.

**Web surface (~70 routes):** public marketplace/PDP/locality/compare/post-property; auth; buyer portal; tenant portal; owner portal; agent workspace; manager console; society portal; guard app; `/admin/*` (overview, listings, verification, fraud, leads, leases, rent, deposits, trust, payouts, maintenance, vendors, inspections, society, accounting, billing, CMS, flags, audit, AI governance, compliance).

---

## 12. Events, jobs, notifications

**Domain events (outbox):** `listing.created/verified/expired/price_changed/closed`, `lead.created/assigned/sla_breached`, `visit.scheduled/completed/no_show`, `offer.accepted`, `application.decisioned`, `lease.activated/renewal_due/notice_served/ended`, `invoice.issued`, `payment.succeeded/failed/bounced`, `arrears.escalated`, `deposit.protected/deducted/returned`, `ticket.created/sla_breached/resolved`, `inspection.completed`, `payout.executed`, `reconciliation.exception`, `ai.escalated`.

**Scheduled jobs (~20):** rent schedule generation · invoice issue · dunning ladder · mandate pre-debit notice · late-fee application · arrears aging · lease expiry & renewal offers · listing availability re-check · listing auto-expire · duplicate clustering sweep · verification expiry · vendor COI expiry · compliance doc expiry · preventive maintenance generation · owner statements · payout run · gateway reconciliation · search index backfill/sweep · alert digests · retention purge · DSAR SLA timer · market-stat refresh · backup verification.

**Notifications:** email + SMS (DLT-registered, IN) + WhatsApp (approved templates) + push + in-app inbox; per-user preference centre, quiet hours by timezone, frequency caps, delivery tracking, digest option, transactional vs marketing separation.

---

## 13. Compliance matrix (all **[verify]** with local counsel)

| Market | Listing/agency | Tenancy & money | Tax & reporting | Privacy |
|---|---|---|---|---|
| **India (P1)** | RERA project + agent registration, carpet area, no discriminatory copy | Leave-&-license registration (MH), deposit norms, tenant police verification, society NOC | GST on commercial rent/brokerage/under-construction; TDS 194-IA/194-IB; stamp duty by state; e-invoice thresholds | DPDP 2023, **no raw Aadhaar**, DigiLocker/OKYC |
| **UK (P3)** | EPC before marketing, redress scheme + CMP, AML registration, HMO licensing | Deposit protection 30 days + prescribed info, Right to Rent, gas safety, EICR, Tenant Fees Act bans tenant fees | VAT on services, MTD, non-resident landlord scheme | UK GDPR + ICO age-appropriate design where relevant |
| **UAE (P3)** | Trakheesi permit, RERA broker card, Ejari/Tawtheeq registration | Service charges via Mollak, freehold zone rules | VAT, corporate tax | UAE PDPL |
| **US (P4)** | MLS/RESO/IDX licences + attribution rules, state licence law, Fair Housing advertising | State deposit caps/interest, trust accounts, lead-paint disclosure (pre-1978), notice periods, rent control/just-cause where applicable | 1099-K/MISC, state sales tax on services, RESPA on referrals | CCPA/CPRA, FCRA for screening, state student/tenant data laws |
| **AU (P5)** | Agent licensing, trust accounts | Bond lodgement, smoke alarms, minimum standards, water charging | GST | Privacy Act APPs |
| **SG (P5)** | CEA registration | Tenancy norms, HDB eligibility rules | BSD/ABSD, GST | PDPA |

**Cross-cutting:** AML/KYC programme (high-value transactions, sanctions/PEP, source of funds, SAR escalation) · GDPR/DPDP consent + DSAR + retention + residency · **EU AI Act classification for AI screening/credit-adjacent features [verify]** · GDPR Art 22 human review for any automated screening decision · WCAG 2.2 AA / EN 301 549 / Section 508 statements.

---

## 14. Non-functional requirements

### 14.1 SLOs (tiered — replaces the blanket 120 ms)

| Class | Target p95 | Notes |
|---|---|---|
| Simple reads (cached) | ≤150 ms | listing by id, profile |
| Faceted search | ≤400 ms | search engine, warm |
| Map bbox / polygon | ≤500 ms | clustered, capped markers |
| Writes / mutations | ≤600 ms | excluding external calls |
| Payment/mandate init | ≤1.5 s | provider-bound |
| AI first token | ≤900 ms | streaming |
| Reports/exports | Async job | notify on completion |
| Availability | 99.9% marketplace · 99.95% rent/payment paths | error budgets |
| RPO / RTO | ≤15 min / ≤4 h | monthly timed drill |

### 14.2 Security
OWASP ASVS L2 target · RLS + EF filters · antiforgery · CSP with nonces + Trusted Types · strict CORS · Redis rate limits per endpoint class · secrets in Key Vault with rotation · upload AV + re-encode + SSRF-safe fetch · signed URLs with short TTL · PII encryption at rest · admin MFA + step-up + dual control · immutable audit · annual pen test before UK/US.

### 14.3 Scalability
Read replicas for analytics · partitioning for `ledger_entry`, `audit_log`, `analytics_event`, `access_log` by month · denormalised search index · CDN for media · worker scale-out · rent-day spike plan (1st–5th of month = 10× load).

---

## 15. QA & verification (QA-01 … QA-30)

| ID | Scenario | Expected |
|---|---|---|
| QA-01 | Same unit listed by 3 agents | One canonical property, clustered results, "also listed by" UI |
| QA-02 | Listing not re-confirmed past cadence | Auto-expired, removed from index, owner notified |
| QA-03 | Upload photo with GPS EXIF | EXIF stripped; no location leak; AV scan passed |
| QA-04 | AI-staged image | On-image label present; original retained |
| QA-05 | Discriminatory phrase in description | Blocked with reason; appeal path; logged |
| QA-06 | Search "3 bhk near metro under 45k" | Correct filters, real listings, zero hallucinated results |
| QA-07 | Polygon draw + isochrone | Correct results; keyboard-only alternative works |
| QA-08 | Lead spam burst | Rate-limited, OTP-gated, deduped |
| QA-09 | Double booking of same unit/slot | Exactly one succeeds (DB constraint) |
| QA-10 | Mid-month move-in | Proration correct to the paisa; property test passes |
| QA-11 | Rent run executed twice | Idempotent — no duplicate invoices |
| QA-12 | Escalation anniversary | Correct % applied on schedule, not early |
| QA-13 | Partial payment | Waterfall allocation correct; ledger balances |
| QA-14 | Cheque bounce | Reversal entries, fee per rules, notice workflow, no double-count |
| QA-15 | Late fee in capped jurisdiction | Cap enforced; grace honoured; waiver audited |
| QA-16 | Deposit into operating account attempt | **Blocked**; trust account required |
| QA-17 | UK deposit protection deadline | Timer + prescribed-info generation before day 30 |
| QA-18 | Move-out deduction | Depreciation applied, evidence attached, dispute window open |
| QA-19 | US screening decline | Adverse-action notice generated with required content |
| QA-20 | Cross-org read attempt (API + raw SQL) | Denied by RLS; release-blocking test |
| QA-21 | **Cross-tenant RAG retrieval** | Zero leakage; incident logged if attempted |
| QA-22 | AI steering query | Refused, reframed, logged; passes across locales |
| QA-23 | Prompt injection in uploaded lease | Treated as data; no tool executed |
| QA-24 | AI write action | Confirmation sheet + idempotency key + audit entry |
| QA-25 | Webhook replay ×3 | Single side effect; identical stored response |
| QA-26 | Payout run | Dual approval, reconciliation matches, failure retry safe |
| QA-27 | Offline inspection | Captures offline, syncs, conflicts resolved, metadata intact |
| QA-28 | Guard app on 2G | Pass scan + entry log work; queue syncs |
| QA-29 | axe + manual SR + 360 px | Zero critical; full search→lead→visit journey keyboard/SR complete |
| QA-30 | Load + DR drill | Rent-day 10× spike within SLO; restore ≤RTO, diff ≤RPO |

---

## 16. KPIs

**North star:** verified active listings × qualified leads per listing (marketplace health), and **units under management** (recurring engine).

| Dimension | Metric | Target |
|---|---|---|
| Supply quality | % listings verified | ≥70% |
| Freshness | % listings re-confirmed in cadence | ≥85% |
| Duplicates | duplicate rate after clustering | ≤3% |
| Demand | search→lead | ≥6% |
| Lead SLA | first response <2 h | ≥90% |
| Visit | lead→visit | ≥25% |
| PMS | rent collected on time | ≥95% |
| Arrears | >60 days | ≤3% |
| Maintenance | SLA compliance | ≥95% |
| Trust | reconciliation exceptions unresolved >48 h | 0 |
| AI | groundedness / leakage | ≥0.95 / 0 |
| Business | net revenue retention (PMS) | ≥110% |

---

## 17. Roadmap

| Phase | Window | Content | Exit gate |
|---|---|---|---|
| **1 — Trust marketplace** | 12–14 wks | LST, MED, MKT, GEO, LEAD, TRUST, ADM, BIZ, PLT, TST, UX, CMP-01/02/05/06, ANA-01/03 | Verification live; dedupe + expiry working; RLS/isolation tests green; outbox + idempotency live; paid agent plans live |
| **2 — PMS core** | 12–16 wks | PMS, RCT, MNT, INS, OWN, DOC, PAY, AI-01..05/07/09, UX field kit | Rent run idempotent; ledger invariants pass; offline inspections; owner statements |
| **3 — Money & transactions** | 12 wks | DEP, ACC, DEAL, FIN, TNT, CMP-03/07, AI-06/08 | Trust accounting audited; deposit protection; screening compliance; eval gate in CI |
| **4 — Community & intelligence** | 12–16 wks | SOC, FAC, PRJ, VAL, ANA-04/05 | First societies live; guard app; AVM data threshold met |
| **5 — Multi-market** | 2028 | UK/UAE packs → US (MLS/IDX/FCRA) → AU/SG | Per-market activation checklist + counsel sign-off |

Indicative effort: P1 ≈ 34 eng-weeks · P2 ≈ 40 · P3 ≈ 32 · P4 ≈ 34 · P5 ≈ 40.
Team shape: 2 .NET backend + 2 Next.js frontend + 1 platform/QA + 0.5 design + 0.5 AI/Python + fractional compliance/CA + listing-ops (non-engineering).

---

## 18. Risks & open questions

| Risk | Mitigation |
|---|---|
| Cold-start supply (no listings) | Society/developer partnerships, owner self-list, broker onboarding; never scrape or fabricate |
| Fake/stale listings destroy trust | Verification + expiry + dedupe + fraud signals + report/takedown SLA |
| Client-money mishandling | Trust ledger, dual approval, reconciliation, external audit before scaling |
| Fair-housing / steering lawsuit | TRUST-05 + AI-06 + CI steering tests + copy classifier + counsel review |
| Screening law breach (FCRA/Right to Rent) | Licensed providers, consent, adverse-action automation, market gates |
| Cross-tenant AI leakage | Separate indexes, pre-filtered retrieval, release-blocking tests |
| Scope explosion (153 entities) | §3.5 phase gates; ~40 entities in Phase 1; defer triggers explicit |
| Perf targets missed on map pages | Tiered SLOs, lazy map, budgets in CI |
| Rent-day load spike | Pre-warm, queue-based generation, load tests at 10× |
| Regulatory drift (rent control, DPDP rules) | Market packs versioned + effective-dated; quarterly compliance review |

**Open questions for owner:** (1) India-first confirmed, or is US the actual target (changes everything)? (2) Society/HOA: build or partner with an existing gate-app vendor? (3) Do we hold client money ourselves or via a licensed escrow partner (strongly recommend partner first)? (4) Agent subscriptions vs lead-packages as primary revenue? (5) Native field app timing? (6) AVM: build after data threshold or license?

---

## 19. Pre-launch dependency checklist

- [ ] Legal entity, licences and (where required) real-estate/letting-agent registration
- [ ] Counsel-approved market pack: listing disclosures, lease templates, fee legality, notice periods
- [ ] **Escrow/trust account opened with a licensed partner**; accounting policy signed
- [ ] CA sign-off: GST/TDS classification, invoice numbering, e-invoice applicability
- [ ] Verification SOP + verifier team + SLA + evidence retention
- [ ] Fair-housing policy, prohibited-attribute list, copy classifier thresholds, appeal path
- [ ] AML/KYC programme + sanctions/PEP screening provider + SAR escalation owner
- [ ] Payment provider live keys + webhook secrets + mandate registration (UPI Autopay/eNACH/ACH)
- [ ] E-sign provider contract + legal validity opinion per market
- [ ] KYC provider (DigiLocker/OKYC) + **no-raw-Aadhaar** policy enforced in code
- [ ] SMS DLT registration + WhatsApp template approvals + email SPF/DKIM/DMARC
- [ ] Search cluster + index sync + backfill runbook
- [ ] Postgres RLS policies deployed + isolation tests in CI
- [ ] Admin MFA enforced; seeded demo credentials rotated
- [ ] Backups + PITR + **timed restore drill completed**
- [ ] Accessibility statement + axe/SR audit signed
- [ ] AI eval golden set approved; kill switch tested; zero-retention provider contract
- [ ] Privacy: consent, DSAR workflow, retention schedule, sub-processor register published
- [ ] Seed supply plan executed (≥N verified listings per launch locality)
- [ ] Support inbox + SLA + help centre + onboarding guides live

---

## 20. Definition of Done & sign-off

**DoD per requirement:** spec + acceptance criteria → DTO/schema validation → unit/property test → integration test → E2E happy + failure path → axe pass → i18n keys → telemetry events → audit entry (privileged ops) → feature flag + rollback → runbook → OpenAPI updated → visual baseline → sign-off.

| Phase | Product | Eng | QA | Design | Compliance | CA/Legal |
|---|---|---|---|---|---|---|
| 1 | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ |
| 2 | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ |
| 3 | ✅ | ✅ | ✅ | — | ✅ | ✅ |
| 4–5 | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ |

---

## 21. Revision history

| Version | Date | Notes |
|---|---|---|
| v1.0 MVP | — | Stack + module sketch; **§6 data schema was a placeholder**; no monetization, compliance, testing or ops discipline |
| **v2.0 MASTER** | 2026-12-20 | Full domain model (153 entities), **178 requirements / 31 domains**, Property≠Listing, verification & freshness, trust accounting & deposit protection, screening law, fair-housing + AI anti-steering, AML, accounting core, society/HOA + facilities, monetization, search/geo platform, media privacy pipeline, AI orchestration + evals, platform discipline (outbox/idempotency/RLS/jobs/observability), 30 QA scenarios, tiered SLOs, pro UI/UX program, phased roadmap with build/buy/defer gates |