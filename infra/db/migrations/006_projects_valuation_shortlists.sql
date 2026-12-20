-- =============================================================================
-- PropSphere AI — Phase 3/4 Schema: Developer Projects, AVM Comps & Shortlists
-- Domains: PRJ-01..04 (no double-allotment DB constraint), VAL-01..02, MKT-06
-- =============================================================================

CREATE TABLE IF NOT EXISTS unit_allotment (
    id                  UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    org_id              UUID NOT NULL REFERENCES org(id),
    project_id          UUID NOT NULL REFERENCES project(id),
    unit_code           TEXT NOT NULL,
    buyer_name          TEXT NOT NULL,
    quoted_total        NUMERIC(19, 4) NOT NULL CHECK (quoted_total > 0),
    status              VARCHAR(24) NOT NULL DEFAULT 'ALLOTTED' CHECK (status IN ('ALLOTTED', 'CANCELLED')),
    allotted_at         TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- PRJ-02 / §10 invariant: only ONE active allotment per unit
CREATE UNIQUE INDEX IF NOT EXISTS ux_unit_allotment_active
    ON unit_allotment (project_id, unit_code)
    WHERE status = 'ALLOTTED';

CREATE TABLE IF NOT EXISTS comp_record (
    id                  UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    org_id              UUID NOT NULL REFERENCES org(id),
    locality_id         UUID REFERENCES locality(id),
    area_sqft           NUMERIC(12, 2) NOT NULL CHECK (area_sqft > 0),
    area_basis          VARCHAR(24) NOT NULL CHECK (area_basis IN ('CARPET', 'BUILT_UP', 'SUPER_BUILT_UP', 'PLOT')),
    closed_price        NUMERIC(19, 4) NOT NULL CHECK (closed_price > 0),
    provenance          TEXT NOT NULL,                       -- VAL-01: verified closed txn provenance
    confidence          NUMERIC(4, 3) NOT NULL DEFAULT 0.900,
    closed_at           DATE NOT NULL
);

CREATE TABLE IF NOT EXISTS shortlist (
    id                  UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    org_id              UUID NOT NULL REFERENCES org(id),
    title               TEXT NOT NULL,
    share_token         TEXT UNIQUE,
    created_at          TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE unit_allotment ENABLE ROW LEVEL SECURITY;
ALTER TABLE comp_record ENABLE ROW LEVEL SECURITY;
ALTER TABLE shortlist ENABLE ROW LEVEL SECURITY;

CREATE POLICY org_isolation_unit_allotment ON unit_allotment USING (org_id = NULLIF(current_setting('app.org_id', true), '')::uuid);
CREATE POLICY org_isolation_comp_record ON comp_record USING (org_id = NULLIF(current_setting('app.org_id', true), '')::uuid);
CREATE POLICY org_isolation_shortlist ON shortlist USING (org_id = NULLIF(current_setting('app.org_id', true), '')::uuid);
