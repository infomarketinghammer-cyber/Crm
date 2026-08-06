-- 0007_targets_sequences.sql: Sales targets, sequences and human-readable ID generators

-- Table: targets
CREATE TABLE targets (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES users(id),
    target_amount NUMERIC,
    achieved_amount NUMERIC DEFAULT 0,
    month TEXT,
    period_start DATE,
    period_end DATE,
    target_leads INT,
    achieved_leads INT DEFAULT 0,
    created_at TIMESTAMPTZ DEFAULT now(),
    updated_at TIMESTAMPTZ DEFAULT now(),
    created_by UUID REFERENCES users(id)
);

CREATE TRIGGER update_targets_updated_at
    BEFORE UPDATE ON targets
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();

CREATE INDEX idx_targets_user_id ON targets(user_id);
CREATE INDEX idx_targets_period_start ON targets(period_start);
CREATE INDEX idx_targets_period_end ON targets(period_end);
CREATE INDEX idx_targets_created_by ON targets(created_by);

ALTER TABLE targets ENABLE ROW LEVEL SECURITY;

-- Sequences for human-readable display IDs
CREATE SEQUENCE enquiry_id_seq START WITH 1;
CREATE SEQUENCE booking_id_seq START WITH 1;
CREATE SEQUENCE campaign_code_seq START WITH 1;

-- Function to generate human-readable display IDs (e.g. ENQ-2026-0001)
CREATE OR REPLACE FUNCTION generate_display_id(prefix TEXT, seq REGCLASS)
RETURNS TEXT AS $$
BEGIN
    RETURN prefix || '-' || to_char(CURRENT_DATE, 'YYYY') || '-' || lpad(nextval(seq)::text, 4, '0');
END;
$$ LANGUAGE plpgsql;
