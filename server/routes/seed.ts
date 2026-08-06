import { Router, Request, Response } from 'express';
import { getSupabaseAdmin } from '../supabase';

const router = Router();

router.post('/seed', async (req: Request, res: Response): Promise<void> => {
  try {
    const supabase = getSupabaseAdmin();

    // 1. Users
    const users = [
      { id: 'usr-1', name: 'Priya Sharma', email: 'priya.sharma@estatepro.in', role: 'Sales Executive', team: 'Team Alpha', status: 'Active' },
      { id: 'usr-2', name: 'Vikram Singh', email: 'vikram.singh@estatepro.in', role: 'Sales Executive', team: 'Team Beta', status: 'Active' },
      { id: 'usr-3', name: 'Anjali Patel', email: 'anjali.patel@estatepro.in', role: 'Sales Executive', team: 'Team Alpha', status: 'Active' },
      { id: 'usr-4', name: 'Rahul Deshmukh', email: 'rahul.d@estatepro.in', role: 'Sales Manager', team: 'Global Sales', status: 'Active' },
      { id: 'usr-5', name: 'Demo Admin', email: 'admin@estatepro.com', role: 'Admin', team: 'Management', status: 'Active' },
    ];
    await supabase.from('users').upsert(users, { onConflict: 'id' });

    // 2. Master categories & items
    const categories = [
      { id: 'cat-1', code: 'enquiry_type', name: 'Enquiry Type', is_active: true },
      { id: 'cat-2', code: 'source_of_info', name: 'Source of Information', is_active: true },
      { id: 'cat-3', code: 'contact_type', name: 'Contact Type', is_active: true },
      { id: 'cat-4', code: 'prospect_grade', name: 'Prospect Grade', is_active: true },
      { id: 'cat-5', code: 'lead_stage', name: 'Lead Stage', is_active: true },
      { id: 'cat-6', code: 'lost_reason', name: 'Lost Reason', is_active: true },
      { id: 'cat-7', code: 'first_question', name: 'First Question', is_active: true },
      { id: 'cat-8', code: 'followup_mode', name: 'Followup Mode', is_active: true },
      { id: 'cat-9', code: 'occupation', name: 'Occupation', is_active: true },
      { id: 'cat-10', code: 'organization', name: 'Organization', is_active: true },
      { id: 'cat-11', code: 'designation', name: 'Designation', is_active: true },
      { id: 'cat-12', code: 'education', name: 'Education', is_active: true },
      { id: 'cat-13', code: 'nationality', name: 'Nationality', is_active: true },
      { id: 'cat-14', code: 'funding_source', name: 'Funding Source', is_active: true },
      { id: 'cat-15', code: 'bank', name: 'Bank', is_active: true },
      { id: 'cat-16', code: 'location', name: 'Location', is_active: true },
      { id: 'cat-17', code: 'prospect_location', name: 'Prospect Location', is_active: true },
      { id: 'cat-18', code: 'budget_range', name: 'Budget Range', is_active: true },
      { id: 'cat-19', code: 'unit_type', name: 'Unit Type', is_active: true },
      { id: 'cat-20', code: 'possession_timeline', name: 'Possession Timeline', is_active: true },
      { id: 'cat-21', code: 'purpose_of_purchase', name: 'Purpose of Purchase', is_active: true },
      { id: 'cat-22', code: 'parking', name: 'Parking', is_active: true },
      { id: 'cat-23', code: 'sales_point', name: 'Sales Point', is_active: true },
      { id: 'cat-24', code: 'media', name: 'Media', is_active: true },
      { id: 'cat-25', code: 'agency', name: 'Agency', is_active: true },
      { id: 'cat-26', code: 'amenities', name: 'Amenities', is_active: true },
      { id: 'cat-27', code: 'document_type', name: 'Document Type', is_active: true },
      { id: 'cat-28', code: 'payment_plan', name: 'Payment Plan', is_active: true },
    ];
    await supabase.from('master_categories').upsert(categories, { onConflict: 'id' });

    // 3. Projects
    const projects = [
      { id: 'proj-1', name: 'Royal Orchids Garden', location: 'Whitefield, Bangalore', status: 'Under Construction', type: 'Residential', total_towers: 4, total_units: 320, min_price: 7500000 },
      { id: 'proj-2', name: 'Giga Heights', location: 'DLF Phase 5, Gurgaon', status: 'Pre-Launch', type: 'Commercial', total_towers: 2, total_units: 150, min_price: 12000000 },
      { id: 'proj-3', name: 'Regency Woods', location: 'Thane, Mumbai', status: 'Ready to Move', type: 'Residential', total_towers: 6, total_units: 480, min_price: 15000000 },
      { id: 'proj-4', name: 'Sylvan Meadows', location: 'Gachibowli, Hyderabad', status: 'Under Construction', type: 'Residential', total_towers: 3, total_units: 240, min_price: 9000000 },
      { id: 'proj-5', name: 'Marina Breeze', location: 'Hinjewadi, Pune', status: 'Ready to Move', type: 'Residential', total_towers: 5, total_units: 400, min_price: 6500000 },
      { id: 'proj-6', name: 'Elite Terraces', location: 'Sector 62, Noida', status: 'Pre-Launch', type: 'Mixed', total_towers: 3, total_units: 180, min_price: 8500000 },
    ];
    await supabase.from('projects').upsert(projects, { onConflict: 'id' });

    // 4. Towers
    const towers = [
      { id: 'tow-1', project_id: 'proj-1', name: 'Tower A', total_floors: 20, total_units: 80, status: 'Slab Completed' },
      { id: 'tow-2', project_id: 'proj-1', name: 'Tower B', total_floors: 20, total_units: 80, status: 'Finishing' },
      { id: 'tow-3', project_id: 'proj-3', name: 'Wing Alpha', total_floors: 15, total_units: 60, status: 'Ready' },
      { id: 'tow-4', project_id: 'proj-3', name: 'Wing Beta', total_floors: 15, total_units: 60, status: 'Ready' },
      { id: 'tow-5', project_id: 'proj-4', name: 'Block 1', total_floors: 25, total_units: 100, status: 'Construction Started' },
    ];
    await supabase.from('towers').upsert(towers, { onConflict: 'id' });

    // 5. Units
    const units = [
      { id: 'uni-1', project_id: 'proj-1', tower_id: 'tow-1', unit_number: '101', floor_number: 1, unit_type: '2 BHK', carpet_area: 1200, base_rate: 6500, status: 'Available' },
      { id: 'uni-2', project_id: 'proj-1', tower_id: 'tow-1', unit_number: '502', floor_number: 5, unit_type: '3 BHK', carpet_area: 1650, base_rate: 6363, status: 'Booked' },
      { id: 'uni-3', project_id: 'proj-1', tower_id: 'tow-2', unit_number: '1203', floor_number: 12, unit_type: '3 BHK', carpet_area: 1650, base_rate: 6666, status: 'Available' },
      { id: 'uni-4', project_id: 'proj-3', tower_id: 'tow-3', unit_number: '204', floor_number: 2, unit_type: '4 BHK', carpet_area: 2400, base_rate: 7500, status: 'Available' },
      { id: 'uni-5', project_id: 'proj-3', tower_id: 'tow-3', unit_number: '1101', floor_number: 11, unit_type: '2 BHK', carpet_area: 1350, base_rate: 11481, status: 'Hold' },
      { id: 'uni-6', project_id: 'proj-4', tower_id: 'tow-5', unit_number: '1405', floor_number: 14, unit_type: '2 BHK', carpet_area: 1180, base_rate: 7796, status: 'Available' },
      { id: 'uni-7', project_id: 'proj-3', tower_id: 'tow-4', unit_number: '702', floor_number: 7, unit_type: '3 BHK', carpet_area: 1850, base_rate: 9081, status: 'Booked' },
    ];
    await supabase.from('units').upsert(units, { onConflict: 'id' });

    // 6. Enquiries
    const enquiries = [
      { id: 'enq-1', lead_id_display: 'LEAD-10001', customer_name: 'Rajesh Malhotra', email: 'rajesh.m@gmail.com', phone: '+91 98765 43210', source: 'MagicBricks', status: 'New', project_interested_id: 'proj-1', budget: 9000000, enquiry_date: '2026-07-18', assigned_to: 'usr-1', notes: 'Interested in 2 BHK in Tower A.' },
      { id: 'enq-2', lead_id_display: 'LEAD-10002', customer_name: 'Sunita Deshmukh', email: 'sunita.d@yahoo.com', phone: '+91 98123 45678', source: 'Facebook Ads', status: 'Contacted', project_interested_id: 'proj-3', budget: 18000000, enquiry_date: '2026-07-19', assigned_to: 'usr-2', notes: 'Wants ready to move 3 or 4 BHK flat.' },
      { id: 'enq-3', lead_id_display: 'LEAD-10003', customer_name: 'Arjun Reddy', email: 'arjun.reddy@outlook.com', phone: '+91 88888 77777', source: 'Google Search', status: 'Site Visit', project_interested_id: 'proj-4', budget: 10000000, enquiry_date: '2026-07-15', assigned_to: 'usr-3', notes: 'Site visit scheduled for upcoming Sunday.' },
      { id: 'enq-4', lead_id_display: 'LEAD-10004', customer_name: 'Meera Nair', email: 'meera.nair@gmail.com', phone: '+91 94444 33333', source: '99acres', status: 'Pending Followup', project_interested_id: 'proj-5', budget: 7000000, enquiry_date: '2026-07-17', assigned_to: 'usr-3', notes: 'Discussed base price list.' },
      { id: 'enq-5', lead_id_display: 'LEAD-10005', customer_name: 'Amit Shah', email: 'amit.shah@corporatemail.com', phone: '+91 99999 11111', source: 'Referral', status: 'Booked', project_interested_id: 'proj-3', budget: 20000000, enquiry_date: '2026-07-10', assigned_to: 'usr-1', notes: 'Booked Unit 702 in Wing Beta.' },
      { id: 'enq-6', lead_id_display: 'LEAD-10006', customer_name: 'Vijay Mallya', email: 'v.mallya@highfly.com', phone: '+91 91111 22222', source: 'Walk-in', status: 'Lost', project_interested_id: 'proj-2', budget: 25000000, enquiry_date: '2026-07-05', assigned_to: 'usr-2', notes: 'Budget issues.' },
      { id: 'enq-7', lead_id_display: 'LEAD-10007', customer_name: 'Karan Johar', email: 'karan@dharma.com', phone: '+91 93333 55555', source: 'Housing.com', status: 'New', project_interested_id: 'proj-6', budget: 10000000, enquiry_date: '2026-07-20', assigned_to: 'usr-1', notes: 'Inquired through web API integration.' },
    ];
    await supabase.from('enquiries').upsert(enquiries, { onConflict: 'id' });

    // 7. Followups
    const followups = [
      { id: 'fol-1', enquiry_id: 'enq-2', owner_id: 'usr-2', date: '2026-07-20', time: '11:00:00', mode: 'Call', notes: 'Discussed project features.', outcome: 'Emailed brochure.', next_followup_date: '2026-07-22', status: 'Completed' },
      { id: 'fol-2', enquiry_id: 'enq-4', owner_id: 'usr-3', date: '2026-07-21', time: '14:30:00', mode: 'WhatsApp', notes: 'Send floor plans of 2 BHK configurations.', outcome: 'Pending feedback.', next_followup_date: '2026-07-23', status: 'Pending' },
      { id: 'fol-3', enquiry_id: 'enq-1', owner_id: 'usr-1', date: '2026-07-20', time: '16:00:00', mode: 'Call', notes: 'Introduced Royal Orchids project details.', outcome: 'Agreed for virtual call.', next_followup_date: '2026-07-22', status: 'Pending' },
      { id: 'fol-4', enquiry_id: 'enq-7', owner_id: 'usr-1', date: '2026-07-21', time: '10:15:00', mode: 'Email', notes: 'Awaiting acknowledgment.', outcome: 'Sent standard deck.', next_followup_date: '2026-07-22', status: 'Pending' },
    ];
    await supabase.from('followups').upsert(followups, { onConflict: 'id' });

    // 8. Site visits
    const siteVisits = [
      { id: 'sv-1', enquiry_id: 'enq-3', project_id: 'proj-4', accompanied_by: 'usr-3', visit_date: '2026-07-26', visit_time: '11:00:00', feedback: 'To show Sample flat', rating: 0, status: 'Scheduled' },
      { id: 'sv-2', enquiry_id: 'enq-5', project_id: 'proj-3', accompanied_by: 'usr-1', visit_date: '2026-07-14', visit_time: '15:00:00', feedback: 'Extremely happy with carpet area', rating: 5, status: 'Completed' },
      { id: 'sv-3', enquiry_id: 'enq-1', project_id: 'proj-1', accompanied_by: 'usr-1', visit_date: '2026-07-20', visit_time: '12:30:00', feedback: 'Loved the green spaces', rating: 4, status: 'Completed' },
    ];
    await supabase.from('site_visits').upsert(siteVisits, { onConflict: 'id' });

    // 9. Bookings
    const bookings = [
      { id: 'bk-1', reference_no: 'BK-2026-001', enquiry_id: 'enq-5', project_id: 'proj-3', tower_id: 'tow-4', unit_id: 'uni-7', customer_name: 'Amit Shah', booking_date: '2026-07-15', booking_amount: 1500000, total_value: 16800000, payment_status: 'Paid', status: 'Approved', created_by: 'usr-1' },
      { id: 'bk-2', reference_no: 'BK-2026-002', enquiry_id: null, project_id: 'proj-1', tower_id: 'tow-1', unit_id: 'uni-2', customer_name: 'Vikram Seth', booking_date: '2026-07-12', booking_amount: 1000000, total_value: 10500000, payment_status: 'Partial', status: 'Approved', created_by: 'usr-1' },
    ];
    await supabase.from('bookings').upsert(bookings, { onConflict: 'id' });

    res.json({
      success: true,
      message: 'Seed data successfully loaded into Supabase database.',
      seededCounts: {
        users: users.length,
        projects: projects.length,
        towers: towers.length,
        units: units.length,
        enquiries: enquiries.length,
        followups: followups.length,
        siteVisits: siteVisits.length,
        bookings: bookings.length,
      },
    });
  } catch (error: any) {
    res.status(500).json({ error: 'Seed failed', message: error.message });
  }
});

export default router;
