-- 0006_quotations_bookings.sql: Quotations, unit bookings, payment milestones and KYC records

-- Table: quotations
CREATE TABLE quotations (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    version INT NOT NULL DEFAULT 1,
    enquiry_id UUID REFERENCES enquiries(id),
    unit_id UUID REFERENCES units(id),
    carpet_area NUMERIC,
    base_rate NUMERIC,
    agreement_value NUMERIC,
    floor_rise_charge NUMERIC,
    plc_charge NUMERIC,
    parking_charge NUMERIC,
    other_charges JSONB DEFAULT '[]'::jsonb,
    discount_type TEXT CHECK (discount_type IN ('percent', 'amount')),
    discount_value NUMERIC,
    discount_amount NUMERIC,
    approved_by UUID REFERENCES users(id),
    gst_percent NUMERIC,
    gst_amount NUMERIC,
    stamp_duty_percent NUMERIC,
    stamp_duty_amount NUMERIC,
    registration_charge NUMERIC,
    grand_total NUMERIC,
    payment_plan_id UUID REFERENCES masters(id),
    installments JSONB DEFAULT '[]'::jsonb,
    created_at TIMESTAMPTZ DEFAULT now(),
    updated_at TIMESTAMPTZ DEFAULT now(),
    created_by UUID REFERENCES users(id),
    CONSTRAINT unique_enquiry_quotation_version UNIQUE (enquiry_id, version)
);

CREATE TRIGGER update_quotations_updated_at
    BEFORE UPDATE ON quotations
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();

CREATE INDEX idx_quotations_enquiry_id ON quotations(enquiry_id);
CREATE INDEX idx_quotations_unit_id ON quotations(unit_id);
CREATE INDEX idx_quotations_approved_by ON quotations(approved_by);
CREATE INDEX idx_quotations_created_by ON quotations(created_by);

ALTER TABLE quotations ENABLE ROW LEVEL SECURITY;

-- Table: bookings
CREATE TABLE bookings (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    enquiry_id UUID REFERENCES enquiries(id),
    customer_name TEXT NOT NULL,
    project_id UUID REFERENCES projects(id),
    tower_id UUID REFERENCES towers(id),
    unit_id UUID UNIQUE REFERENCES units(id),
    booking_date DATE,
    booking_amount NUMERIC,
    total_value NUMERIC,
    payment_status TEXT CHECK (payment_status IN ('Paid', 'Partial', 'Pending')),
    status TEXT CHECK (status IN ('Approved', 'Pending Approval', 'Cancelled', 'Active', 'Agreement Done', 'Registered')),
    co_applicant_name TEXT,
    co_applicant_relation TEXT,
    co_applicant_pan TEXT,
    co_applicant_mobile TEXT,
    payment_plan_id UUID REFERENCES masters(id),
    agreement_value NUMERIC,
    received_amount NUMERIC,
    balance_amount NUMERIC,
    customer_phone TEXT,
    customer_email TEXT,
    customer_pan TEXT,
    payment_mode TEXT,
    reference_no TEXT,
    payment_date DATE,
    cancelled_at TIMESTAMPTZ,
    cancel_reason TEXT,
    cancel_refund_note TEXT,
    created_at TIMESTAMPTZ DEFAULT now(),
    updated_at TIMESTAMPTZ DEFAULT now(),
    created_by UUID REFERENCES users(id)
);

CREATE TRIGGER update_bookings_updated_at
    BEFORE UPDATE ON bookings
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();

CREATE INDEX idx_bookings_enquiry_id ON bookings(enquiry_id);
CREATE INDEX idx_bookings_project_id ON bookings(project_id);
CREATE INDEX idx_bookings_tower_id ON bookings(tower_id);
CREATE INDEX idx_bookings_unit_id ON bookings(unit_id);
CREATE INDEX idx_bookings_status ON bookings(status);
CREATE INDEX idx_bookings_payment_status ON bookings(payment_status);
CREATE INDEX idx_bookings_booking_date ON bookings(booking_date);
CREATE INDEX idx_bookings_created_by ON bookings(created_by);

ALTER TABLE bookings ENABLE ROW LEVEL SECURITY;

-- Table: payment_milestones
CREATE TABLE payment_milestones (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    booking_id UUID REFERENCES bookings(id) ON DELETE CASCADE,
    name TEXT NOT NULL,
    percent NUMERIC,
    amount NUMERIC,
    received NUMERIC DEFAULT 0,
    balance NUMERIC,
    due_date DATE,
    status TEXT CHECK (status IN ('Pending', 'Paid')),
    created_at TIMESTAMPTZ DEFAULT now(),
    updated_at TIMESTAMPTZ DEFAULT now(),
    created_by UUID REFERENCES users(id)
);

CREATE TRIGGER update_payment_milestones_updated_at
    BEFORE UPDATE ON payment_milestones
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();

CREATE INDEX idx_payment_milestones_booking_id ON payment_milestones(booking_id);
CREATE INDEX idx_payment_milestones_status ON payment_milestones(status);
CREATE INDEX idx_payment_milestones_due_date ON payment_milestones(due_date);
CREATE INDEX idx_payment_milestones_created_by ON payment_milestones(created_by);

ALTER TABLE payment_milestones ENABLE ROW LEVEL SECURITY;

-- Table: kyc_items
CREATE TABLE kyc_items (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    booking_id UUID REFERENCES bookings(id) ON DELETE CASCADE,
    doc_type_id UUID REFERENCES masters(id),
    received BOOLEAN DEFAULT false,
    created_at TIMESTAMPTZ DEFAULT now(),
    updated_at TIMESTAMPTZ DEFAULT now(),
    created_by UUID REFERENCES users(id)
);

CREATE TRIGGER update_kyc_items_updated_at
    BEFORE UPDATE ON kyc_items
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();

CREATE INDEX idx_kyc_items_booking_id ON kyc_items(booking_id);
CREATE INDEX idx_kyc_items_doc_type_id ON kyc_items(doc_type_id);
CREATE INDEX idx_kyc_items_created_by ON kyc_items(created_by);

ALTER TABLE kyc_items ENABLE ROW LEVEL SECURITY;
