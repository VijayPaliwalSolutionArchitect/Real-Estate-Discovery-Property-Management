-- =============================================================================
-- PropSphere AI — Phase 3/4 Schema: Deals, Mortgage Finance, Tenant Screening
-- Domains: DEAL (Offers & Transactions), FIN (Mortgage), TNT (Screening & FCRA),
--          CMP-05/06 (Consent & No-Raw-Aadhaar)
-- =============================================================================

CREATE TABLE IF NOT EXISTS offer (
    id                  UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    org_id              UUID NOT NULL REFERENCES org(id),
    listing_id          UUID NOT NULL REFERENCES listing(id),
    buyer_user_id       UUID REFERENCES app_user(id),
    amount              NUMERIC(19, 4) NOT NULL CHECK (amount > 0),
    currency_code       CHAR(3) NOT NULL DEFAULT 'INR',
    conditions_json     JSONB NOT NULL DEFAULT '{}'::jsonb,
    status              VARCHAR(24) NOT NULL DEFAULT 'OFFER' CHECK (status IN (
                            'OFFER', 'COUNTERED', 'ACCEPTED', 'DECLINED', 'EXPIRED', 'WITHDRAWN'
                        )),
    expires_at          TIMESTAMPTZ NOT NULL,
    created_at          TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS earnest_booking (
    id                  UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    org_id              UUID NOT NULL REFERENCES org(id),
    offer_id            UUID NOT NULL REFERENCES offer(id),
    escrow_ref          TEXT NOT NULL,
    amount              NUMERIC(19, 4) NOT NULL CHECK (amount > 0),
    refund_rule_code    TEXT NOT NULL,
    status              VARCHAR(24) NOT NULL DEFAULT 'HELD' CHECK (status IN ('HELD', 'APPLIED', 'REFUNDED', 'FORFEITED')),
    created_at          TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS rental_application (
    id                  UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    org_id              UUID NOT NULL REFERENCES org(id),
    listing_id          UUID NOT NULL REFERENCES listing(id),
    applicant_name      TEXT NOT NULL,
    monthly_income      NUMERIC(19, 4) NOT NULL CHECK (monthly_income >= 0),
    kyc_provider_ref    TEXT,                                -- DigiLocker/OKYC ref; NEVER raw Aadhaar (CMP-06)
    consent_granted     BOOLEAN NOT NULL DEFAULT FALSE,      -- TNT-03 written consent required
    status              VARCHAR(24) NOT NULL DEFAULT 'SUBMITTED' CHECK (status IN (
                            'STARTED', 'SUBMITTED', 'SCREENING', 'DECISION_PENDING', 'APPROVED', 'DECLINED', 'WITHDRAWN'
                        )),
    decision_reason     TEXT,
    created_at          TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS adverse_action_notice (
    id                  UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    org_id              UUID NOT NULL REFERENCES org(id),
    application_id      UUID NOT NULL REFERENCES rental_application(id),
    cra_name            TEXT NOT NULL,
    reason_summary      TEXT NOT NULL,
    issued_at           TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE offer ENABLE ROW LEVEL SECURITY;
ALTER TABLE earnest_booking ENABLE ROW LEVEL SECURITY;
ALTER TABLE rental_application ENABLE ROW LEVEL SECURITY;
ALTER TABLE adverse_action_notice ENABLE ROW LEVEL SECURITY;

CREATE POLICY org_isolation_offer ON offer USING (org_id = NULLIF(current_setting('app.org_id', true), '')::uuid);
CREATE POLICY org_isolation_earnest ON earnest_booking USING (org_id = NULLIF(current_setting('app.org_id', true), '')::uuid);
CREATE POLICY org_isolation_rental_app ON rental_application USING (org_id = NULLIF(current_setting('app.org_id', true), '')::uuid);
CREATE POLICY org_isolation_adverse_action ON adverse_action_notice USING (org_id = NULLIF(current_setting('app.org_id', true), '')::uuid);
