-- 0005_enquiries.sql: Enquiry lifecycle, timeline, followups and site visits

-- Table: enquiries
CREATE TABLE enquiries (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    customer_name TEXT NOT NULL,
    email TEXT,
    phone TEXT,
    source TEXT,
    status TEXT CHECK (status IN ('New', 'Contacted', 'Pending Followup', 'Site Visit', 'Booked', 'Lost')),
    project_interested_id UUID REFERENCES projects(id),
    budget TEXT,
    enquiry_date DATE DEFAULT CURRENT_DATE,
    assigned_to UUID REFERENCES users(id),
    notes TEXT,
    salutation TEXT,
    first_name TEXT,
    last_name TEXT,
    alternate_phone TEXT,
    whatsapp_same_as_mobile BOOLEAN DEFAULT false,
    dob DATE,
    nationality TEXT,
    country TEXT,
    state TEXT,
    city TEXT,
    area TEXT,
    address TEXT,
    occupation TEXT,
    organization TEXT,
    position TEXT,
    education TEXT,
    annual_income TEXT,
    unit_type TEXT,
    purpose TEXT,
    possession_timeline TEXT,
    preferred_locations TEXT[],
    parking TEXT,
    funding_source TEXT,
    bank_name TEXT,
    first_question TEXT,
    enquiry_type TEXT,
    campaign_id UUID REFERENCES campaigns(id),
    channel_partner_id UUID REFERENCES channel_partners(id),
    contact_type TEXT CHECK (contact_type IN ('Hot', 'Warm', 'Cold', '')),
    prospect_grade TEXT,
    sales_point TEXT,
    lead_id_display TEXT UNIQUE,
    created_at TIMESTAMPTZ DEFAULT now(),
    updated_at TIMESTAMPTZ DEFAULT now(),
    created_by UUID REFERENCES users(id)
);

CREATE TRIGGER update_enquiries_updated_at
    BEFORE UPDATE ON enquiries
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();

CREATE INDEX idx_enquiries_phone ON enquiries(phone);
CREATE INDEX idx_enquiries_email ON enquiries(email);
CREATE INDEX idx_enquiries_status ON enquiries(status);
CREATE INDEX idx_enquiries_assigned_to ON enquiries(assigned_to);
CREATE INDEX idx_enquiries_project_interested_id ON enquiries(project_interested_id);
CREATE INDEX idx_enquiries_campaign_id ON enquiries(campaign_id);
CREATE INDEX idx_enquiries_channel_partner_id ON enquiries(channel_partner_id);
CREATE INDEX idx_enquiries_enquiry_date ON enquiries(enquiry_date);
CREATE INDEX idx_enquiries_created_at ON enquiries(created_at);
CREATE INDEX idx_enquiries_created_by ON enquiries(created_by);

ALTER TABLE enquiries ENABLE ROW LEVEL SECURITY;

-- Table: timeline_events
CREATE TABLE timeline_events (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    enquiry_id UUID REFERENCES enquiries(id) ON DELETE CASCADE,
    type TEXT CHECK (type IN ('created', 'stage_change', 'followup', 'site_visit', 'quotation', 'allocation', 'remark', 'merge')),
    title TEXT NOT NULL,
    description TEXT,
    user_id UUID REFERENCES users(id),
    created_at TIMESTAMPTZ DEFAULT now()
);

CREATE INDEX idx_timeline_events_enquiry_id ON timeline_events(enquiry_id);
CREATE INDEX idx_timeline_events_user_id ON timeline_events(user_id);
CREATE INDEX idx_timeline_events_created_at ON timeline_events(created_at);

ALTER TABLE timeline_events ENABLE ROW LEVEL SECURITY;

-- Table: followups
CREATE TABLE followups (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    enquiry_id UUID REFERENCES enquiries(id),
    date DATE,
    time TEXT,
    mode TEXT CHECK (mode IN ('Call', 'Email', 'In-Person', 'WhatsApp', 'SMS', 'Video Call')),
    notes TEXT,
    outcome TEXT,
    next_followup_date DATE,
    next_followup_time TEXT,
    next_followup_mode TEXT,
    status TEXT CHECK (status IN ('Pending', 'Completed')),
    owner_id UUID REFERENCES users(id),
    lead_stage_snapshot TEXT,
    completed_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ DEFAULT now(),
    updated_at TIMESTAMPTZ DEFAULT now(),
    created_by UUID REFERENCES users(id)
);

CREATE TRIGGER update_followups_updated_at
    BEFORE UPDATE ON followups
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();

CREATE INDEX idx_followups_enquiry_id ON followups(enquiry_id);
CREATE INDEX idx_followups_owner_id ON followups(owner_id);
CREATE INDEX idx_followups_status ON followups(status);
CREATE INDEX idx_followups_date ON followups(date);
CREATE INDEX idx_followups_next_followup_date ON followups(next_followup_date);
CREATE INDEX idx_followups_created_by ON followups(created_by);

ALTER TABLE followups ENABLE ROW LEVEL SECURITY;

-- Table: site_visits
CREATE TABLE site_visits (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    enquiry_id UUID REFERENCES enquiries(id),
    project_id UUID REFERENCES projects(id),
    visit_date DATE,
    visit_time TEXT,
    feedback TEXT,
    rating INT CHECK (rating >= 0 AND rating <= 5),
    status TEXT CHECK (status IN ('Scheduled', 'Completed', 'Cancelled', 'No-Show', 'Rescheduled')),
    pickup_required BOOLEAN DEFAULT false,
    pickup_location TEXT,
    accompanied_by UUID REFERENCES users(id),
    interest_level TEXT CHECK (interest_level IN ('High', 'Medium', 'Low', '')),
    units_shown UUID[],
    next_step TEXT,
    created_at TIMESTAMPTZ DEFAULT now(),
    updated_at TIMESTAMPTZ DEFAULT now(),
    created_by UUID REFERENCES users(id)
);

CREATE TRIGGER update_site_visits_updated_at
    BEFORE UPDATE ON site_visits
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();

CREATE INDEX idx_site_visits_enquiry_id ON site_visits(enquiry_id);
CREATE INDEX idx_site_visits_project_id ON site_visits(project_id);
CREATE INDEX idx_site_visits_status ON site_visits(status);
CREATE INDEX idx_site_visits_visit_date ON site_visits(visit_date);
CREATE INDEX idx_site_visits_accompanied_by ON site_visits(accompanied_by);
CREATE INDEX idx_site_visits_created_by ON site_visits(created_by);

ALTER TABLE site_visits ENABLE ROW LEVEL SECURITY;
