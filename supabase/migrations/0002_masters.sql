-- 0002_masters.sql: Master data management & mandatory field configurations

-- Table: masters
CREATE TABLE masters (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    category TEXT NOT NULL,
    name TEXT NOT NULL,
    extra JSONB DEFAULT '{}'::jsonb,
    is_active BOOLEAN DEFAULT true,
    sort_order INT DEFAULT 0,
    created_at TIMESTAMPTZ DEFAULT now(),
    updated_at TIMESTAMPTZ DEFAULT now(),
    created_by UUID REFERENCES users(id)
);

CREATE TRIGGER update_masters_updated_at
    BEFORE UPDATE ON masters
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();

CREATE UNIQUE INDEX idx_masters_category_name ON masters(category, name);
CREATE INDEX idx_masters_category_active ON masters(category) WHERE is_active = true;
CREATE INDEX idx_masters_created_by ON masters(created_by);

ALTER TABLE masters ENABLE ROW LEVEL SECURITY;

-- Table: mandatory_field_config
CREATE TABLE mandatory_field_config (
    field_key TEXT PRIMARY KEY,
    is_mandatory BOOLEAN DEFAULT false,
    updated_at TIMESTAMPTZ DEFAULT now()
);

CREATE TRIGGER update_mandatory_field_config_updated_at
    BEFORE UPDATE ON mandatory_field_config
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();

ALTER TABLE mandatory_field_config ENABLE ROW LEVEL SECURITY;

-- Seed mandatory field configuration for New Enquiry form (Sections A-D)
INSERT INTO mandatory_field_config (field_key, is_mandatory) VALUES
    ('enquiry.customerName', true),
    ('enquiry.phone', true),
    ('enquiry.email', false),
    ('enquiry.salutation', false),
    ('enquiry.firstName', false),
    ('enquiry.lastName', false),
    ('enquiry.alternatePhone', false),
    ('enquiry.whatsappSameAsMobile', false),
    ('enquiry.dob', false),
    ('enquiry.nationality', false),
    ('enquiry.country', false),
    ('enquiry.state', false),
    ('enquiry.city', false),
    ('enquiry.area', false),
    ('enquiry.address', false),
    ('enquiry.occupation', false),
    ('enquiry.organization', false),
    ('enquiry.position', false),
    ('enquiry.education', false),
    ('enquiry.annualIncome', false),
    ('enquiry.projectInterested', false),
    ('enquiry.budget', false),
    ('enquiry.unitType', false),
    ('enquiry.purpose', false),
    ('enquiry.possessionTimeline', false),
    ('enquiry.preferredLocations', false),
    ('enquiry.parking', false),
    ('enquiry.fundingSource', false),
    ('enquiry.bankName', false),
    ('enquiry.firstQuestion', false),
    ('enquiry.source', false),
    ('enquiry.enquiryType', false),
    ('enquiry.campaignId', false),
    ('enquiry.channelPartnerId', false),
    ('enquiry.contactType', false),
    ('enquiry.prospectGrade', false),
    ('enquiry.salesPoint', false),
    ('enquiry.assignedTo', false)
ON CONFLICT (field_key) DO NOTHING;
