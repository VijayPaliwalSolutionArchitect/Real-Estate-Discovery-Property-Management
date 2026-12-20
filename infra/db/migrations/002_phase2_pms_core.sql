-- =============================================================================
-- PropSphere AI — Phase 2 PMS Core Schema & Row-Level Security (PSP-PRD-v2.0)
-- Domains: PMS (Leases), RCT (Rent & Double-Entry Ledger), MNT (Maintenance),
--          INS (Inspections), OWN (Owner Statements)
-- =============================================================================

CREATE TABLE IF NOT EXISTS lease (
    id                  UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    org_id              UUID NOT NULL REFERENCES org(id),
    property_id         UUID NOT NULL REFERENCES property(id),
    status              VARCHAR(32) NOT NULL DEFAULT 'DRAFT' CHECK (status IN (
                            'DRAFT', 'PENDING_SIGNATURE', 'ACTIVE', 'RENEWAL_OFFERED',
                            'RENEWED', 'NOTICE_SERVED', 'ENDED', 'SETTLED',
                            'TERMINATED', 'DISPUTED', 'HOLDOVER'
                        )),
    start_date          DATE NOT NULL,
    end_date            DATE NOT NULL,
    monthly_rent        NUMERIC(19, 4) NOT NULL CHECK (monthly_rent > 0),
    security_deposit    NUMERIC(19, 4) NOT NULL CHECK (security_deposit >= 0),
    currency_code       CHAR(3) NOT NULL DEFAULT 'INR',
    escalation_pct      NUMERIC(5, 2) NOT NULL DEFAULT 5.00,
    lock_in_months      INT NOT NULL DEFAULT 6,
    notice_days         INT NOT NULL DEFAULT 30,
    created_at          TIMESTAMPTZ NOT NULL DEFAULT now(),
    CHECK (end_date > start_date)
);

CREATE INDEX IF NOT EXISTS ix_lease_org_property ON lease (org_id, property_id);

CREATE TABLE IF NOT EXISTS invoice (
    id                  UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    org_id              UUID NOT NULL REFERENCES org(id),
    lease_id            UUID NOT NULL REFERENCES lease(id),
    invoice_number      TEXT NOT NULL UNIQUE,                -- Sequential per-series (RCT-02)
    billing_month       DATE NOT NULL,
    principal_amount    NUMERIC(19, 4) NOT NULL CHECK (principal_amount >= 0),
    late_fee_amount     NUMERIC(19, 4) NOT NULL DEFAULT 0,
    tax_amount          NUMERIC(19, 4) NOT NULL DEFAULT 0,
    paid_amount         NUMERIC(19, 4) NOT NULL DEFAULT 0,
    due_date            DATE NOT NULL,
    status              VARCHAR(24) NOT NULL DEFAULT 'ISSUED' CHECK (status IN ('ISSUED', 'PARTIAL', 'PAID', 'OVERDUE', 'VOID')),
    is_immutable        BOOLEAN NOT NULL DEFAULT TRUE,       -- RCT-02: immutable once issued
    created_at          TIMESTAMPTZ NOT NULL DEFAULT now(),
    UNIQUE (lease_id, billing_month)                         -- RCT-01: idempotent monthly rent run
);

CREATE TABLE IF NOT EXISTS rent_payment (
    id                  UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    org_id              UUID NOT NULL REFERENCES org(id),
    lease_id            UUID NOT NULL REFERENCES lease(id),
    amount              NUMERIC(19, 4) NOT NULL CHECK (amount > 0),
    channel             VARCHAR(24) NOT NULL CHECK (channel IN ('UPI', 'ENACH', 'CARD', 'NEFT', 'CHEQUE', 'CASH')),
    provider_ref        TEXT,
    received_at         TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS payment_allocation (
    id                  UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    org_id              UUID NOT NULL REFERENCES org(id),
    payment_id          UUID NOT NULL REFERENCES rent_payment(id),
    invoice_id          UUID NOT NULL REFERENCES invoice(id),
    bucket              VARCHAR(24) NOT NULL CHECK (bucket IN ('FEES', 'LATE_FEE', 'PRINCIPAL')),
    allocated_amount    NUMERIC(19, 4) NOT NULL CHECK (allocated_amount > 0),
    created_at          TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS ledger_entry (
    id                  UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    org_id              UUID NOT NULL REFERENCES org(id),
    journal_id          UUID NOT NULL,
    account_code        VARCHAR(32) NOT NULL,                -- e.g. '1010_BANK_OPERATING', '1200_AR_RENT', '4000_RENT_INCOME'
    debit               NUMERIC(19, 4) NOT NULL DEFAULT 0 CHECK (debit >= 0),
    credit              NUMERIC(19, 4) NOT NULL DEFAULT 0 CHECK (credit >= 0),
    reference_type      TEXT NOT NULL,
    reference_id        UUID NOT NULL,
    posted_at           TIMESTAMPTZ NOT NULL DEFAULT now(),
    CHECK ((debit > 0 AND credit = 0) OR (credit > 0 AND debit = 0))
);

CREATE TABLE IF NOT EXISTS vendor (
    id                  UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    org_id              UUID NOT NULL REFERENCES org(id),
    name                TEXT NOT NULL,
    trade               VARCHAR(32) NOT NULL,
    coi_expires_at      TIMESTAMPTZ NOT NULL,                -- MNT-03: fail-closed assignment if expired
    rating              NUMERIC(3, 2) NOT NULL DEFAULT 5.00
);

CREATE TABLE IF NOT EXISTS maintenance_ticket (
    id                  UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    org_id              UUID NOT NULL REFERENCES org(id),
    property_id         UUID NOT NULL REFERENCES property(id),
    lease_id            UUID REFERENCES lease(id),
    assigned_vendor_id  UUID REFERENCES vendor(id),
    priority            VARCHAR(16) NOT NULL CHECK (priority IN ('EMERGENCY', 'HIGH', 'MEDIUM', 'LOW')),
    status              VARCHAR(32) NOT NULL DEFAULT 'REPORTED',
    summary             TEXT NOT NULL,
    consent_to_enter    BOOLEAN NOT NULL DEFAULT FALSE,
    sla_due_at          TIMESTAMPTZ NOT NULL,
    created_at          TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Enable RLS on all Phase 2 tables
ALTER TABLE lease ENABLE ROW LEVEL SECURITY;
ALTER TABLE invoice ENABLE ROW LEVEL SECURITY;
ALTER TABLE rent_payment ENABLE ROW LEVEL SECURITY;
ALTER TABLE payment_allocation ENABLE ROW LEVEL SECURITY;
ALTER TABLE ledger_entry ENABLE ROW LEVEL SECURITY;
ALTER TABLE vendor ENABLE ROW LEVEL SECURITY;
ALTER TABLE maintenance_ticket ENABLE ROW LEVEL SECURITY;

CREATE POLICY org_isolation_lease ON lease USING (org_id = NULLIF(current_setting('app.org_id', true), '')::uuid);
CREATE POLICY org_isolation_invoice ON invoice USING (org_id = NULLIF(current_setting('app.org_id', true), '')::uuid);
CREATE POLICY org_isolation_rent_payment ON rent_payment USING (org_id = NULLIF(current_setting('app.org_id', true), '')::uuid);
CREATE POLICY org_isolation_payment_allocation ON payment_allocation USING (org_id = NULLIF(current_setting('app.org_id', true), '')::uuid);
CREATE POLICY org_isolation_ledger_entry ON ledger_entry USING (org_id = NULLIF(current_setting('app.org_id', true), '')::uuid);
CREATE POLICY org_isolation_vendor ON vendor USING (org_id = NULLIF(current_setting('app.org_id', true), '')::uuid);
CREATE POLICY org_isolation_maintenance_ticket ON maintenance_ticket USING (org_id = NULLIF(current_setting('app.org_id', true), '')::uuid);
