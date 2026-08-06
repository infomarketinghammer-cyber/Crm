-- 0009_auth_rls.sql: Supabase auth triggers, helper functions and Row Level Security (RLS) policies

--------------------------------------------------------------------------------
-- 1. HELPER FUNCTIONS FOR RLS POLICIES
--------------------------------------------------------------------------------

-- Function: Get current application user ID from public.users matching auth.uid()
CREATE OR REPLACE FUNCTION current_app_user_id()
RETURNS UUID AS $$
    SELECT id FROM users WHERE auth_id = auth.uid() LIMIT 1;
$$ LANGUAGE sql STABLE SECURITY DEFINER;

-- Function: Get current application user role from public.users matching auth.uid()
CREATE OR REPLACE FUNCTION current_app_role()
RETURNS TEXT AS $$
    SELECT role FROM users WHERE auth_id = auth.uid() LIMIT 1;
$$ LANGUAGE sql STABLE SECURITY DEFINER;

-- Function: Get current application user team from public.users matching auth.uid()
CREATE OR REPLACE FUNCTION current_app_team()
RETURNS TEXT AS $$
    SELECT team FROM users WHERE auth_id = auth.uid() LIMIT 1;
$$ LANGUAGE sql STABLE SECURITY DEFINER;


--------------------------------------------------------------------------------
-- 2. SUPABASE AUTH TRIGGER FOR USER LINKING & AUTO-PROVISIONING
--------------------------------------------------------------------------------

CREATE OR REPLACE FUNCTION handle_new_auth_user()
RETURNS TRIGGER AS $$
DECLARE
    existing_user_id UUID;
BEGIN
    -- Check if a public.users row already exists with this email (e.g. pre-seeded accounts)
    SELECT id INTO existing_user_id FROM public.users WHERE lower(email) = lower(NEW.email) LIMIT 1;

    IF existing_user_id IS NOT NULL THEN
        -- Link existing user record to auth.users.id
        UPDATE public.users
        SET auth_id = NEW.id,
            updated_at = now()
        WHERE id = existing_user_id;
    ELSE
        -- Create a new public.users record
        INSERT INTO public.users (
            auth_id,
            name,
            email,
            mobile,
            role,
            status,
            created_at,
            updated_at
        ) VALUES (
            NEW.id,
            COALESCE(NEW.raw_user_meta_data->>'name', split_part(NEW.email, '@', 1)),
            NEW.email,
            NEW.raw_user_meta_data->>'mobile',
            'Sales Executive',
            'Active',
            now(),
            now()
        );
    END IF;

    RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Drop trigger if already exists
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;

-- Create trigger on auth.users
CREATE TRIGGER on_auth_user_created
    AFTER INSERT ON auth.users
    FOR EACH ROW
    EXECUTE FUNCTION handle_new_auth_user();


--------------------------------------------------------------------------------
-- 3. ROW LEVEL SECURITY (RLS) POLICIES
--------------------------------------------------------------------------------

------------------------
-- 3.1 USERS TABLE
------------------------
-- Admin: full access
CREATE POLICY "Admin full access on users"
    ON users FOR ALL
    USING (current_app_role() = 'Admin')
    WITH CHECK (current_app_role() = 'Admin');

-- Sales Manager: read team members or self, edit self
CREATE POLICY "Manager read team users"
    ON users FOR SELECT
    USING (
        current_app_role() = 'Sales Manager' AND (
            team = current_app_team() OR
            reporting_manager_id = current_app_user_id() OR
            id = current_app_user_id()
        )
    );

CREATE POLICY "Manager update own record"
    ON users FOR UPDATE
    USING (current_app_role() = 'Sales Manager' AND id = current_app_user_id())
    WITH CHECK (current_app_role() = 'Sales Manager' AND id = current_app_user_id());

-- Sales Executive & Telecaller: read own record only
CREATE POLICY "Exec and Telecaller read own record"
    ON users FOR SELECT
    USING (
        current_app_role() IN ('Sales Executive', 'Telecaller') AND
        id = current_app_user_id()
    );


------------------------
-- 3.2 TEAMS TABLE
------------------------
-- Admin: full access
CREATE POLICY "Admin full access on teams"
    ON teams FOR ALL
    USING (current_app_role() = 'Admin')
    WITH CHECK (current_app_role() = 'Admin');

-- All authenticated roles: read teams
CREATE POLICY "Authenticated read teams"
    ON teams FOR SELECT
    USING (auth.role() = 'authenticated');


------------------------
-- 3.3 MASTERS & MANDATORY_FIELD_CONFIG
------------------------
-- Admin: full access
CREATE POLICY "Admin full access on masters"
    ON masters FOR ALL
    USING (current_app_role() = 'Admin')
    WITH CHECK (current_app_role() = 'Admin');

CREATE POLICY "Admin full access on mandatory_field_config"
    ON mandatory_field_config FOR ALL
    USING (current_app_role() = 'Admin')
    WITH CHECK (current_app_role() = 'Admin');

-- All authenticated roles: read masters and config
CREATE POLICY "Authenticated read masters"
    ON masters FOR SELECT
    USING (auth.role() = 'authenticated');

CREATE POLICY "Authenticated read mandatory_field_config"
    ON mandatory_field_config FOR SELECT
    USING (auth.role() = 'authenticated');


------------------------
-- 3.4 PROJECTS, TOWERS, UNITS
------------------------
-- Admin: full access
CREATE POLICY "Admin full access on projects"
    ON projects FOR ALL
    USING (current_app_role() = 'Admin')
    WITH CHECK (current_app_role() = 'Admin');

CREATE POLICY "Admin full access on towers"
    ON towers FOR ALL
    USING (current_app_role() = 'Admin')
    WITH CHECK (current_app_role() = 'Admin');

CREATE POLICY "Admin full access on units"
    ON units FOR ALL
    USING (current_app_role() = 'Admin')
    WITH CHECK (current_app_role() = 'Admin');

-- Sales Manager: read all, edit status
CREATE POLICY "Manager read projects" ON projects FOR SELECT USING (current_app_role() = 'Sales Manager');
CREATE POLICY "Manager edit projects" ON projects FOR UPDATE USING (current_app_role() = 'Sales Manager');

CREATE POLICY "Manager read towers" ON towers FOR SELECT USING (current_app_role() = 'Sales Manager');
CREATE POLICY "Manager edit towers" ON towers FOR UPDATE USING (current_app_role() = 'Sales Manager');

CREATE POLICY "Manager read units" ON units FOR SELECT USING (current_app_role() = 'Sales Manager');
CREATE POLICY "Manager edit units" ON units FOR UPDATE USING (current_app_role() = 'Sales Manager');

-- Executive & Telecaller: read-only
CREATE POLICY "Exec Telecaller read projects" ON projects FOR SELECT USING (current_app_role() IN ('Sales Executive', 'Telecaller'));
CREATE POLICY "Exec Telecaller read towers" ON towers FOR SELECT USING (current_app_role() IN ('Sales Executive', 'Telecaller'));
CREATE POLICY "Exec Telecaller read units" ON units FOR SELECT USING (current_app_role() IN ('Sales Executive', 'Telecaller'));


------------------------
-- 3.5 CAMPAIGNS, MEDIA BILLS, CHANNEL PARTNERS
------------------------
-- Admin: full access
CREATE POLICY "Admin full access on campaigns" ON campaigns FOR ALL USING (current_app_role() = 'Admin');
CREATE POLICY "Admin full access on media_bills" ON media_bills FOR ALL USING (current_app_role() = 'Admin');
CREATE POLICY "Admin full access on channel_partners" ON channel_partners FOR ALL USING (current_app_role() = 'Admin');

-- Manager & Exec: read-only
CREATE POLICY "Manager Exec read campaigns" ON campaigns FOR SELECT USING (current_app_role() IN ('Sales Manager', 'Sales Executive'));
CREATE POLICY "Manager Exec read media_bills" ON media_bills FOR SELECT USING (current_app_role() IN ('Sales Manager', 'Sales Executive'));
CREATE POLICY "Manager Exec read channel_partners" ON channel_partners FOR SELECT USING (current_app_role() IN ('Sales Manager', 'Sales Executive'));

-- Telecaller: no access to campaign/media/channel_partners (handled by RLS default deny)


------------------------
-- 3.6 LEAD SOURCE CONFIGS & UNPROCESSED LEADS
------------------------
-- Admin: full access
CREATE POLICY "Admin full access on lead_source_configs" ON lead_source_configs FOR ALL USING (current_app_role() = 'Admin');
CREATE POLICY "Admin full access on unprocessed_leads" ON unprocessed_leads FOR ALL USING (current_app_role() = 'Admin');

-- Manager: read access
CREATE POLICY "Manager read lead_source_configs" ON lead_source_configs FOR SELECT USING (current_app_role() = 'Sales Manager');
CREATE POLICY "Manager read unprocessed_leads" ON unprocessed_leads FOR SELECT USING (current_app_role() = 'Sales Manager');


------------------------
-- 3.7 ENQUIRIES TABLE
------------------------
-- Admin & Manager: full access
CREATE POLICY "Admin and Manager full access on enquiries"
    ON enquiries FOR ALL
    USING (current_app_role() IN ('Admin', 'Sales Manager'))
    WITH CHECK (current_app_role() IN ('Admin', 'Sales Manager'));

-- Executive & Telecaller: SELECT, INSERT, UPDATE only for own assigned leads (no DELETE)
CREATE POLICY "Exec and Telecaller read own enquiries"
    ON enquiries FOR SELECT
    USING (
        current_app_role() IN ('Sales Executive', 'Telecaller') AND
        assigned_to = current_app_user_id()
    );

CREATE POLICY "Exec and Telecaller insert enquiries"
    ON enquiries FOR INSERT
    WITH CHECK (
        current_app_role() IN ('Sales Executive', 'Telecaller') AND
        (assigned_to IS NULL OR assigned_to = current_app_user_id())
    );

CREATE POLICY "Exec and Telecaller update own enquiries"
    ON enquiries FOR UPDATE
    USING (
        current_app_role() IN ('Sales Executive', 'Telecaller') AND
        assigned_to = current_app_user_id()
    )
    WITH CHECK (
        current_app_role() IN ('Sales Executive', 'Telecaller') AND
        assigned_to = current_app_user_id()
    );


------------------------
-- 3.8 TIMELINE EVENTS, FOLLOWUPS, SITE VISITS
------------------------
-- Admin & Manager: full access
CREATE POLICY "Admin and Manager full access on timeline_events" ON timeline_events FOR ALL USING (current_app_role() IN ('Admin', 'Sales Manager'));
CREATE POLICY "Admin and Manager full access on followups" ON followups FOR ALL USING (current_app_role() IN ('Admin', 'Sales Manager'));
CREATE POLICY "Admin and Manager full access on site_visits" ON site_visits FOR ALL USING (current_app_role() IN ('Admin', 'Sales Manager'));

-- Executive & Telecaller: access only for assigned enquiries
CREATE POLICY "Exec Telecaller timeline_events"
    ON timeline_events FOR ALL
    USING (
        current_app_role() IN ('Sales Executive', 'Telecaller') AND
        EXISTS (
            SELECT 1 FROM enquiries e
            WHERE e.id = timeline_events.enquiry_id AND e.assigned_to = current_app_user_id()
        )
    );

CREATE POLICY "Exec Telecaller followups"
    ON followups FOR ALL
    USING (
        current_app_role() IN ('Sales Executive', 'Telecaller') AND
        (
            owner_id = current_app_user_id() OR
            EXISTS (
                SELECT 1 FROM enquiries e
                WHERE e.id = followups.enquiry_id AND e.assigned_to = current_app_user_id()
            )
        )
    );

CREATE POLICY "Exec Telecaller site_visits"
    ON site_visits FOR ALL
    USING (
        current_app_role() IN ('Sales Executive', 'Telecaller') AND
        (
            accompanied_by = current_app_user_id() OR
            EXISTS (
                SELECT 1 FROM enquiries e
                WHERE e.id = site_visits.enquiry_id AND e.assigned_to = current_app_user_id()
            )
        )
    );


------------------------
-- 3.9 QUOTATIONS TABLE
------------------------
-- Admin & Manager: full access
CREATE POLICY "Admin and Manager full access on quotations" ON quotations FOR ALL USING (current_app_role() IN ('Admin', 'Sales Manager'));

-- Executive: read, insert, update own enquiries' quotations
CREATE POLICY "Exec quotations access"
    ON quotations FOR ALL
    USING (
        current_app_role() = 'Sales Executive' AND
        EXISTS (
            SELECT 1 FROM enquiries e
            WHERE e.id = quotations.enquiry_id AND e.assigned_to = current_app_user_id()
        )
    );

-- Telecaller: SELECT only for own enquiries
CREATE POLICY "Telecaller quotations read"
    ON quotations FOR SELECT
    USING (
        current_app_role() = 'Telecaller' AND
        EXISTS (
            SELECT 1 FROM enquiries e
            WHERE e.id = quotations.enquiry_id AND e.assigned_to = current_app_user_id()
        )
    );


------------------------
-- 3.10 BOOKINGS, PAYMENT MILESTONES, KYC ITEMS
------------------------
-- Admin & Manager: full access
CREATE POLICY "Admin and Manager full access on bookings" ON bookings FOR ALL USING (current_app_role() IN ('Admin', 'Sales Manager'));
CREATE POLICY "Admin and Manager full access on payment_milestones" ON payment_milestones FOR ALL USING (current_app_role() IN ('Admin', 'Sales Manager'));
CREATE POLICY "Admin and Manager full access on kyc_items" ON kyc_items FOR ALL USING (current_app_role() IN ('Admin', 'Sales Manager'));

-- Executive: SELECT, INSERT, UPDATE for own enquiries' bookings (no DELETE)
CREATE POLICY "Exec bookings read"
    ON bookings FOR SELECT
    USING (
        current_app_role() = 'Sales Executive' AND
        EXISTS (
            SELECT 1 FROM enquiries e
            WHERE e.id = bookings.enquiry_id AND e.assigned_to = current_app_user_id()
        )
    );

CREATE POLICY "Exec bookings insert"
    ON bookings FOR INSERT
    WITH CHECK (
        current_app_role() = 'Sales Executive' AND
        EXISTS (
            SELECT 1 FROM enquiries e
            WHERE e.id = bookings.enquiry_id AND e.assigned_to = current_app_user_id()
        )
    );

CREATE POLICY "Exec bookings update"
    ON bookings FOR UPDATE
    USING (
        current_app_role() = 'Sales Executive' AND
        EXISTS (
            SELECT 1 FROM enquiries e
            WHERE e.id = bookings.enquiry_id AND e.assigned_to = current_app_user_id()
        )
    );

CREATE POLICY "Exec payment_milestones"
    ON payment_milestones FOR ALL
    USING (
        current_app_role() = 'Sales Executive' AND
        EXISTS (
            SELECT 1 FROM bookings b
            JOIN enquiries e ON e.id = b.enquiry_id
            WHERE b.id = payment_milestones.booking_id AND e.assigned_to = current_app_user_id()
        )
    );

CREATE POLICY "Exec kyc_items"
    ON kyc_items FOR ALL
    USING (
        current_app_role() = 'Sales Executive' AND
        EXISTS (
            SELECT 1 FROM bookings b
            JOIN enquiries e ON e.id = b.enquiry_id
            WHERE b.id = kyc_items.booking_id AND e.assigned_to = current_app_user_id()
        )
    );

-- Telecaller: no booking access (handled by default deny)


------------------------
-- 3.11 TARGETS TABLE
------------------------
-- Admin: full access
CREATE POLICY "Admin full access on targets" ON targets FOR ALL USING (current_app_role() = 'Admin');

-- Manager: read team's targets, update team's targets
CREATE POLICY "Manager read targets"
    ON targets FOR SELECT
    USING (
        current_app_role() = 'Sales Manager' AND
        EXISTS (
            SELECT 1 FROM users u
            WHERE u.id = targets.user_id AND (
                u.team = current_app_team() OR
                u.reporting_manager_id = current_app_user_id() OR
                u.id = current_app_user_id()
            )
        )
    );

CREATE POLICY "Manager update targets"
    ON targets FOR UPDATE
    USING (
        current_app_role() = 'Sales Manager' AND
        EXISTS (
            SELECT 1 FROM users u
            WHERE u.id = targets.user_id AND (
                u.team = current_app_team() OR
                u.reporting_manager_id = current_app_user_id()
            )
        )
    );

-- Executive & Telecaller: read own target
CREATE POLICY "Exec Telecaller read own target"
    ON targets FOR SELECT
    USING (
        current_app_role() IN ('Sales Executive', 'Telecaller') AND
        user_id = current_app_user_id()
    );


------------------------
-- 3.12 AUDIT LOG TABLE
------------------------
-- Admin: read all
CREATE POLICY "Admin read audit_log" ON audit_log FOR SELECT USING (current_app_role() = 'Admin');

-- Manager: read own team's audit logs
CREATE POLICY "Manager read audit_log"
    ON audit_log FOR SELECT
    USING (
        current_app_role() = 'Sales Manager' AND
        EXISTS (
            SELECT 1 FROM users u
            WHERE u.id = audit_log.actor_id AND (
                u.team = current_app_team() OR
                u.id = current_app_user_id()
            )
        )
    );

-- Executive & Telecaller: read own audit logs
CREATE POLICY "Exec Telecaller read audit_log"
    ON audit_log FOR SELECT
    USING (
        current_app_role() IN ('Sales Executive', 'Telecaller') AND
        actor_id = current_app_user_id()
    );

-- Insert policy for authenticated users to log actions
CREATE POLICY "Authenticated insert audit_log"
    ON audit_log FOR INSERT
    WITH CHECK (auth.role() = 'authenticated');


------------------------
-- 3.13 CHAT CONVERSATIONS & CHAT MESSAGES
------------------------
-- Admin: full access
CREATE POLICY "Admin full access on chat_conversations" ON chat_conversations FOR ALL USING (current_app_role() = 'Admin');
CREATE POLICY "Admin full access on chat_messages" ON chat_messages FOR ALL USING (current_app_role() = 'Admin');

-- All users: manage own conversations
CREATE POLICY "Users access own chat_conversations"
    ON chat_conversations FOR ALL
    USING (user_id = current_app_user_id())
    WITH CHECK (user_id = current_app_user_id());

CREATE POLICY "Users access own chat_messages"
    ON chat_messages FOR ALL
    USING (
        EXISTS (
            SELECT 1 FROM chat_conversations c
            WHERE c.id = chat_messages.conversation_id AND c.user_id = current_app_user_id()
        )
    );
