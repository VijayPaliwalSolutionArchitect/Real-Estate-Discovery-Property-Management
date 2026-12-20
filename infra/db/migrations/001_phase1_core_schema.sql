-- =============================================================================
-- PropSphere AI — Phase 1 Core Schema & Row-Level Security (PSP-PRD-v2.0)
-- Scope: ~40 Phase 1 entities (Marketplace + Verification + Leads + Admin + BIZ)
-- Database: PostgreSQL 17+ with PostGIS, pg_trgm, and pgvector
-- =============================================================================

CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "postgis";
CREATE EXTENSION IF NOT EXISTS "pg_trgm";
CREATE EXTENSION IF NOT EXISTS "vector";

-- -----------------------------------------------------------------------------
-- 1. Market Configuration (CMP-01: Never hard-code a market)
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS market_profile (
    market_code         VARCHAR(8) PRIMARY KEY,              -- e.g. 'IN', 'UK', 'US'
    name                TEXT NOT NULL,
    currency_code       CHAR(3) NOT NULL,                    -- e.g. 'INR'
    preferred_area_unit VARCHAR(16) NOT NULL DEFAULT 'SQFT', -- SQFT, SQMT, SQYD, ACRE
    timezone            TEXT NOT NULL DEFAULT 'Asia/Kolkata',
    sale_expiry_days    INT NOT NULL DEFAULT 30,             -- LST-07 default 30d sale
    rent_expiry_days    INT NOT NULL DEFAULT 14,             -- LST-07 default 14d rent
    requires_rera       BOOLEAN NOT NULL DEFAULT TRUE,       -- CMP-02 India RERA
    config_json         JSONB NOT NULL DEFAULT '{}'::jsonb,  -- Disclosures, tax rules, legal pack
    is_active           BOOLEAN NOT NULL DEFAULT FALSE,      -- Fail-closed activation gate
    created_at          TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Seed India (Phase 1 primary market)
INSERT INTO market_profile (market_code, name, currency_code, preferred_area_unit, timezone, sale_expiry_days, rent_expiry_days, requires_rera, config_json, is_active)
VALUES (
    'IN',
    'India',
    'INR',
    'SQFT',
    'Asia/Kolkata',
    30,
    14,
    TRUE,
    '{"displayCarpetAreaProminently": true, "prohibitRawAadhaarStorage": true, "gstEnabled": true, "tdsSections": ["194-IA", "194-IB"]}'::jsonb,
    TRUE
)
ON CONFLICT (market_code) DO NOTHING;

-- -----------------------------------------------------------------------------
-- 2. Identity, Orgs & Multi-Tenancy Root (§8.4, PLT-05)
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS org (
    id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    name            TEXT NOT NULL,
    slug            TEXT NOT NULL UNIQUE,
    org_kind        VARCHAR(32) NOT NULL CHECK (org_kind IN ('AGENCY', 'DEVELOPER', 'LANDLORD', 'SOCIETY', 'PLATFORM')),
    market_code     VARCHAR(8) NOT NULL REFERENCES market_profile(market_code),
    rera_reg_number TEXT,
    status          VARCHAR(24) NOT NULL DEFAULT 'ACTIVE' CHECK (status IN ('ACTIVE', 'SUSPENDED', 'ARCHIVED')),
    created_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at      TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS app_user (
    id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    email           TEXT NOT NULL UNIQUE,
    phone_e164      TEXT,
    full_name       TEXT NOT NULL,
    password_hash   TEXT,
    mfa_enabled     BOOLEAN NOT NULL DEFAULT FALSE,          -- Mandatory for Admin/Finance/Compliance
    status          VARCHAR(24) NOT NULL DEFAULT 'ACTIVE' CHECK (status IN ('ACTIVE', 'LOCKED', 'DELETED')),
    created_at      TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS org_membership (
    id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    org_id          UUID NOT NULL REFERENCES org(id) ON DELETE CASCADE,
    user_id         UUID NOT NULL REFERENCES app_user(id) ON DELETE CASCADE,
    role_code       VARCHAR(32) NOT NULL CHECK (role_code IN ('OWNER', 'ADMIN', 'AGENT', 'LISTING_OPS', 'COMPLIANCE', 'BUYER', 'TENANT')),
    is_active       BOOLEAN NOT NULL DEFAULT TRUE,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
    UNIQUE (org_id, user_id)
);

CREATE TABLE IF NOT EXISTS refresh_token (
    id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id         UUID NOT NULL REFERENCES app_user(id) ON DELETE CASCADE,
    family_id       UUID NOT NULL,                           -- Reuse detection family revocation (§8.3)
    token_hash      TEXT NOT NULL UNIQUE,
    expires_at      TIMESTAMPTZ NOT NULL,
    revoked_at      TIMESTAMPTZ,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- -----------------------------------------------------------------------------
-- 3. Geography & Localities (GEO-01..05)
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS locality (
    id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    market_code     VARCHAR(8) NOT NULL REFERENCES market_profile(market_code),
    city            TEXT NOT NULL,
    name            TEXT NOT NULL,
    slug            TEXT NOT NULL,
    centroid        geography(Point, 4326) NOT NULL,
    boundary        geography(MultiPolygon, 4326),
    created_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
    UNIQUE (market_code, city, slug)
);

CREATE INDEX IF NOT EXISTS ix_locality_centroid_gist ON locality USING GIST (centroid);
CREATE INDEX IF NOT EXISTS ix_locality_name_trgm ON locality USING GIN (name gin_trgm_ops);

CREATE TABLE IF NOT EXISTS locality_alias (
    id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    locality_id     UUID NOT NULL REFERENCES locality(id) ON DELETE CASCADE,
    alias           TEXT NOT NULL
);

-- -----------------------------------------------------------------------------
-- 4. Physical Property Registry (§5.1, §5.2, LST-01..09)
--    Property ≠ Listing: A physical unit exists once; never deleted, only archived.
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS project (
    id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    org_id          UUID NOT NULL REFERENCES org(id),
    market_code     VARCHAR(8) NOT NULL REFERENCES market_profile(market_code),
    locality_id     UUID REFERENCES locality(id),
    name            TEXT NOT NULL,
    rera_id         TEXT,
    possession_date DATE,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS building (
    id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    org_id          UUID NOT NULL REFERENCES org(id),
    project_id      UUID REFERENCES project(id) ON DELETE CASCADE,
    name            TEXT NOT NULL,
    total_floors    INT CHECK (total_floors IS NULL OR total_floors > 0),
    created_at      TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS property (
    id                  UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    org_id              UUID NOT NULL REFERENCES org(id),  -- Owning/registering org
    market_code         VARCHAR(8) NOT NULL REFERENCES market_profile(market_code),
    project_id          UUID REFERENCES project(id),
    building_id         UUID REFERENCES building(id),
    unit_kind           VARCHAR(32) NOT NULL CHECK (unit_kind IN (
                            'APARTMENT', 'VILLA', 'INDEPENDENT_HOUSE', 'PLOT',
                            'COMMERCIAL_OFFICE', 'RETAIL', 'WAREHOUSE', 'PG_BED'
                        )),
    -- Canonical area stored in sqft; basis MUST be present when area_sqft is set (§5.4)
    area_sqft           NUMERIC(12, 2) CHECK (area_sqft IS NULL OR area_sqft > 0),
    area_basis          VARCHAR(24) CHECK (area_basis IN ('CARPET', 'BUILT_UP', 'SUPER_BUILT_UP', 'PLOT')),
    loading_percent     NUMERIC(5, 2) CHECK (loading_percent IS NULL OR (loading_percent >= 0 AND loading_percent <= 80)),
    bedrooms            SMALLINT CHECK (bedrooms IS NULL OR bedrooms >= 0),
    bathrooms           SMALLINT CHECK (bathrooms IS NULL OR bathrooms >= 0),
    floor_number        SMALLINT,
    facing              VARCHAR(16),
    attributes_json     JSONB NOT NULL DEFAULT '{}'::jsonb,  -- Schema-validated per unit_kind
    geo_point           geography(Point, 4326) NOT NULL,
    geocode_confidence  NUMERIC(4, 3) NOT NULL DEFAULT 1.000,
    is_archived         BOOLEAN NOT NULL DEFAULT FALSE,
    created_at          TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at          TIMESTAMPTZ NOT NULL DEFAULT now(),
    CONSTRAINT chk_property_area_basis_required CHECK (
        (area_sqft IS NULL AND area_basis IS NULL) OR (area_sqft IS NOT NULL AND area_basis IS NOT NULL)
    )
);

CREATE INDEX IF NOT EXISTS ix_property_geo_gist ON property USING GIST (geo_point);
CREATE INDEX IF NOT EXISTS ix_property_org ON property (org_id);

CREATE TABLE IF NOT EXISTS property_address (
    id                  UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    org_id              UUID NOT NULL REFERENCES org(id),
    property_id         UUID NOT NULL UNIQUE REFERENCES property(id) ON DELETE CASCADE,
    locality_id         UUID REFERENCES locality(id),
    address_line_1      TEXT NOT NULL,
    address_line_2      TEXT,
    city                TEXT NOT NULL,
    state_code          VARCHAR(16) NOT NULL,
    postal_code         VARCHAR(16) NOT NULL,
    normalized_hash     TEXT NOT NULL                        -- Used for fuzzy dedupe (LST-01)
);

CREATE TABLE IF NOT EXISTS property_verification (
    id                  UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    org_id              UUID NOT NULL REFERENCES org(id),
    property_id         UUID NOT NULL REFERENCES property(id) ON DELETE CASCADE,
    verification_level  VARCHAR(24) NOT NULL CHECK (verification_level IN ('NONE', 'IDENTITY', 'OWNERSHIP', 'SITE_VERIFIED')),
    evidence_summary    TEXT NOT NULL,
    verified_by_user_id UUID REFERENCES app_user(id),
    verified_at         TIMESTAMPTZ NOT NULL DEFAULT now(),
    expires_at          TIMESTAMPTZ NOT NULL                 -- Guardrail §3.2: Verified badges expire
);

CREATE TABLE IF NOT EXISTS property_media (
    id                  UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    org_id              UUID NOT NULL REFERENCES org(id),
    property_id         UUID NOT NULL REFERENCES property(id) ON DELETE CASCADE,
    storage_key         TEXT NOT NULL,
    media_kind          VARCHAR(24) NOT NULL CHECK (media_kind IN ('PHOTO', 'FLOOR_PLAN', 'VIDEO', 'TOUR_360')),
    alt_text            TEXT NOT NULL,                       -- MED-02: alt-text required
    sort_order          INT NOT NULL DEFAULT 0,
    exif_stripped       BOOLEAN NOT NULL DEFAULT FALSE,      -- MED-01: GPS/EXIF must be stripped
    av_scan_status      VARCHAR(16) NOT NULL DEFAULT 'PENDING' CHECK (av_scan_status IN ('PENDING', 'CLEAN', 'INFECTED')),
    perceptual_hash     VARCHAR(64),                         -- LST-06 / TRUST-04 duplicate photo detection
    is_ai_staged        BOOLEAN NOT NULL DEFAULT FALSE,      -- MED-05: On-image disclosure required
    blurhash            TEXT,
    created_at          TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- -----------------------------------------------------------------------------
-- 5. Listings, Versions, Dedupe & Freshness (§5.1, §5.3, LST-04..07)
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS duplicate_cluster (
    id                  UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    canonical_property_id UUID NOT NULL REFERENCES property(id),
    confidence_score    NUMERIC(4, 3) NOT NULL,
    resolution_status   VARCHAR(24) NOT NULL DEFAULT 'AUTO_GROUPED' CHECK (resolution_status IN ('AUTO_GROUPED', 'CONFIRMED', 'DISMISSED')),
    created_at          TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS listing (
    id                      UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    org_id                  UUID NOT NULL REFERENCES org(id),
    property_id             UUID NOT NULL REFERENCES property(id),
    duplicate_cluster_id    UUID REFERENCES duplicate_cluster(id),
    intent                  VARCHAR(24) NOT NULL CHECK (intent IN ('SALE', 'RENT', 'LEASE_COMMERCIAL', 'PG')),
    status                  VARCHAR(32) NOT NULL DEFAULT 'DRAFT' CHECK (status IN (
                                'DRAFT', 'PENDING_VERIFICATION', 'ACTIVE', 'UNDER_OFFER',
                                'CLOSED_SOLD', 'CLOSED_RENTED', 'ARCHIVED', 'WITHDRAWN',
                                'EXPIRED', 'REJECTED', 'SUSPENDED'
                            )),
    title                   TEXT NOT NULL,
    description             TEXT NOT NULL,
    -- Money stored as decimal(19,4) + currency (§8.5)
    price_amount            NUMERIC(19, 4) NOT NULL CHECK (price_amount > 0),
    currency_code           CHAR(3) NOT NULL,
    price_basis             VARCHAR(32) NOT NULL CHECK (price_basis IN ('TOTAL', 'PER_MONTH', 'PER_SQFT', 'PER_BED')),
    brokerage_terms         TEXT,
    charges_included        JSONB NOT NULL DEFAULT '{}'::jsonb,
    is_promoted             BOOLEAN NOT NULL DEFAULT FALSE,  -- BIZ-04: Labelled 'Promoted', never hides verification
    freshness_score         NUMERIC(4, 3) NOT NULL DEFAULT 1.000,
    last_confirmed_at       TIMESTAMPTZ NOT NULL DEFAULT now(),
    expires_at              TIMESTAMPTZ NOT NULL,
    row_version             XID,                             -- Optimistic concurrency
    created_at              TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at              TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS ix_listing_org_status ON listing (org_id, status);
CREATE INDEX IF NOT EXISTS ix_listing_property ON listing (property_id);
CREATE INDEX IF NOT EXISTS ix_listing_expires_at ON listing (expires_at) WHERE status = 'ACTIVE';

CREATE TABLE IF NOT EXISTS listing_version (
    id                  UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    org_id              UUID NOT NULL REFERENCES org(id),
    listing_id          UUID NOT NULL REFERENCES listing(id) ON DELETE CASCADE,
    version_number      INT NOT NULL,
    price_amount        NUMERIC(19, 4) NOT NULL,
    status              VARCHAR(32) NOT NULL,
    snapshot_json       JSONB NOT NULL,
    changed_by_user_id  UUID REFERENCES app_user(id),
    created_at          TIMESTAMPTZ NOT NULL DEFAULT now(),
    UNIQUE (listing_id, version_number)
);

CREATE TABLE IF NOT EXISTS listing_status_event (
    id                  UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    org_id              UUID NOT NULL REFERENCES org(id),
    listing_id          UUID NOT NULL REFERENCES listing(id) ON DELETE CASCADE,
    from_status         VARCHAR(32),
    to_status           VARCHAR(32) NOT NULL,
    reason_code         TEXT,
    actor_user_id       UUID REFERENCES app_user(id),
    created_at          TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS availability_check (
    id                  UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    org_id              UUID NOT NULL REFERENCES org(id),
    listing_id          UUID NOT NULL REFERENCES listing(id) ON DELETE CASCADE,
    confirmed_by_user_id UUID REFERENCES app_user(id),
    channel             VARCHAR(24) NOT NULL CHECK (channel IN ('ONE_TAP_WEB', 'WHATSAPP', 'OPS_CALL')),
    is_available        BOOLEAN NOT NULL,
    checked_at          TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- -----------------------------------------------------------------------------
-- 6. Leads & Visits (LEAD-01..06)
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS lead (
    id                  UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    org_id              UUID NOT NULL REFERENCES org(id),
    listing_id          UUID NOT NULL REFERENCES listing(id),
    buyer_user_id       UUID REFERENCES app_user(id),
    contact_name        TEXT NOT NULL,
    contact_phone_hash  TEXT NOT NULL,                       -- Dedupe by phone+property+window (LEAD-01)
    contact_phone_enc   TEXT NOT NULL,                       -- Masked until consent (LEAD-06)
    otp_verified        BOOLEAN NOT NULL DEFAULT FALSE,
    lead_score          SMALLINT NOT NULL DEFAULT 50 CHECK (lead_score >= 0 AND lead_score <= 100),
    score_explanation   JSONB NOT NULL DEFAULT '{}'::jsonb,  -- Explainable, no protected attributes
    assigned_user_id    UUID REFERENCES app_user(id),
    sla_due_at          TIMESTAMPTZ NOT NULL,
    status              VARCHAR(24) NOT NULL DEFAULT 'NEW' CHECK (status IN ('NEW', 'CONTACTED', 'VISIT_SCHEDULED', 'QUALIFIED', 'CLOSED', 'SPAM')),
    created_at          TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS visit (
    id                  UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    org_id              UUID NOT NULL REFERENCES org(id),
    lead_id             UUID NOT NULL REFERENCES lead(id) ON DELETE CASCADE,
    listing_id          UUID NOT NULL REFERENCES listing(id),
    visit_mode          VARCHAR(16) NOT NULL CHECK (visit_mode IN ('IN_PERSON', 'VIDEO')),
    scheduled_start     TIMESTAMPTZ NOT NULL,
    scheduled_end       TIMESTAMPTZ NOT NULL,
    status              VARCHAR(24) NOT NULL DEFAULT 'SCHEDULED' CHECK (status IN ('SCHEDULED', 'COMPLETED', 'NO_SHOW', 'CANCELLED')),
    created_at          TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- -----------------------------------------------------------------------------
-- 7. Trust, Verification Ops, Fair-Housing & Immutable Audit (TRUST-01..06, ADM-06)
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS verification_task (
    id                  UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    org_id              UUID NOT NULL REFERENCES org(id),
    property_id         UUID NOT NULL REFERENCES property(id),
    listing_id          UUID REFERENCES listing(id),
    status              VARCHAR(24) NOT NULL DEFAULT 'QUEUED' CHECK (status IN ('QUEUED', 'IN_REVIEW', 'APPROVED', 'REJECTED', 'APPEALED')),
    assigned_ops_id     UUID REFERENCES app_user(id),
    sla_due_at          TIMESTAMPTZ NOT NULL,
    rejection_reason    TEXT,
    created_at          TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS audit_log (
    id                  UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    org_id              UUID NOT NULL,
    actor_user_id       UUID,
    action              TEXT NOT NULL,
    entity_type         TEXT NOT NULL,
    entity_id           UUID NOT NULL,
    reason_code         TEXT,
    before_json         JSONB,
    after_json          JSONB,
    ip_hash             TEXT,
    created_at          TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- -----------------------------------------------------------------------------
-- 8. Monetization & Entitlements (BIZ-01..04)
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS plan (
    id                  UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    market_code         VARCHAR(8) NOT NULL REFERENCES market_profile(market_code),
    code                VARCHAR(32) NOT NULL UNIQUE,
    name                TEXT NOT NULL,
    monthly_price       NUMERIC(19, 4) NOT NULL CHECK (monthly_price >= 0),
    limits_json         JSONB NOT NULL                       -- maxListings, maxSeats, featuredCredits
);

CREATE TABLE IF NOT EXISTS subscription (
    id                  UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    org_id              UUID NOT NULL REFERENCES org(id),
    plan_id             UUID NOT NULL REFERENCES plan(id),
    status              VARCHAR(24) NOT NULL CHECK (status IN ('TRIAL', 'ACTIVE', 'PAST_DUE', 'CANCELLED')),
    current_period_end  TIMESTAMPTZ NOT NULL,
    created_at          TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- -----------------------------------------------------------------------------
-- 9. Platform: Transactional Outbox & Idempotency (PLT-02, PLT-04)
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS event_outbox (
    id                  UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    org_id              UUID NOT NULL,
    event_type          TEXT NOT NULL,                       -- e.g. 'listing.verified', 'lead.created'
    aggregate_id        UUID NOT NULL,
    payload_json        JSONB NOT NULL,
    occurred_at         TIMESTAMPTZ NOT NULL DEFAULT now(),
    processed_at        TIMESTAMPTZ,
    retry_count         INT NOT NULL DEFAULT 0,
    last_error          TEXT
);

CREATE INDEX IF NOT EXISTS ix_event_outbox_unprocessed ON event_outbox (occurred_at) WHERE processed_at IS NULL;

CREATE TABLE IF NOT EXISTS idempotency_record (
    idempotency_key     TEXT NOT NULL,
    org_id              UUID NOT NULL,
    request_path        TEXT NOT NULL,
    request_hash        TEXT NOT NULL,
    response_status     INT NOT NULL,
    response_body_json  JSONB NOT NULL,
    created_at          TIMESTAMPTZ NOT NULL DEFAULT now(),
    expires_at          TIMESTAMPTZ NOT NULL,                -- 24h replay window (PLT-04)
    PRIMARY KEY (org_id, idempotency_key, request_path)
);

-- -----------------------------------------------------------------------------
-- 10. Row-Level Security (RLS) — Defence in Depth (§8.4, PLT-05)
--     Every org-scoped table enforces `org_id = current_setting('app.org_id', true)::uuid`.
--     Public marketplace reads use a dedicated SECURITY DEFINER projection or
--     bypass only for ACTIVE listings via explicit policy.
-- -----------------------------------------------------------------------------
ALTER TABLE org_membership ENABLE ROW LEVEL SECURITY;
ALTER TABLE project ENABLE ROW LEVEL SECURITY;
ALTER TABLE building ENABLE ROW LEVEL SECURITY;
ALTER TABLE property ENABLE ROW LEVEL SECURITY;
ALTER TABLE property_address ENABLE ROW LEVEL SECURITY;
ALTER TABLE property_verification ENABLE ROW LEVEL SECURITY;
ALTER TABLE property_media ENABLE ROW LEVEL SECURITY;
ALTER TABLE listing ENABLE ROW LEVEL SECURITY;
ALTER TABLE listing_version ENABLE ROW LEVEL SECURITY;
ALTER TABLE listing_status_event ENABLE ROW LEVEL SECURITY;
ALTER TABLE availability_check ENABLE ROW LEVEL SECURITY;
ALTER TABLE lead ENABLE ROW LEVEL SECURITY;
ALTER TABLE visit ENABLE ROW LEVEL SECURITY;
ALTER TABLE verification_task ENABLE ROW LEVEL SECURITY;
ALTER TABLE subscription ENABLE ROW LEVEL SECURITY;

-- Helper macro pattern: org isolation when app.org_id is set
CREATE POLICY org_isolation_membership ON org_membership
    USING (org_id = NULLIF(current_setting('app.org_id', true), '')::uuid);

CREATE POLICY org_isolation_project ON project
    USING (org_id = NULLIF(current_setting('app.org_id', true), '')::uuid);

CREATE POLICY org_isolation_building ON building
    USING (org_id = NULLIF(current_setting('app.org_id', true), '')::uuid);

CREATE POLICY org_isolation_property ON property
    USING (
        org_id = NULLIF(current_setting('app.org_id', true), '')::uuid
        OR EXISTS (SELECT 1 FROM listing l WHERE l.property_id = property.id AND l.status = 'ACTIVE')
    );

CREATE POLICY org_isolation_property_address ON property_address
    USING (
        org_id = NULLIF(current_setting('app.org_id', true), '')::uuid
        OR EXISTS (SELECT 1 FROM listing l WHERE l.property_id = property_address.property_id AND l.status = 'ACTIVE')
    );

CREATE POLICY org_isolation_property_verification ON property_verification
    USING (
        org_id = NULLIF(current_setting('app.org_id', true), '')::uuid
        OR EXISTS (SELECT 1 FROM listing l WHERE l.property_id = property_verification.property_id AND l.status = 'ACTIVE')
    );

CREATE POLICY org_isolation_property_media ON property_media
    USING (
        org_id = NULLIF(current_setting('app.org_id', true), '')::uuid
        OR (av_scan_status = 'CLEAN' AND EXISTS (SELECT 1 FROM listing l WHERE l.property_id = property_media.property_id AND l.status = 'ACTIVE'))
    );

CREATE POLICY org_isolation_listing ON listing
    USING (
        status = 'ACTIVE'
        OR org_id = NULLIF(current_setting('app.org_id', true), '')::uuid
    );

CREATE POLICY org_isolation_listing_version ON listing_version
    USING (org_id = NULLIF(current_setting('app.org_id', true), '')::uuid);

CREATE POLICY org_isolation_listing_status_event ON listing_status_event
    USING (org_id = NULLIF(current_setting('app.org_id', true), '')::uuid);

CREATE POLICY org_isolation_availability_check ON availability_check
    USING (org_id = NULLIF(current_setting('app.org_id', true), '')::uuid);

CREATE POLICY org_isolation_lead ON lead
    USING (org_id = NULLIF(current_setting('app.org_id', true), '')::uuid);

CREATE POLICY org_isolation_visit ON visit
    USING (org_id = NULLIF(current_setting('app.org_id', true), '')::uuid);

CREATE POLICY org_isolation_verification_task ON verification_task
    USING (org_id = NULLIF(current_setting('app.org_id', true), '')::uuid);

CREATE POLICY org_isolation_subscription ON subscription
    USING (org_id = NULLIF(current_setting('app.org_id', true), '')::uuid);
