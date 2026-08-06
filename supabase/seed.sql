-- EstatePro CRM Seed Data SQL
-- Contains initial masters (28 categories), demo users, projects, towers, units, enquiries, followups, site visits, bookings, campaigns, partners, lead source configs, and targets.

-- ==========================================
-- 1. DEMO USERS
-- ==========================================
INSERT INTO public.users (id, name, email, role, team, status, created_at) VALUES
('usr-1', 'Priya Sharma', 'priya.sharma@estatepro.in', 'Sales Executive', 'Team Alpha', 'Active', NOW()),
('usr-2', 'Vikram Singh', 'vikram.singh@estatepro.in', 'Sales Executive', 'Team Beta', 'Active', NOW()),
('usr-3', 'Anjali Patel', 'anjali.patel@estatepro.in', 'Sales Executive', 'Team Alpha', 'Active', NOW()),
('usr-4', 'Rahul Deshmukh', 'rahul.d@estatepro.in', 'Sales Manager', 'Global Sales', 'Active', NOW()),
('usr-5', 'Demo Admin', 'admin@estatepro.com', 'Admin', 'Management', 'Active', NOW())
ON CONFLICT (id) DO UPDATE SET
  name = EXCLUDED.name,
  email = EXCLUDED.email,
  role = EXCLUDED.role,
  team = EXCLUDED.team;

-- ==========================================
-- 2. MASTER CATEGORIES AND ITEMS (28 Categories)
-- ==========================================

-- Master Categories
INSERT INTO public.master_categories (id, code, name, is_active, created_at) VALUES
('cat-1', 'enquiry_type', 'Enquiry Type', true, NOW()),
('cat-2', 'source_of_info', 'Source of Information', true, NOW()),
('cat-3', 'contact_type', 'Contact Type', true, NOW()),
('cat-4', 'prospect_grade', 'Prospect Grade', true, NOW()),
('cat-5', 'lead_stage', 'Lead Stage', true, NOW()),
('cat-6', 'lost_reason', 'Lost Reason', true, NOW()),
('cat-7', 'first_question', 'First Question', true, NOW()),
('cat-8', 'followup_mode', 'Followup Mode', true, NOW()),
('cat-9', 'occupation', 'Occupation', true, NOW()),
('cat-10', 'organization', 'Organization', true, NOW()),
('cat-11', 'designation', 'Designation', true, NOW()),
('cat-12', 'education', 'Education', true, NOW()),
('cat-13', 'nationality', 'Nationality', true, NOW()),
('cat-14', 'funding_source', 'Funding Source', true, NOW()),
('cat-15', 'bank', 'Bank', true, NOW()),
('cat-16', 'location', 'Location', true, NOW()),
('cat-17', 'prospect_location', 'Prospect Location', true, NOW()),
('cat-18', 'budget_range', 'Budget Range', true, NOW()),
('cat-19', 'unit_type', 'Unit Type', true, NOW()),
('cat-20', 'possession_timeline', 'Possession Timeline', true, NOW()),
('cat-21', 'purpose_of_purchase', 'Purpose of Purchase', true, NOW()),
('cat-22', 'parking', 'Parking', true, NOW()),
('cat-23', 'sales_point', 'Sales Point', true, NOW()),
('cat-24', 'media', 'Media', true, NOW()),
('cat-25', 'agency', 'Agency', true, NOW()),
('cat-26', 'amenities', 'Amenities', true, NOW()),
('cat-27', 'document_type', 'Document Type', true, NOW()),
('cat-28', 'payment_plan', 'Payment Plan', true, NOW())
ON CONFLICT (id) DO NOTHING;

-- Master Items
INSERT INTO public.master_items (id, category_id, name, is_active, created_at) VALUES
-- 1. Enquiry Type
('et-1', 'cat-1', 'Walk-in', true, NOW()),
('et-2', 'cat-1', 'Phone', true, NOW()),
('et-3', 'cat-1', 'Website', true, NOW()),
('et-4', 'cat-1', 'Referral', true, NOW()),
('et-5', 'cat-1', 'Exhibition', true, NOW()),
('et-6', 'cat-1', 'Channel Partner', true, NOW()),

-- 2. Source of Information
('soi-1', 'cat-2', 'Newspaper', true, NOW()),
('soi-2', 'cat-2', 'Hoarding', true, NOW()),
('soi-3', 'cat-2', 'Facebook', true, NOW()),
('soi-4', 'cat-2', 'Google Ads', true, NOW()),
('soi-5', 'cat-2', 'MagicBricks', true, NOW()),
('soi-6', 'cat-2', '99acres', true, NOW()),
('soi-7', 'cat-2', 'Housing.com', true, NOW()),
('soi-8', 'cat-2', 'Friend/Family', true, NOW()),
('soi-9', 'cat-2', 'Site Branding', true, NOW()),
('soi-10', 'cat-2', 'Walk-in', true, NOW()),

-- 3. Contact Type
('ct-1', 'cat-3', 'Hot', true, NOW()),
('ct-2', 'cat-3', 'Warm', true, NOW()),
('ct-3', 'cat-3', 'Cold', true, NOW()),

-- 4. Prospect Grade
('pg-1', 'cat-4', 'A (Ready to buy <30 days)', true, NOW()),
('pg-2', 'cat-4', 'B (1–3 months)', true, NOW()),
('pg-3', 'cat-4', 'C (3–6 months)', true, NOW()),
('pg-4', 'cat-4', 'D (Just exploring)', true, NOW()),

-- 5. Lead Stage
('ls-1', 'cat-5', 'New', true, NOW()),
('ls-2', 'cat-5', 'Contacted', true, NOW()),
('ls-3', 'cat-5', 'Qualified', true, NOW()),
('ls-4', 'cat-5', 'Site Visit Scheduled', true, NOW()),
('ls-5', 'cat-5', 'Site Visit Done', true, NOW()),
('ls-6', 'cat-5', 'Negotiation', true, NOW()),
('ls-7', 'cat-5', 'Booking', true, NOW()),
('ls-8', 'cat-5', 'Lost', true, NOW()),
('ls-9', 'cat-5', 'Not Interested', true, NOW()),

-- 6. Lost Reason
('lr-1', 'cat-6', 'Booked', true, NOW()),
('lr-2', 'cat-6', 'Budget Mismatch', true, NOW()),
('lr-3', 'cat-6', 'Location Issue', true, NOW()),
('lr-4', 'cat-6', 'Bought Elsewhere', true, NOW()),
('lr-5', 'cat-6', 'Loan Rejected', true, NOW()),
('lr-6', 'cat-6', 'Not Responding', true, NOW()),
('lr-7', 'cat-6', 'Postponed', true, NOW()),

-- 7. First Question
('fq-1', 'cat-7', 'Price', true, NOW()),
('fq-2', 'cat-7', 'Possession Date', true, NOW()),
('fq-3', 'cat-7', 'Location', true, NOW()),
('fq-4', 'cat-7', 'Loan', true, NOW()),
('fq-5', 'cat-7', 'Amenities', true, NOW()),

-- 8. Followup Mode
('fm-1', 'cat-8', 'Call', true, NOW()),
('fm-2', 'cat-8', 'WhatsApp', true, NOW()),
('fm-3', 'cat-8', 'Email', true, NOW()),
('fm-4', 'cat-8', 'SMS', true, NOW()),
('fm-5', 'cat-8', 'In-Person Meeting', true, NOW()),
('fm-6', 'cat-8', 'Video Call', true, NOW()),

-- 9. Occupation
('oc-1', 'cat-9', 'Salaried', true, NOW()),
('oc-2', 'cat-9', 'Business', true, NOW()),
('oc-3', 'cat-9', 'Self-Employed Professional', true, NOW()),
('oc-4', 'cat-9', 'Government', true, NOW()),
('oc-5', 'cat-9', 'NRI', true, NOW()),
('oc-6', 'cat-9', 'Retired', true, NOW()),

-- 10. Organization
('or-1', 'cat-10', 'Tata Consultancy Services (TCS)', true, NOW()),
('or-2', 'cat-10', 'Infosys Technologies', true, NOW()),
('or-3', 'cat-10', 'Reliance Industries', true, NOW()),
('or-4', 'cat-10', 'Wipro Limited', true, NOW()),
('or-5', 'cat-10', 'ICICI Bank', true, NOW()),
('or-6', 'cat-10', 'HDFC Bank', true, NOW()),

-- 11. Designation
('de-1', 'cat-11', 'Manager', true, NOW()),
('de-2', 'cat-11', 'Director', true, NOW()),
('de-3', 'cat-11', 'Owner', true, NOW()),
('de-4', 'cat-11', 'Vice President (VP)', true, NOW()),
('de-5', 'cat-11', 'Senior Consultant', true, NOW()),
('de-6', 'cat-11', 'Associate Partner', true, NOW()),

-- 12. Education
('ed-1', 'cat-12', 'Graduate', true, NOW()),
('ed-2', 'cat-12', 'Post-Graduate', true, NOW()),
('ed-3', 'cat-12', 'Doctorate', true, NOW()),
('ed-4', 'cat-12', 'Other', true, NOW()),

-- 13. Nationality
('na-1', 'cat-13', 'Indian', true, NOW()),
('na-2', 'cat-13', 'NRI', true, NOW()),
('na-3', 'cat-13', 'Foreign National', true, NOW()),

-- 14. Funding Source
('fs-1', 'cat-14', 'Self-Funded', true, NOW()),
('fs-2', 'cat-14', 'Home Loan', true, NOW()),
('fs-3', 'cat-14', 'Loan + Self', true, NOW()),
('fs-4', 'cat-14', 'Company Funding', true, NOW()),

-- 15. Bank
('ba-1', 'cat-15', 'SBI', true, NOW()),
('ba-2', 'cat-15', 'HDFC', true, NOW()),
('ba-3', 'cat-15', 'ICICI', true, NOW()),
('ba-4', 'cat-15', 'Axis', true, NOW()),
('ba-5', 'cat-15', 'LIC HFL', true, NOW()),

-- 16. Location
('lo-1', 'cat-16', 'Whitefield', true, NOW()),
('lo-2', 'cat-16', 'Indiranagar', true, NOW()),
('lo-3', 'cat-16', 'DLF Phase 5', true, NOW()),
('lo-4', 'cat-16', 'Thane', true, NOW()),
('lo-5', 'cat-16', 'Gachibowli', true, NOW()),
('lo-6', 'cat-16', 'Hinjewadi', true, NOW()),
('lo-7', 'cat-16', 'Sector 62', true, NOW()),

-- 17. Prospect Location
('pl-1', 'cat-17', 'Whitefield', true, NOW()),
('pl-2', 'cat-17', 'Indiranagar', true, NOW()),
('pl-3', 'cat-17', 'DLF Phase 5', true, NOW()),
('pl-4', 'cat-17', 'Thane', true, NOW()),
('pl-5', 'cat-17', 'Gachibowli', true, NOW()),
('pl-6', 'cat-17', 'Hinjewadi', true, NOW()),
('pl-7', 'cat-17', 'Sector 62', true, NOW()),
('pl-8', 'cat-17', 'Baner', true, NOW()),

-- 18. Budget Range
('br-1', 'cat-18', '25–50L', true, NOW()),
('br-2', 'cat-18', '50–75L', true, NOW()),
('br-3', 'cat-18', '75L–1Cr', true, NOW()),
('br-4', 'cat-18', '1–1.5Cr', true, NOW()),
('br-5', 'cat-18', '1.5Cr+', true, NOW()),

-- 19. Unit Type
('ut-1', 'cat-19', '1BHK', true, NOW()),
('ut-2', 'cat-19', '2BHK', true, NOW()),
('ut-3', 'cat-19', '2.5BHK', true, NOW()),
('ut-4', 'cat-19', '3BHK', true, NOW()),
('ut-5', 'cat-19', '4BHK', true, NOW()),
('ut-6', 'cat-19', 'Villa', true, NOW()),
('ut-7', 'cat-19', 'Plot', true, NOW()),
('ut-8', 'cat-19', 'Shop', true, NOW()),
('ut-9', 'cat-19', 'Office', true, NOW()),

-- 20. Possession Timeline
('pt-1', 'cat-20', 'Ready to Move', true, NOW()),
('pt-2', 'cat-20', 'Within 1 Year', true, NOW()),
('pt-3', 'cat-20', '1–2 Years', true, NOW()),
('pt-4', 'cat-20', 'Under Construction OK', true, NOW()),

-- 21. Purpose of Purchase
('pp-1', 'cat-21', 'End Use', true, NOW()),
('pp-2', 'cat-21', 'Investment', true, NOW()),
('pp-3', 'cat-21', 'Both', true, NOW()),

-- 22. Parking
('pa-1', 'cat-22', 'None', true, NOW()),
('pa-2', 'cat-22', '1 Covered', true, NOW()),
('pa-3', 'cat-22', '2 Covered', true, NOW()),
('pa-4', 'cat-22', 'Open', true, NOW()),

-- 23. Sales Point
('sp-1', 'cat-23', 'Corporate HQ', true, NOW()),
('sp-2', 'cat-23', 'Whitefield Site Office', true, NOW()),
('sp-3', 'cat-23', 'Gurgaon Experience Center', true, NOW()),
('sp-4', 'cat-23', 'Thane Site Lounge', true, NOW()),

-- 24. Media
('me-1', 'cat-24', 'Times of India', true, NOW()),
('me-2', 'cat-24', 'Facebook Ads', true, NOW()),
('me-3', 'cat-24', 'Google Search Ads', true, NOW()),
('me-4', 'cat-24', 'Local Hoarding Co.', true, NOW()),
('me-5', 'cat-24', 'Radio Mirchi', true, NOW()),
('me-6', 'cat-24', 'National TV Ads', true, NOW()),

-- 25. Agency
('ag-1', 'cat-25', 'Highrise Marketing', true, NOW()),
('ag-2', 'cat-25', 'Alpha Digitizing', true, NOW()),
('ag-3', 'cat-25', 'Outdoors India Ltd', true, NOW()),
('ag-4', 'cat-25', 'LINTAS Ads', true, NOW()),

-- 26. Amenities
('am-1', 'cat-26', 'Swimming Pool', true, NOW()),
('am-2', 'cat-26', 'Gym', true, NOW()),
('am-3', 'cat-26', 'Clubhouse', true, NOW()),
('am-4', 'cat-26', 'Kids Play Area', true, NOW()),
('am-5', 'cat-26', 'Jogging Track', true, NOW()),
('am-6', 'cat-26', 'Tennis Court', true, NOW()),
('am-7', 'cat-26', '24x7 Security', true, NOW()),

-- 27. Document Type
('dt-1', 'cat-27', 'Aadhaar Card', true, NOW()),
('dt-2', 'cat-27', 'PAN Card', true, NOW()),
('dt-3', 'cat-27', 'Passport', true, NOW()),
('dt-4', 'cat-27', 'Cheque Leaf', true, NOW()),
('dt-5', 'cat-27', 'Photo Graph', true, NOW()),
('dt-6', 'cat-27', 'Bank Statement', true, NOW()),

-- 28. Payment Plan
('ppl-1', 'cat-28', 'CLP (Construction Linked)', true, NOW()),
('ppl-2', 'cat-28', 'Down Payment Plan', true, NOW()),
('ppl-3', 'cat-28', 'Flexi Payment Plan', true, NOW()),
('ppl-4', 'cat-28', 'Subvention Plan', true, NOW())
ON CONFLICT (id) DO NOTHING;


-- ==========================================
-- 3. PROJECTS, TOWERS, UNITS
-- ==========================================
INSERT INTO public.projects (id, name, location, status, type, total_towers, total_units, min_price, created_at) VALUES
('proj-1', 'Royal Orchids Garden', 'Whitefield, Bangalore', 'Under Construction', 'Residential', 4, 320, 7500000, NOW()),
('proj-2', 'Giga Heights', 'DLF Phase 5, Gurgaon', 'Pre-Launch', 'Commercial', 2, 150, 12000000, NOW()),
('proj-3', 'Regency Woods', 'Thane, Mumbai', 'Ready to Move', 'Residential', 6, 480, 15000000, NOW()),
('proj-4', 'Sylvan Meadows', 'Gachibowli, Hyderabad', 'Under Construction', 'Residential', 3, 240, 9000000, NOW()),
('proj-5', 'Marina Breeze', 'Hinjewadi, Pune', 'Ready to Move', 'Residential', 5, 400, 6500000, NOW()),
('proj-6', 'Elite Terraces', 'Sector 62, Noida', 'Pre-Launch', 'Mixed', 3, 180, 8500000, NOW())
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.towers (id, project_id, name, total_floors, total_units, status, created_at) VALUES
('tow-1', 'proj-1', 'Tower A', 20, 80, 'Slab Completed', NOW()),
('tow-2', 'proj-1', 'Tower B', 20, 80, 'Finishing', NOW()),
('tow-3', 'proj-3', 'Wing Alpha', 15, 60, 'Ready', NOW()),
('tow-4', 'proj-3', 'Wing Beta', 15, 60, 'Ready', NOW()),
('tow-5', 'proj-4', 'Block 1', 25, 100, 'Construction Started', NOW())
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.units (id, project_id, tower_id, unit_number, floor_number, unit_type, carpet_area, base_rate, status, created_at) VALUES
('uni-1', 'proj-1', 'tow-1', '101', 1, '2 BHK', 1200, 6500, 'Available', NOW()),
('uni-2', 'proj-1', 'tow-1', '502', 5, '3 BHK', 1650, 6363, 'Booked', NOW()),
('uni-3', 'proj-1', 'tow-2', '1203', 12, '3 BHK', 1650, 6666, 'Available', NOW()),
('uni-4', 'proj-3', 'tow-3', '204', 2, '4 BHK', 2400, 7500, 'Available', NOW()),
('uni-5', 'proj-3', 'tow-3', '1101', 11, '2 BHK', 1350, 11481, 'Hold', NOW()),
('uni-6', 'proj-4', 'tow-5', '1405', 14, '2 BHK', 1180, 7796, 'Available', NOW()),
('uni-7', 'proj-3', 'tow-4', '702', 7, '3 BHK', 1850, 9081, 'Booked', NOW())
ON CONFLICT (id) DO NOTHING;


-- ==========================================
-- 4. CAMPAIGNS, CHANNEL PARTNERS, MEDIA BILLS
-- ==========================================
INSERT INTO public.campaigns (id, name, code, project_id, channel, agency, source, budget, target_leads, leads_generated, cost_per_lead, start_date, end_date, status, description, created_at) VALUES
('cam-1', 'Monsoon Mega Discount Offer', 'CMP-001', 'proj-1', 'Facebook Ads', 'Highrise Marketing', 'Facebook', 350000, 150, 124, 282, '2026-06-01', '2026-07-15', 'Completed', 'Monsoon campaign targeting home buyers with cash discounts.', NOW()),
('cam-2', 'Premium Ready-Move Banner Campaign', 'CMP-002', 'proj-2', 'Google Search', 'Alpha Digitizing', 'Google', 500000, 200, 186, 268, '2026-07-01', '2026-07-31', 'Running', 'Search ad campaign focusing on ready-to-move-in inventory.', NOW()),
('cam-3', 'Metro Station Signboard Branding', 'CMP-003', 'proj-3', 'Outdoor Signage', 'Outdoors India Ltd', 'Hoarding', 800000, 50, 42, 1904, '2026-05-15', '2026-08-15', 'Running', 'Physical outdoor boards on high traffic metro line.', NOW()),
('cam-4', 'Premium Segment Targeting (HT Estates)', 'CMP-004', 'proj-4', 'Newspaper Print', 'LINTAS Ads', 'HT Estates', 1200000, 100, 68, 1764, '2026-07-10', '2026-07-17', 'Completed', 'Print media insertion in leading saturday real estate supplement.', NOW())
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.channel_partners (id, name, company_name, rera_id, phone, email, status, brokerage_percent, pan, address, created_at) VALUES
('cp-1', 'Sanjay Aggarwal', 'Aggarwal Realty Associates', 'PRM/KA/RERA/1251/002', '+91 99123 99123', 'sanjay@aggarwalrealty.com', 'Active', 2.0, 'ABCDE1234F', 'Suite 401, Central Plaza, Bangalore', NOW()),
('cp-2', 'Rohan Saluja', 'Saluja Housing Consultants', 'PRM/HR/RERA/489/101', '+91 98222 11222', 'rohan@salujahousing.com', 'Active', 2.5, 'FGHIJ5678K', 'Shop 12, Galleria Market, Gurgaon', NOW()),
('cp-3', 'Kavita Iyer', 'Iyer Prime Properties', 'PRM/MH/RERA/876/010', '+91 97666 44555', 'contact@iyerprime.in', 'Pending Verification', 2.0, 'LMNOP9012Q', 'Bandra West, Mumbai', NOW())
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.media_bills (id, campaign_id, bill_no, bill_date, agency, amount, gst_percent, total, payment_status, paid_date, created_at) VALUES
('bill-1', 'cam-1', 'INV/2026/101', '2026-06-15', 'Highrise Marketing', 250000, 18, 295000, 'Paid', '2026-06-20', NOW()),
('bill-2', 'cam-1', 'INV/2026/152', '2026-07-01', 'Highrise Marketing', 80000, 18, 94400, 'Paid', '2026-07-05', NOW()),
('bill-3', 'cam-2', 'AD/2026/902', '2026-07-10', 'Alpha Digitizing', 300000, 18, 354000, 'Paid', '2026-07-15', NOW()),
('bill-4', 'cam-2', 'AD/2026/1042', '2026-07-20', 'Alpha Digitizing', 150000, 18, 177000, 'Pending', NULL, NOW()),
('bill-5', 'cam-3', 'OOD/OUT/551', '2026-06-01', 'Outdoors India Ltd', 600000, 18, 708000, 'Paid', '2026-06-10', NOW())
ON CONFLICT (id) DO NOTHING;


-- ==========================================
-- 5. ENQUIRIES, FOLLOWUPS, SITE VISITS, BOOKINGS
-- ==========================================
INSERT INTO public.enquiries (id, lead_id_display, customer_name, email, phone, source, status, project_interested_id, budget, enquiry_date, assigned_to, notes, campaign_id, created_at) VALUES
('enq-1', 'LEAD-10001', 'Rajesh Malhotra', 'rajesh.m@gmail.com', '+91 98765 43210', 'MagicBricks', 'New', 'proj-1', 9000000, '2026-07-18', 'usr-1', 'Interested in 2 BHK in Tower A. Budget matches perfectly.', 'cam-1', NOW()),
('enq-2', 'LEAD-10002', 'Sunita Deshmukh', 'sunita.d@yahoo.com', '+91 98123 45678', 'Facebook Ads', 'Contacted', 'proj-3', 18000000, '2026-07-19', 'usr-2', 'Wants ready to move 3 or 4 BHK flat. Arranging callback tomorrow.', 'cam-1', NOW()),
('enq-3', 'LEAD-10003', 'Arjun Reddy', 'arjun.reddy@outlook.com', '+91 88888 77777', 'Google Search', 'Site Visit', 'proj-4', 10000000, '2026-07-15', 'usr-3', 'Site visit scheduled for upcoming Sunday. Highly interested.', 'cam-2', NOW()),
('enq-4', 'LEAD-10004', 'Meera Nair', 'meera.nair@gmail.com', '+91 94444 33333', '99acres', 'Pending Followup', 'proj-5', 7000000, '2026-07-17', 'usr-3', 'Discussed base price list. Requested floor plan layout options.', NULL, NOW()),
('enq-5', 'LEAD-10005', 'Amit Shah', 'amit.shah@corporatemail.com', '+91 99999 11111', 'Referral', 'Booked', 'proj-3', 20000000, '2026-07-10', 'usr-1', 'Booked Unit 702 in Wing Beta. Documentation under process.', NULL, NOW()),
('enq-6', 'LEAD-10006', 'Vijay Mallya', 'v.mallya@highfly.com', '+91 91111 22222', 'Walk-in', 'Lost', 'proj-2', 25000000, '2026-07-05', 'usr-2', 'Budget issues. Looking for commercial units in other suburbs.', NULL, NOW()),
('enq-7', 'LEAD-10007', 'Karan Johar', 'karan@dharma.com', '+91 93333 55555', 'Housing.com', 'New', 'proj-6', 10000000, '2026-07-20', 'usr-1', 'Inquired through web API integration. Prefers higher floor premium views.', NULL, NOW())
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.followups (id, enquiry_id, owner_id, date, time, mode, notes, outcome, next_followup_date, status, created_at) VALUES
('fol-1', 'enq-2', 'usr-2', '2026-07-20', '11:00:00', 'Call', 'Discussed project features. Client requested email with pricing brochure.', 'Emailed brochure. Callback on 22nd July.', '2026-07-22', 'Completed', NOW()),
('fol-2', 'enq-4', 'usr-3', '2026-07-21', '14:30:00', 'WhatsApp', 'Send floor plans of 2 BHK configurations in Marina Breeze.', 'Pending feedback from client.', '2026-07-23', 'Pending', NOW()),
('fol-3', 'enq-1', 'usr-1', '2026-07-20', '16:00:00', 'Call', 'Introduced Royal Orchids project details and payment plans.', 'Agreed for virtual call session with spouse.', '2026-07-22', 'Pending', NOW()),
('fol-4', 'enq-7', 'usr-1', '2026-07-21', '10:15:00', 'Email', 'Awaiting acknowledgment of the welcome call.', 'Sent standard introductory deck.', '2026-07-22', 'Pending', NOW())
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.site_visits (id, enquiry_id, project_id, accompanied_by, visit_date, visit_time, feedback, rating, status, created_at) VALUES
('sv-1', 'enq-3', 'proj-4', 'usr-3', '2026-07-26', '11:00:00', 'To show Sample flat and Clubhouse amenities', 0, 'Scheduled', NOW()),
('sv-2', 'enq-5', 'proj-3', 'usr-1', '2026-07-14', '15:00:00', 'Extremely happy with carpet area and modern amenities. Proceeded for booking.', 5, 'Completed', NOW()),
('sv-3', 'enq-1', 'proj-1', 'usr-1', '2026-07-20', '12:30:00', 'Loved the green spaces. Asked for loan approval partner details.', 4, 'Completed', NOW())
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.bookings (id, reference_no, enquiry_id, project_id, tower_id, unit_id, customer_name, booking_date, booking_amount, total_value, payment_status, status, created_by, created_at) VALUES
('bk-1', 'BK-2026-001', 'enq-5', 'proj-3', 'tow-4', 'uni-7', 'Amit Shah', '2026-07-15', 1500000, 16800000, 'Paid', 'Approved', 'usr-1', NOW()),
('bk-2', 'BK-2026-002', NULL, 'proj-1', 'tow-1', 'uni-2', 'Vikram Seth', '2026-07-12', 1000000, 10500000, 'Partial', 'Approved', 'usr-1', NOW())
ON CONFLICT (id) DO NOTHING;


-- ==========================================
-- 6. LEAD SOURCE CONFIGS & UNPROCESSED LEADS
-- ==========================================
INSERT INTO public.lead_source_configs (id, name, enabled, api_key, webhook_url, field_mapping, default_assignment_type, default_assignment_user, created_at) VALUES
('facebook', 'Facebook Lead Ads', true, 'fb_live_token_71fa990b', 'https://estatepro.in/api/webhooks/facebook', '{"full_name": "customerName", "email_address": "email", "phone_number": "phone", "ad_name": "notes"}', 'round-robin', NULL, NOW()),
('google', 'Google Ads', true, 'gads_secret_key_881caef9', 'https://estatepro.in/api/webhooks/google', '{"name": "customerName", "email": "email", "phone": "phone", "gclid": "notes"}', 'user', 'usr-1', NOW()),
('magicbricks', 'MagicBricks', false, '', 'https://estatepro.in/api/webhooks/magicbricks', '{"LeadName": "customerName", "LeadEmail": "email", "LeadMobile": "phone", "QueryText": "notes"}', 'round-robin', NULL, NOW()),
('99acres', '99acres', false, '', 'https://estatepro.in/api/webhooks/99acres', '{"name": "customerName", "email": "email", "mobile": "phone", "requirement": "notes"}', 'round-robin', NULL, NOW()),
('housing', 'Housing.com', false, '', 'https://estatepro.in/api/webhooks/housing', '{"customer_name": "customerName", "email": "email", "phone": "phone", "message": "notes"}', 'round-robin', NULL, NOW()),
('website', 'Website Form', true, 'webform_public_token_224b1a', 'https://estatepro.in/api/webhooks/website', '{"contact_name": "customerName", "contact_email": "email", "contact_phone": "phone", "user_message": "notes"}', 'round-robin', NULL, NOW())
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.unprocessed_leads (id, source, payload, status, created_at) VALUES
('upl-1', 'facebook', '{"full_name": "Rajesh Sharma", "email_address": "rajesh.sharma99@gmail.com", "phone_number": "+91 98765 43210", "ad_name": "Premium 3BHK Monsoon Offer - Ad Variant B"}', 'Unprocessed', NOW()),
('upl-2', 'google', '{"name": "Kiran Desai", "email": "kiran.desai@outlook.com", "phone": "+91 91234 56789", "gclid": "gclid_88231fa_ready_to_move_2bhk"}', 'Unprocessed', NOW())
ON CONFLICT (id) DO NOTHING;


-- ==========================================
-- 7. TARGETS
-- ==========================================
INSERT INTO public.targets (id, user_id, month, target_amount, target_leads, created_at) VALUES
('tar-1', 'usr-1', 'July 2026', 20000000, 40, NOW()),
('tar-2', 'usr-2', 'July 2026', 20000000, 40, NOW()),
('tar-3', 'usr-3', 'July 2026', 15000000, 30, NOW())
ON CONFLICT (id) DO NOTHING;
