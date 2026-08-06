import { Router, Request, Response } from 'express';
import { getSupabaseAdmin } from '../supabase';

const router = Router();

/**
 * Utility function to send CSV response if ?format=csv
 */
function sendCsvResponse(res: Response, filename: string, rows: Record<string, any>[]) {
  if (!rows || rows.length === 0) {
    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
    res.send('No data available');
    return;
  }

  const keys = Object.keys(rows[0]);
  const header = keys.join(',');

  const lines = rows.map((row) =>
    keys
      .map((k) => {
        let val = row[k];
        if (val === null || val === undefined) val = '';
        if (typeof val === 'object') val = JSON.stringify(val);
        val = String(val).replace(/"/g, '""');
        if (val.includes(',') || val.includes('\n') || val.includes('"')) {
          val = `"${val}"`;
        }
        return val;
      })
      .join(',')
  );

  const csvContent = [header, ...lines].join('\n');

  res.setHeader('Content-Type', 'text/csv');
  res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
  res.status(200).send(csvContent);
}

/**
 * Helper to paginate query results
 */
function paginateArray<T>(items: T[], pageStr?: any, limitStr?: any) {
  const page = Math.max(1, parseInt(pageStr || '1', 10));
  const limit = Math.max(1, parseInt(limitStr || '50', 10));
  const startIndex = (page - 1) * limit;
  const endIndex = startIndex + limit;

  return {
    page,
    limit,
    totalRecords: items.length,
    totalPages: Math.ceil(items.length / limit),
    data: items.slice(startIndex, endIndex),
  };
}

// 1. GET /api/reports/enquiry-register
router.get('/enquiry-register', async (req: Request, res: Response): Promise<void> => {
  try {
    const supabase = getSupabaseAdmin();
    const { startDate, endDate, status, source, projectId, assignedTo, page, limit, format } = req.query;

    let query = supabase
      .from('enquiries')
      .select('*, project:projects!project_interested_id(id, name), assigned_user:users!assigned_to(id, name)');

    if (startDate) query = query.gte('enquiry_date', String(startDate));
    if (endDate) query = query.lte('enquiry_date', String(endDate));
    if (status) query = query.eq('status', String(status));
    if (source) query = query.eq('source', String(source));
    if (projectId) query = query.eq('project_interested_id', String(projectId));
    if (assignedTo) query = query.eq('assigned_to', String(assignedTo));

    const { data: raw, error } = await query.order('created_at', { ascending: false });

    if (error) {
      res.status(500).json({ error: 'Database error', message: error.message });
      return;
    }

    const rows = (raw || []).map((item) => ({
      lead_id_display: item.lead_id_display || item.id,
      customer_name: item.customer_name,
      phone: item.phone,
      email: item.email || '',
      source: item.source,
      status: item.status,
      project_name: item.project?.name || '',
      assigned_to: item.assigned_user?.name || '',
      budget: item.budget || 0,
      enquiry_date: item.enquiry_date,
      created_at: item.created_at,
    }));

    if (format === 'csv') {
      sendCsvResponse(res, 'enquiry_register.csv', rows);
      return;
    }

    const paginated = paginateArray(rows, page, limit);
    res.json(paginated);
  } catch (error: any) {
    res.status(500).json({ error: 'Internal server error', message: error.message });
  }
});

// 2. GET /api/reports/lead-aging
router.get('/lead-aging', async (req: Request, res: Response): Promise<void> => {
  try {
    const supabase = getSupabaseAdmin();
    const { status, assignedTo, page, limit, format } = req.query;

    let query = supabase
      .from('enquiries')
      .select('*, assigned_user:users!assigned_to(id, name)')
      .not('status', 'in', '("Lost","Booked")');

    if (status) query = query.eq('status', String(status));
    if (assignedTo) query = query.eq('assigned_to', String(assignedTo));

    const { data: enquiries, error } = await query;

    if (error) {
      res.status(500).json({ error: 'Database error', message: error.message });
      return;
    }

    const now = new Date().getTime();

    // Fetch timeline events for stage changes
    const rows = await Promise.all(
      (enquiries || []).map(async (e) => {
        const { data: events } = await supabase
          .from('timeline_events')
          .select('created_at')
          .eq('enquiry_id', e.id)
          .eq('type', 'stage_change')
          .order('created_at', { ascending: false })
          .limit(1);

        const lastStageChange = events && events.length > 0 ? events[0].created_at : e.updated_at || e.created_at;
        const lastChangeTime = new Date(lastStageChange).getTime();
        const daysInStage = Math.max(0, Math.floor((now - lastChangeTime) / (1000 * 60 * 60 * 24)));

        return {
          lead_id_display: e.lead_id_display || e.id,
          customer_name: e.customer_name,
          phone: e.phone,
          status: e.status,
          assigned_to: e.assigned_user?.name || 'Unassigned',
          last_stage_change_date: lastStageChange ? lastStageChange.split('T')[0] : '',
          days_in_current_stage: daysInStage,
          aging_category: daysInStage > 30 ? '30+ Days (Stale)' : daysInStage > 15 ? '15-30 Days' : '0-14 Days (Active)',
        };
      })
    );

    rows.sort((a, b) => b.days_in_current_stage - a.days_in_current_stage);

    if (format === 'csv') {
      sendCsvResponse(res, 'lead_aging_report.csv', rows);
      return;
    }

    res.json(paginateArray(rows, page, limit));
  } catch (error: any) {
    res.status(500).json({ error: 'Internal server error', message: error.message });
  }
});

// 3. GET /api/reports/lost-analysis
router.get('/lost-analysis', async (req: Request, res: Response): Promise<void> => {
  try {
    const supabase = getSupabaseAdmin();
    const { startDate, endDate, projectId, format } = req.query;

    let query = supabase.from('enquiries').select('id, lost_reason, project_interested_id').eq('status', 'Lost');

    if (startDate) query = query.gte('enquiry_date', String(startDate));
    if (endDate) query = query.lte('enquiry_date', String(endDate));
    if (projectId) query = query.eq('project_interested_id', String(projectId));

    const { data: lostEnquiries, error } = await query;

    if (error) {
      res.status(500).json({ error: 'Database error', message: error.message });
      return;
    }

    const totalLost = lostEnquiries?.length || 0;
    const reasonMap: Record<string, number> = {};

    (lostEnquiries || []).forEach((e) => {
      const reason = e.lost_reason || 'Unspecified Reason';
      reasonMap[reason] = (reasonMap[reason] || 0) + 1;
    });

    const rows = Object.entries(reasonMap).map(([lost_reason, count]) => ({
      lost_reason,
      lost_count: count,
      percentage: totalLost > 0 ? Number(((count / totalLost) * 100).toFixed(2)) : 0,
    }));

    rows.sort((a, b) => b.lost_count - a.lost_count);

    if (format === 'csv') {
      sendCsvResponse(res, 'lost_analysis_report.csv', rows);
      return;
    }

    res.json({ totalLost, reasons: rows });
  } catch (error: any) {
    res.status(500).json({ error: 'Internal server error', message: error.message });
  }
});

// 4. GET /api/reports/source-performance
router.get('/source-performance', async (req: Request, res: Response): Promise<void> => {
  try {
    const supabase = getSupabaseAdmin();
    const { startDate, endDate, format } = req.query;

    let query = supabase.from('enquiries').select('id, source, enquiry_date');
    if (startDate) query = query.gte('enquiry_date', String(startDate));
    if (endDate) query = query.lte('enquiry_date', String(endDate));

    const { data: enquiries, error } = await query;

    if (error) {
      res.status(500).json({ error: 'Database error', message: error.message });
      return;
    }

    // Group enquiries by source
    const sourceDataMap: Record<string, string[]> = {};
    (enquiries || []).forEach((e) => {
      const src = e.source || 'Direct / Walk-in';
      if (!sourceDataMap[src]) sourceDataMap[src] = [];
      sourceDataMap[src].push(e.id);
    });

    const rows = await Promise.all(
      Object.entries(sourceDataMap).map(async ([source, ids]) => {
        const totalLeads = ids.length;

        const { count: siteVisits } = await supabase
          .from('site_visits')
          .select('id', { count: 'exact', head: true })
          .in('enquiry_id', ids);

        const { data: bookings } = await supabase
          .from('bookings')
          .select('total_value')
          .in('enquiry_id', ids)
          .neq('status', 'Cancelled');

        const totalBookings = bookings?.length || 0;
        const totalBookingValue = (bookings || []).reduce((acc, b) => acc + (Number(b.total_value) || 0), 0);
        const conversionPercent = totalLeads > 0 ? Number(((totalBookings / totalLeads) * 100).toFixed(2)) : 0;

        return {
          source,
          totalLeads,
          siteVisits: siteVisits || 0,
          totalBookings,
          totalBookingValue,
          conversionPercent,
        };
      })
    );

    rows.sort((a, b) => b.totalBookingValue - a.totalBookingValue);

    if (format === 'csv') {
      sendCsvResponse(res, 'source_performance_report.csv', rows);
      return;
    }

    res.json({ sources: rows });
  } catch (error: any) {
    res.status(500).json({ error: 'Internal server error', message: error.message });
  }
});

// 5. GET /api/reports/campaign-roi
router.get('/campaign-roi', async (req: Request, res: Response): Promise<void> => {
  try {
    const supabase = getSupabaseAdmin();
    const { projectId, format } = req.query;

    let query = supabase.from('campaigns').select('*, project:projects!project_id(id, name)');
    if (projectId) query = query.eq('project_id', String(projectId));

    const { data: campaigns, error } = await query;

    if (error) {
      res.status(500).json({ error: 'Database error', message: error.message });
      return;
    }

    const rows = await Promise.all(
      (campaigns || []).map(async (camp) => {
        const { data: enqs } = await supabase.from('enquiries').select('id').eq('campaign_id', camp.id);
        const enqIds = (enqs || []).map((e) => e.id);

        const { data: mediaBills } = await supabase.from('media_bills').select('total').eq('campaign_id', camp.id);
        const totalSpend = (mediaBills || []).reduce((acc, b) => acc + (Number(b.total) || 0), 0);

        let bookingsCount = 0;
        let bookingValue = 0;

        if (enqIds.length > 0) {
          const { data: bookings } = await supabase
            .from('bookings')
            .select('total_value')
            .in('enquiry_id', enqIds)
            .neq('status', 'Cancelled');

          bookingsCount = bookings?.length || 0;
          bookingValue = (bookings || []).reduce((acc, b) => acc + (Number(b.total_value) || 0), 0);
        }

        const leadsGenerated = enqIds.length;
        const costPerLead = leadsGenerated > 0 ? Math.round(totalSpend / leadsGenerated) : 0;
        const costPerBooking = bookingsCount > 0 ? Math.round(totalSpend / bookingsCount) : 0;
        const roiPercent = totalSpend > 0 ? Number((((bookingValue - totalSpend) / totalSpend) * 100).toFixed(2)) : 0;

        return {
          campaign_name: camp.name,
          project_name: camp.project?.name || '',
          channel: camp.channel || 'Digital',
          budget: camp.budget || 0,
          total_spend: totalSpend,
          leads_generated: leadsGenerated,
          bookings_count: bookingsCount,
          total_booking_value: bookingValue,
          cost_per_lead: costPerLead,
          cost_per_booking: costPerBooking,
          roi_percent: roiPercent,
        };
      })
    );

    if (format === 'csv') {
      sendCsvResponse(res, 'campaign_roi_report.csv', rows);
      return;
    }

    res.json({ campaigns: rows });
  } catch (error: any) {
    res.status(500).json({ error: 'Internal server error', message: error.message });
  }
});

// 6. GET /api/reports/sales-performance
router.get('/sales-performance', async (req: Request, res: Response): Promise<void> => {
  try {
    const supabase = getSupabaseAdmin();
    const { month, year = new Date().getFullYear().toString(), format } = req.query;

    const { data: users, error } = await supabase.from('users').select('id, name, email, role, team').in('role', ['Sales Executive', 'Telecaller', 'Sales Manager']);

    if (error) {
      res.status(500).json({ error: 'Database error', message: error.message });
      return;
    }

    const rows = await Promise.all(
      (users || []).map(async (u) => {
        let tQuery = supabase.from('targets').select('target_amount, target_leads').eq('user_id', u.id);
        if (month) tQuery = tQuery.eq('month', String(month));
        const { data: targetData } = await tQuery.limit(1);

        const targetAmount = targetData && targetData.length > 0 ? Number(targetData[0].target_amount) : 0;
        const targetLeads = targetData && targetData.length > 0 ? Number(targetData[0].target_leads) : 0;

        // Achieved leads
        const { count: achievedLeads } = await supabase.from('enquiries').select('id', { count: 'exact', head: true }).eq('assigned_to', u.id);

        // Achieved bookings
        const { data: userEnquiries } = await supabase.from('enquiries').select('id').eq('assigned_to', u.id);
        const enqIds = (userEnquiries || []).map((e) => e.id);

        let achievedBookings = 0;
        let achievedAmount = 0;

        if (enqIds.length > 0) {
          const { data: bookings } = await supabase.from('bookings').select('total_value').in('enquiry_id', enqIds).neq('status', 'Cancelled');
          if (bookings) {
            achievedBookings = bookings.length;
            achievedAmount = bookings.reduce((acc, b) => acc + (Number(b.total_value) || 0), 0);
          }
        }

        const targetAchievementPercent = targetAmount > 0 ? Number(((achievedAmount / targetAmount) * 100).toFixed(2)) : 0;

        return {
          user_name: u.name,
          role: u.role,
          team: u.team || 'Sales',
          target_amount: targetAmount,
          target_leads: targetLeads,
          achieved_leads: achievedLeads || 0,
          achieved_bookings: achievedBookings,
          achieved_amount: achievedAmount,
          target_achievement_percent: targetAchievementPercent,
        };
      })
    );

    rows.sort((a, b) => b.achieved_amount - a.achieved_amount);

    if (format === 'csv') {
      sendCsvResponse(res, 'sales_performance_report.csv', rows);
      return;
    }

    res.json({ salesPerformance: rows });
  } catch (error: any) {
    res.status(500).json({ error: 'Internal server error', message: error.message });
  }
});

// 7. GET /api/reports/inventory-status
router.get('/inventory-status', async (req: Request, res: Response): Promise<void> => {
  try {
    const supabase = getSupabaseAdmin();
    const { projectId, towerId, status, format, page, limit } = req.query;

    let query = supabase.from('units').select('*, project:projects!project_id(id, name), tower:towers!tower_id(id, name)');

    if (projectId) query = query.eq('project_id', String(projectId));
    if (towerId && towerId !== 'all') query = query.eq('tower_id', String(towerId));
    if (status) query = query.eq('status', String(status));

    const { data: units, error } = await query.order('unit_number', { ascending: true });

    if (error) {
      res.status(500).json({ error: 'Database error', message: error.message });
      return;
    }

    const rows = (units || []).map((u) => {
      const totalPrice = (u.base_rate || 0) * (u.carpet_area || 0) + (u.floor_rise_charge || 0) + (u.plc_charge || 0) + (u.parking_charge || 0);
      return {
        unit_number: u.unit_number,
        project_name: u.project?.name || '',
        tower_name: u.tower?.name || '',
        floor_number: u.floor_number,
        unit_type: u.unit_type,
        facing: u.facing || '',
        carpet_area: u.carpet_area,
        base_rate: u.base_rate,
        computed_total_price: totalPrice,
        status: u.status,
        hold_expiry: u.hold_expiry || '',
      };
    });

    if (format === 'csv') {
      sendCsvResponse(res, 'inventory_status_report.csv', rows);
      return;
    }

    res.json(paginateArray(rows, page, limit));
  } catch (error: any) {
    res.status(500).json({ error: 'Internal server error', message: error.message });
  }
});

// 8. GET /api/reports/collections
router.get('/collections', async (req: Request, res: Response): Promise<void> => {
  try {
    const supabase = getSupabaseAdmin();
    const { startDate, endDate, status, format, page, limit } = req.query;

    let query = supabase.from('payment_milestones').select('*, booking:bookings!booking_id(reference_no, customer_name, unit:units!unit_id(unit_number))');

    if (status) query = query.eq('status', String(status));

    const { data: milestones, error } = await query.order('created_at', { ascending: false });

    if (error) {
      res.status(500).json({ error: 'Database error', message: error.message });
      return;
    }

    const rows = (milestones || []).map((m) => ({
      booking_ref: m.booking?.reference_no || '',
      customer_name: m.booking?.customer_name || '',
      unit_number: m.booking?.unit?.unit_number || '',
      milestone_name: m.name,
      percent: m.percent,
      amount: m.amount,
      received: m.received || 0,
      balance: m.balance || 0,
      status: m.status,
      due_date: m.due_date || '',
    }));

    if (format === 'csv') {
      sendCsvResponse(res, 'collections_report.csv', rows);
      return;
    }

    res.json(paginateArray(rows, page, limit));
  } catch (error: any) {
    res.status(500).json({ error: 'Internal server error', message: error.message });
  }
});

// 9. GET /api/reports/channel-partner-performance
router.get('/channel-partner-performance', async (req: Request, res: Response): Promise<void> => {
  try {
    const supabase = getSupabaseAdmin();
    const { status, format } = req.query;

    let query = supabase.from('channel_partners').select('*');
    if (status) query = query.eq('status', String(status));

    const { data: partners, error } = await query;

    if (error) {
      res.status(500).json({ error: 'Database error', message: error.message });
      return;
    }

    const rows = await Promise.all(
      (partners || []).map(async (p) => {
        const { data: partnerEnquiries } = await supabase.from('enquiries').select('id, status').eq('channel_partner_id', p.id);
        const enqIds = (partnerEnquiries || []).map((e) => e.id);

        const activeLeads = (partnerEnquiries || []).filter((e) => e.status !== 'Lost').length;

        let totalBookings = 0;
        let totalBookingValue = 0;

        if (enqIds.length > 0) {
          const { data: bookings } = await supabase.from('bookings').select('total_value').in('enquiry_id', enqIds).neq('status', 'Cancelled');
          totalBookings = bookings?.length || 0;
          totalBookingValue = (bookings || []).reduce((acc, b) => acc + (Number(b.total_value) || 0), 0);
        }

        const brokeragePercent = Number(p.brokerage_percent || 2);
        const brokerageEarned = Math.round((totalBookingValue * brokeragePercent) / 100);

        return {
          company_name: p.company_name,
          contact_person: p.contact_person,
          phone: p.phone,
          status: p.status,
          active_leads: activeLeads,
          total_bookings: totalBookings,
          total_booking_value: totalBookingValue,
          brokerage_percent: brokeragePercent,
          brokerage_earned: brokerageEarned,
        };
      })
    );

    rows.sort((a, b) => b.total_booking_value - a.total_booking_value);

    if (format === 'csv') {
      sendCsvResponse(res, 'channel_partner_performance_report.csv', rows);
      return;
    }

    res.json({ channelPartnerPerformance: rows });
  } catch (error: any) {
    res.status(500).json({ error: 'Internal server error', message: error.message });
  }
});

// 10. GET /api/reports/daily-activity
router.get('/daily-activity', async (req: Request, res: Response): Promise<void> => {
  try {
    const supabase = getSupabaseAdmin();
    const { date = new Date().toISOString().split('T')[0], userId, format } = req.query;

    const targetDate = String(date);

    let userQuery = supabase.from('users').select('id, name, role');
    if (userId) userQuery = userQuery.eq('id', String(userId));

    const { data: users, error } = await userQuery;

    if (error) {
      res.status(500).json({ error: 'Database error', message: error.message });
      return;
    }

    const rows = await Promise.all(
      (users || []).map(async (u) => {
        // Enquiries added
        const { count: enquiriesAdded } = await supabase
          .from('enquiries')
          .select('id', { count: 'exact', head: true })
          .eq('assigned_to', u.id)
          .eq('enquiry_date', targetDate);

        // Followups completed
        const { count: followupsCompleted } = await supabase
          .from('followups')
          .select('id', { count: 'exact', head: true })
          .eq('owner_id', u.id)
          .eq('status', 'Completed')
          .gte('completed_at', `${targetDate}T00:00:00`)
          .lte('completed_at', `${targetDate}T23:59:59`);

        // Site visits conducted
        const { count: siteVisitsConducted } = await supabase
          .from('site_visits')
          .select('id', { count: 'exact', head: true })
          .eq('accompanied_by', u.id)
          .eq('visit_date', targetDate);

        // Bookings made
        const { count: bookingsMade } = await supabase
          .from('bookings')
          .select('id', { count: 'exact', head: true })
          .eq('created_by', u.id)
          .eq('booking_date', targetDate);

        return {
          date: targetDate,
          user_name: u.name,
          role: u.role,
          enquiries_added: enquiriesAdded || 0,
          followups_completed: followupsCompleted || 0,
          site_visits_conducted: siteVisitsConducted || 0,
          bookings_made: bookingsMade || 0,
        };
      })
    );

    if (format === 'csv') {
      sendCsvResponse(res, 'daily_activity_report.csv', rows);
      return;
    }

    res.json({ date: targetDate, dailyActivities: rows });
  } catch (error: any) {
    res.status(500).json({ error: 'Internal server error', message: error.message });
  }
});

// 11. GET /api/reports/followup-history
router.get('/followup-history', async (req: Request, res: Response): Promise<void> => {
  try {
    const supabase = getSupabaseAdmin();
    const { startDate, endDate, ownerId, status, format, page, limit } = req.query;

    let query = supabase
      .from('followups')
      .select('*, enquiry:enquiries!enquiry_id(id, customer_name, lead_id_display, phone), owner:users!owner_id(id, name)');

    if (startDate) query = query.gte('date', String(startDate));
    if (endDate) query = query.lte('date', String(endDate));
    if (ownerId) query = query.eq('owner_id', String(ownerId));
    if (status) query = query.eq('status', String(status));

    const { data: followups, error } = await query.order('date', { ascending: false });

    if (error) {
      res.status(500).json({ error: 'Database error', message: error.message });
      return;
    }

    const rows = (followups || []).map((f) => ({
      date: f.date,
      time: f.time || '',
      customer_name: f.enquiry?.customer_name || '',
      phone: f.enquiry?.phone || '',
      mode: f.mode || 'Call',
      status: f.status,
      outcome: f.outcome || '',
      notes: f.notes || '',
      owner_name: f.owner?.name || '',
      completed_at: f.completed_at || '',
    }));

    if (format === 'csv') {
      sendCsvResponse(res, 'followup_history_report.csv', rows);
      return;
    }

    res.json(paginateArray(rows, page, limit));
  } catch (error: any) {
    res.status(500).json({ error: 'Internal server error', message: error.message });
  }
});

// 12. GET /api/reports/site-visit-report
router.get('/site-visit-report', async (req: Request, res: Response): Promise<void> => {
  try {
    const supabase = getSupabaseAdmin();
    const { startDate, endDate, projectId, accompaniedBy, status, format, page, limit } = req.query;

    let query = supabase
      .from('site_visits')
      .select('*, enquiry:enquiries!enquiry_id(id, customer_name, lead_id_display, phone), project:projects!project_id(id, name), executive:users!accompanied_by(id, name)');

    if (startDate) query = query.gte('visit_date', String(startDate));
    if (endDate) query = query.lte('visit_date', String(endDate));
    if (projectId) query = query.eq('project_id', String(projectId));
    if (accompaniedBy) query = query.eq('accompanied_by', String(accompaniedBy));
    if (status) query = query.eq('status', String(status));

    const { data: visits, error } = await query.order('visit_date', { ascending: false });

    if (error) {
      res.status(500).json({ error: 'Database error', message: error.message });
      return;
    }

    const rows = (visits || []).map((v) => ({
      visit_date: v.visit_date,
      visit_time: v.visit_time || '',
      customer_name: v.enquiry?.customer_name || '',
      project_name: v.project?.name || '',
      status: v.status,
      rating: v.rating !== undefined ? v.rating : '',
      interest_level: v.interest_level || '',
      feedback: v.feedback || '',
      accompanied_by: v.executive?.name || '',
    }));

    if (format === 'csv') {
      sendCsvResponse(res, 'site_visit_report.csv', rows);
      return;
    }

    res.json(paginateArray(rows, page, limit));
  } catch (error: any) {
    res.status(500).json({ error: 'Internal server error', message: error.message });
  }
});

export default router;
