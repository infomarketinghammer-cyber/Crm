-- 0003_inventory.sql: Projects, towers and unit inventory management

-- Table: projects
CREATE TABLE projects (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name TEXT NOT NULL,
    rera_number TEXT,
    developer_name TEXT,
    location TEXT,
    address TEXT,
    type TEXT CHECK (type IN ('Residential', 'Commercial', 'Mixed', 'Plotted')),
    amenities UUID[],
    possession_date DATE,
    status TEXT CHECK (status IN ('Upcoming', 'Under Construction', 'Ready', 'Sold Out', 'Pre-Launch', 'Ready to Move')),
    description TEXT,
    total_land_area TEXT,
    total_towers INT,
    total_units INT,
    min_price NUMERIC,
    cover_image_url TEXT,
    brochure_url TEXT,
    created_at TIMESTAMPTZ DEFAULT now(),
    updated_at TIMESTAMPTZ DEFAULT now(),
    created_by UUID REFERENCES users(id)
);

CREATE TRIGGER update_projects_updated_at
    BEFORE UPDATE ON projects
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();

CREATE INDEX idx_projects_status ON projects(status);
CREATE INDEX idx_projects_type ON projects(type);
CREATE INDEX idx_projects_created_by ON projects(created_by);

ALTER TABLE projects ENABLE ROW LEVEL SECURITY;

-- Table: towers
CREATE TABLE towers (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    project_id UUID REFERENCES projects(id),
    name TEXT NOT NULL,
    total_floors INT,
    units_per_floor INT,
    lift_count INT,
    possession_date DATE,
    total_units INT,
    status TEXT CHECK (status IN ('Construction Started', 'Slab Completed', 'Finishing', 'Ready')),
    created_at TIMESTAMPTZ DEFAULT now(),
    updated_at TIMESTAMPTZ DEFAULT now(),
    created_by UUID REFERENCES users(id)
);

CREATE TRIGGER update_towers_updated_at
    BEFORE UPDATE ON towers
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();

CREATE INDEX idx_towers_project_id ON towers(project_id);
CREATE INDEX idx_towers_status ON towers(status);
CREATE INDEX idx_towers_created_by ON towers(created_by);

ALTER TABLE towers ENABLE ROW LEVEL SECURITY;

-- Table: units
CREATE TABLE units (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tower_id UUID REFERENCES towers(id),
    project_id UUID REFERENCES projects(id),
    unit_number TEXT NOT NULL,
    floor INT,
    type TEXT,
    carpet_area NUMERIC,
    built_up_area NUMERIC,
    facing TEXT CHECK (facing IN ('East', 'West', 'North', 'South', 'Garden', 'Road')),
    base_rate NUMERIC,
    floor_rise_charge NUMERIC,
    plc_charge NUMERIC,
    parking_included BOOLEAN DEFAULT false,
    parking_charge NUMERIC,
    super_area NUMERIC,
    base_price NUMERIC,
    status TEXT CHECK (status IN ('Available', 'Hold', 'Blocked', 'Booked', 'Sold', 'Not for Sale', 'On Hold')),
    hold_expiry TIMESTAMPTZ,
    hold_notes TEXT,
    created_at TIMESTAMPTZ DEFAULT now(),
    updated_at TIMESTAMPTZ DEFAULT now(),
    created_by UUID REFERENCES users(id),
    CONSTRAINT unique_tower_unit UNIQUE (tower_id, unit_number)
);

CREATE TRIGGER update_units_updated_at
    BEFORE UPDATE ON units
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();

CREATE INDEX idx_units_tower_id ON units(tower_id);
CREATE INDEX idx_units_project_id ON units(project_id);
CREATE INDEX idx_units_status ON units(status);
CREATE INDEX idx_units_floor ON units(floor);
CREATE INDEX idx_units_type ON units(type);
CREATE INDEX idx_units_created_by ON units(created_by);

ALTER TABLE units ENABLE ROW LEVEL SECURITY;
