-- 0004_marketing_partners.sql: Campaigns, media bills, channel partners & lead integrations

-- Table: channel_partners
CREATE TABLE channel_partners (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    contact_person_name TEXT,
    company_name TEXT,
    rera_id TEXT,
    phone TEXT,
    email TEXT,
    pan TEXT,
    address TEXT,
    brokerage_percent NUMERIC DEFAULT 2,
    status TEXT CHECK (status IN ('Active', 'Pending Verification', 'Inactive')),
    created_at TIMESTAMPTZ DEFAULT now(),
    updated_at TIMESTAMPTZ DEFAULT now(),
    created_by UUID REFERENCES users(id)
);

CREATE TRIGGER update_channel_partners_updated_at
    BEFORE UPDATE ON channel_partners
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();

CREATE INDEX idx_channel_partners_status ON channel_partners(status);
CREATE INDEX idx_channel_partners_company_name ON channel_partners(company_name);
CREATE INDEX idx_channel_partners_phone ON channel_partners(phone);
CREATE INDEX idx_channel_partners_created_by ON channel_partners(created_by);

ALTER TABLE channel_partners ENABLE ROW LEVEL SECURITY;

-- Table: campaigns
CREATE TABLE campaigns (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name TEXT NOT NULL,
    code TEXT UNIQUE,
    project_id UUID REFERENCES projects(id),
    media_id UUID REFERENCES masters(id),
    agency_id UUID REFERENCES masters(id),
    source TEXT,
    budget NUMERIC,
    target_leads INT,
    start_date DATE,
    end_date DATE,
    description TEXT,
    status TEXT CHECK (status IN ('Planned', 'Running', 'Completed', 'Paused', 'Active')),
    created_at TIMESTAMPTZ DEFAULT now(),
    updated_at TIMESTAMPTZ DEFAULT now(),
    created_by UUID REFERENCES users(id)
);

CREATE TRIGGER update_campaigns_updated_at
    BEFORE UPDATE ON campaigns
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();

CREATE INDEX idx_campaigns_project_id ON campaigns(project_id);
CREATE INDEX idx_campaigns_media_id ON campaigns(media_id);
CREATE INDEX idx_campaigns_agency_id ON campaigns(agency_id);
CREATE INDEX idx_campaigns_status ON campaigns(status);
CREATE INDEX idx_campaigns_created_by ON campaigns(created_by);

ALTER TABLE campaigns ENABLE ROW LEVEL SECURITY;

-- Table: media_bills
CREATE TABLE media_bills (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    campaign_id UUID REFERENCES campaigns(id),
    bill_no TEXT,
    bill_date DATE,
    agency_id UUID REFERENCES masters(id),
    amount NUMERIC,
    gst_percent NUMERIC,
    total NUMERIC,
    payment_status TEXT CHECK (payment_status IN ('Pending', 'Paid')),
    paid_date DATE,
    created_at TIMESTAMPTZ DEFAULT now(),
    updated_at TIMESTAMPTZ DEFAULT now(),
    created_by UUID REFERENCES users(id)
);

CREATE TRIGGER update_media_bills_updated_at
    BEFORE UPDATE ON media_bills
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();

CREATE INDEX idx_media_bills_campaign_id ON media_bills(campaign_id);
CREATE INDEX idx_media_bills_agency_id ON media_bills(agency_id);
CREATE INDEX idx_media_bills_payment_status ON media_bills(payment_status);
CREATE INDEX idx_media_bills_created_by ON media_bills(created_by);

ALTER TABLE media_bills ENABLE ROW LEVEL SECURITY;

-- Table: lead_source_configs
CREATE TABLE lead_source_configs (
    id TEXT PRIMARY KEY CHECK (id IN ('facebook', 'google', 'magicbricks', '99acres', 'housing', 'website')),
    name TEXT,
    enabled BOOLEAN DEFAULT false,
    api_key TEXT,
    webhook_url TEXT,
    field_mapping JSONB DEFAULT '{}'::jsonb,
    default_assignment_type TEXT CHECK (default_assignment_type IN ('round-robin', 'user')),
    default_assignment_user_id UUID REFERENCES users(id),
    updated_at TIMESTAMPTZ DEFAULT now()
);

CREATE TRIGGER update_lead_source_configs_updated_at
    BEFORE UPDATE ON lead_source_configs
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();

CREATE INDEX idx_lead_source_configs_assignment_user ON lead_source_configs(default_assignment_user_id);

ALTER TABLE lead_source_configs ENABLE ROW LEVEL SECURITY;

-- Table: unprocessed_leads
CREATE TABLE unprocessed_leads (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    source TEXT,
    payload JSONB,
    status TEXT CHECK (status IN ('Unprocessed', 'Processed')),
    created_at TIMESTAMPTZ DEFAULT now()
);

CREATE INDEX idx_unprocessed_leads_status ON unprocessed_leads(status);
CREATE INDEX idx_unprocessed_leads_source ON unprocessed_leads(source);

ALTER TABLE unprocessed_leads ENABLE ROW LEVEL SECURITY;
