-- =============================================================================
-- PropSphere AI — Phase 3 & 4 Schema: Trust Accounting, Society/HOA, AI KB
-- =============================================================================

CREATE TABLE IF NOT EXISTS trust_account (
    id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    org_id          UUID NOT NULL REFERENCES org(id),
    account_name    TEXT NOT NULL,
    account_kind    VARCHAR(24) NOT NULL CHECK (account_kind IN ('TRUST_CLIENT', 'OPERATING')),
    bank_ref_masked TEXT NOT NULL,
    balance         NUMERIC(19, 4) NOT NULL DEFAULT 0,
    currency_code   CHAR(3) NOT NULL DEFAULT 'INR',
    created_at      TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS trust_transaction (
    id                  UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    org_id              UUID NOT NULL REFERENCES org(id),
    trust_account_id    UUID NOT NULL REFERENCES trust_account(id),
    lease_id            UUID REFERENCES lease(id),
    tx_kind             VARCHAR(32) NOT NULL CHECK (tx_kind IN ('DEPOSIT_IN', 'DEPOSIT_REFUND', 'DEDUCTION_TRANSFER', 'OWNER_PAYOUT')),
    amount              NUMERIC(19, 4) NOT NULL CHECK (amount > 0),
    created_at          TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS deposit (
    id                  UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    org_id              UUID NOT NULL REFERENCES org(id),
    lease_id            UUID NOT NULL REFERENCES lease(id),
    trust_account_id    UUID NOT NULL REFERENCES trust_account(id),
    amount_held         NUMERIC(19, 4) NOT NULL CHECK (amount_held >= 0),
    status              VARCHAR(24) NOT NULL DEFAULT 'HELD' CHECK (status IN ('HELD', 'DISPUTED', 'PARTIALLY_RETURNED', 'RETURNED')),
    created_at          TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS association (
    id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    org_id          UUID NOT NULL REFERENCES org(id),
    project_id      UUID REFERENCES project(id),
    name            TEXT NOT NULL,
    registration_no TEXT,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS visitor_pass (
    id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    org_id          UUID NOT NULL REFERENCES org(id),
    association_id  UUID NOT NULL REFERENCES association(id),
    unit_label      TEXT NOT NULL,
    visitor_name    TEXT NOT NULL,
    pass_code       VARCHAR(12) NOT NULL,
    valid_until     TIMESTAMPTZ NOT NULL,
    status          VARCHAR(24) NOT NULL DEFAULT 'ACTIVE' CHECK (status IN ('ACTIVE', 'USED', 'EXPIRED', 'REVOKED')),
    created_at      TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS kb_document (
    id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    org_id          UUID NOT NULL,
    acl_scope       VARCHAR(24) NOT NULL CHECK (acl_scope IN ('PUBLIC_CORPUS', 'PRIVATE_TENANT')),
    owner_user_id   UUID,
    title           TEXT NOT NULL,
    version_tag     TEXT NOT NULL,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS kb_chunk (
    id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    org_id          UUID NOT NULL,
    document_id     UUID NOT NULL REFERENCES kb_document(id) ON DELETE CASCADE,
    page_number     INT NOT NULL DEFAULT 1,
    content         TEXT NOT NULL,
    embedding       vector(1536)
);

-- Enable RLS on all Phase 3/4 tables
ALTER TABLE trust_account ENABLE ROW LEVEL SECURITY;
ALTER TABLE trust_transaction ENABLE ROW LEVEL SECURITY;
ALTER TABLE deposit ENABLE ROW LEVEL SECURITY;
ALTER TABLE association ENABLE ROW LEVEL SECURITY;
ALTER TABLE visitor_pass ENABLE ROW LEVEL SECURITY;
ALTER TABLE kb_document ENABLE ROW LEVEL SECURITY;
ALTER TABLE kb_chunk ENABLE ROW LEVEL SECURITY;

CREATE POLICY org_isolation_trust_account ON trust_account USING (org_id = NULLIF(current_setting('app.org_id', true), '')::uuid);
CREATE POLICY org_isolation_trust_tx ON trust_transaction USING (org_id = NULLIF(current_setting('app.org_id', true), '')::uuid);
CREATE POLICY org_isolation_deposit ON deposit USING (org_id = NULLIF(current_setting('app.org_id', true), '')::uuid);
CREATE POLICY org_isolation_association ON association USING (org_id = NULLIF(current_setting('app.org_id', true), '')::uuid);
CREATE POLICY org_isolation_visitor_pass ON visitor_pass USING (org_id = NULLIF(current_setting('app.org_id', true), '')::uuid);
CREATE POLICY org_isolation_kb_document ON kb_document USING (
    acl_scope = 'PUBLIC_CORPUS' OR org_id = NULLIF(current_setting('app.org_id', true), '')::uuid
);
CREATE POLICY org_isolation_kb_chunk ON kb_chunk USING (
    org_id = NULLIF(current_setting('app.org_id', true), '')::uuid
);
