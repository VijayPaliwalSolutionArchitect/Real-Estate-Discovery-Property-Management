-- =============================================================================
-- PropSphere AI — Phase 2/3 Schema: Inspections, Owner Payouts, Docs, Tax, DSAR
-- Domains: INS, OWN, DOC, ACC, CMP-05
-- =============================================================================

CREATE TABLE IF NOT EXISTS inspection (
    id                  UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    org_id              UUID NOT NULL REFERENCES org(id),
    property_id         UUID NOT NULL REFERENCES property(id),
    lease_id            UUID REFERENCES lease(id),
    inspection_kind     VARCHAR(24) NOT NULL CHECK (inspection_kind IN ('MOVE_IN', 'MOVE_OUT', 'PERIODIC')),
    status              VARCHAR(24) NOT NULL DEFAULT 'DRAFT' CHECK (status IN ('DRAFT', 'SYNCED', 'SIGNED', 'DISPUTED')),
    captured_offline_at TIMESTAMPTZ,
    tenant_signed_at    TIMESTAMPTZ,
    created_at          TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS payout (
    id                  UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    org_id              UUID NOT NULL REFERENCES org(id),
    owner_user_id       UUID REFERENCES app_user(id),
    gross_rent          NUMERIC(19, 4) NOT NULL,
    management_fee      NUMERIC(19, 4) NOT NULL DEFAULT 0,
    tds_withheld        NUMERIC(19, 4) NOT NULL DEFAULT 0,
    net_payout          NUMERIC(19, 4) NOT NULL,
    initiated_by_id     UUID,
    approved_by_id      UUID,                                -- ADM-02: Dual approval required
    status              VARCHAR(24) NOT NULL DEFAULT 'PENDING_APPROVAL' CHECK (status IN (
                            'PENDING_APPROVAL', 'APPROVED', 'SETTLED', 'FAILED', 'REJECTED'
                        )),
    created_at          TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS dsar_request (
    id                  UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    org_id              UUID NOT NULL REFERENCES org(id),
    user_id             UUID NOT NULL REFERENCES app_user(id),
    request_kind        VARCHAR(24) NOT NULL CHECK (request_kind IN ('EXPORT', 'CORRECT', 'DELETE')),
    legal_hold          BOOLEAN NOT NULL DEFAULT FALSE,
    status              VARCHAR(24) NOT NULL DEFAULT 'OPEN' CHECK (status IN ('OPEN', 'IN_PROGRESS', 'COMPLETED', 'BLOCKED_LEGAL_HOLD')),
    due_at              TIMESTAMPTZ NOT NULL,
    created_at          TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE inspection ENABLE ROW LEVEL SECURITY;
ALTER TABLE payout ENABLE ROW LEVEL SECURITY;
ALTER TABLE dsar_request ENABLE ROW LEVEL SECURITY;

CREATE POLICY org_isolation_inspection ON inspection USING (org_id = NULLIF(current_setting('app.org_id', true), '')::uuid);
CREATE POLICY org_isolation_payout ON payout USING (org_id = NULLIF(current_setting('app.org_id', true), '')::uuid);
CREATE POLICY org_isolation_dsar ON dsar_request USING (org_id = NULLIF(current_setting('app.org_id', true), '')::uuid);
