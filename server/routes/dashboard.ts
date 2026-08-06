import { Router, Request, Response } from 'express';
import { getSupabaseAdmin } from '../supabase';

const router = Router();

/**
 * Get date range bounds based on query param
 */
function getDateRange(range?: string, fromStr?: string, toStr?: string): { startDate: string; endDate: string } {
  const now = new Date();
  const todayStr = now.toISOString().split('T')[0];

  if (range === 'today') {
    return { startDate: todayStr, endDate: todayStr };
  } else if (range === 'week') {
    const d = new Date(now);
    d.setDate(d.getDate() - 7);
    return { startDate: d.toISOString().split('T')[0], endDate: todayStr };
  } else if (range === 'quarter') {
    const d = new Date(now);
    d.setDate(d.getDate() - 90);
    return { startDate: d.toISOString().split('T')[0], endDate: todayStr };
  } else if (range === 'custom' && fromStr && toStr) {
    return { startDate: fromStr, endDate: toStr };
  } else {
    // Default 'month'
    const d = new Date(now);
    d.setDate(d.getDate() - 30);
    return { startDate: d.toISOString().split('T')[0], endDate: todayStr };
  }
}

// GET /api/dashboard - Aggregated dashboard metrics
router.get('/', async (req: Request, res: Response): Promise<void> => {
  try {
    const user = req.user!;
    const supabase = getSupabaseAdmin();
    const { range, from, to } = req.query;

    const { startDate, endDate } = getDateRange(
      range ? String(range) : undefined,
      from ? String(from) : undefined,
      to ? String(to) : undefined
    );

    const todayStr = new Date().toISOString().split('T')[0];

    // Determine scoped user IDs
    let userFilterIds: string[] | null = null;

    if (user.role === 'Sales Executive' || user.role === 'Telecaller') {
      userFilterIds = [user.id];
    } else if (user.role === 'Sales Manager') {
      const { data: teamUsers } = await supabase
        .from('users')
        .select('id')
        .or(`team.eq.${user.team || 'Sales'},reporting_manager_id.eq.${user.id},id.eq.${user.id}`);
      userFilterIds = (teamUsers || []).map((u) => u.id);
    }

    // 1. Enquiries query
    let enqQuery = supabase.from('enquiries').select('id, status, source, created_at, enquiry_date, assigned_to');
    if (userFilterIds) enqQuery = enqQuery.in('assigned_to', userFilterIds);
    if (startDate) enqQuery = enqQuery.gte('enquiry_date', startDate);
    if (endDate) enqQuery = enqQuery.lte('enquiry_date', endDate);

    const { data: enquiries, error: enqErr } = await enqQuery;

    if (enqErr) {
      res.status(500).json({ error: 'Database error', message: enqErr.message });
      return;
    }

    const totalLeads = enquiries?.length || 0;

    // Funnel per stage & Source breakdown
    const stageMap: Record<string, number> = {
      New: 0,
      Contacted: 0,
      'Pending Followup': 0,
      'Site Visit': 0,
      'Booking Pending': 0,
      Booked: 0,
      Lost: 0,
    };
    const sourceMap: Record<string, number> = {};

    (enquiries || []).forEach((e) => {
      const st = e.status || 'New';
      stageMap[st] = (stageMap[st] || 0) + 1;

      const src = e.source || 'Direct / Walk-in';
      sourceMap[src] = (sourceMap[src] || 0) + 1;
    });

    const funnel = Object.entries(stageMap).map(([stage, count]) => ({ stage, count }));
    const leadsBySource = Object.entries(sourceMap).map(([source, count]) => ({ source, count }));

    // 2. Bookings query
    let bookQuery = supabase
      .from('bookings')
      .select('id, total_value, created_at, booking_date, enquiry_id, created_by, enquiry:enquiries!enquiry_id(assigned_to)')
      .neq('status', 'Cancelled');

    if (startDate) bookQuery = bookQuery.gte('booking_date', startDate);
    if (endDate) bookQuery = bookQuery.lte('booking_date', endDate);

    const { data: rawBookings } = await bookQuery;

    // Filter bookings by scoped users if needed
    const bookings = (rawBookings || []).filter((b: any) => {
      if (!userFilterIds) return true;
      const enquiryObj = Array.isArray(b.enquiry) ? b.enquiry[0] : b.enquiry;
      const assigned = enquiryObj?.assigned_to || b.created_by;
      return userFilterIds.includes(assigned);
    });

    const totalBookings = bookings.length;
    const totalBookingValue = bookings.reduce((acc, b) => acc + (Number(b.total_value) || 0), 0);
    const conversionPercent = totalLeads > 0 ? Number(((totalBookings / totalLeads) * 100).toFixed(2)) : 0;

    // 3. Site visits query
    let visitQuery = supabase.from('site_visits').select('id, visit_date, status, accompanied_by');
    if (userFilterIds) visitQuery = visitQuery.in('accompanied_by', userFilterIds);
    if (startDate) visitQuery = visitQuery.gte('visit_date', startDate);
    if (endDate) visitQuery = visitQuery.lte('visit_date', endDate);

    const { data: siteVisitsData } = await visitQuery;
    const totalSiteVisits = siteVisitsData?.length || 0;

    // 4. Today's pending followups count & list
    let followupsQuery = supabase
      .from('followups')
      .select('*, enquiry:enquiries!enquiry_id(id, customer_name, lead_id_display, phone, status, assigned_to)')
      .eq('status', 'Pending')
      .lte('date', todayStr);

    if (userFilterIds) followupsQuery = followupsQuery.in('owner_id', userFilterIds);

    const { data: todayFollowupsRaw } = await followupsQuery.order('time', { ascending: true });
    const todayFollowups = todayFollowupsRaw || [];
    const pendingFollowupsToday = todayFollowups.length;

    // 5. Today's site visits list
    let todayVisitsQuery = supabase
      .from('site_visits')
      .select('*, enquiry:enquiries!enquiry_id(id, customer_name, lead_id_display, phone), project:projects!project_id(id, name)')
      .eq('visit_date', todayStr);

    if (userFilterIds) todayVisitsQuery = todayVisitsQuery.in('accompanied_by', userFilterIds);

    const { data: todayVisitsRaw } = await todayVisitsQuery.order('visit_time', { ascending: true });
    const todaySiteVisits = todayVisitsRaw || [];

    // 6. Last 6 Months Monthly Trend (Leads vs Bookings)
    const monthlyTrend: { month: string; leads: number; bookings: number }[] = [];
    const now = new Date();

    for (let i = 5; i >= 0; i--) {
      const mDate = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const mStart = `${mDate.getFullYear()}-${String(mDate.getMonth() + 1).padStart(2, '0')}-01`;
      const lastDay = new Date(mDate.getFullYear(), mDate.getMonth() + 1, 0).getDate();
      const mEnd = `${mDate.getFullYear()}-${String(mDate.getMonth() + 1).padStart(2, '0')}-${String(lastDay).padStart(2, '0')}`;
      const monthLabel = mDate.toLocaleString('en-US', { month: 'short', year: 'numeric' });

      let mEnqQuery = supabase.from('enquiries').select('id', { count: 'exact', head: true }).gte('enquiry_date', mStart).lte('enquiry_date', mEnd);
      if (userFilterIds) mEnqQuery = mEnqQuery.in('assigned_to', userFilterIds);
      const { count: mLeadsCount } = await mEnqQuery;

      let mBookQuery = supabase.from('bookings').select('id', { count: 'exact', head: true }).neq('status', 'Cancelled').gte('booking_date', mStart).lte('booking_date', mEnd);
      const { count: mBookingsCount } = await mBookQuery;

      monthlyTrend.push({
        month: monthLabel,
        leads: mLeadsCount || 0,
        bookings: mBookingsCount || 0,
      });
    }

    // 7. Leaderboard (Bookings by user)
    const { data: allUsers } = await supabase.from('users').select('id, name, role');
    const userMap = new Map((allUsers || []).map((u) => [u.id, u.name]));

    const userStatsMap: Record<string, { userId: string; userName: string; bookingsCount: number; totalValue: number }> = {};

    bookings.forEach((b: any) => {
      const enquiryObj = Array.isArray(b.enquiry) ? b.enquiry[0] : b.enquiry;
      const uId = enquiryObj?.assigned_to || b.created_by;
      if (!uId) return;

      if (!userStatsMap[uId]) {
        userStatsMap[uId] = {
          userId: uId,
          userName: userMap.get(uId) || 'Unknown User',
          bookingsCount: 0,
          totalValue: 0,
        };
      }

      userStatsMap[uId].bookingsCount += 1;
      userStatsMap[uId].totalValue += Number(b.total_value) || 0;
    });

    const leaderboard = Object.values(userStatsMap)
      .sort((a, b) => b.totalValue - a.totalValue)
      .slice(0, 5);

    // 8. Inventory status per project (Donut)
    const { data: projects } = await supabase.from('projects').select('id, name');
    const { data: units } = await supabase.from('units').select('project_id, status');

    const projectInventoryMap: Record<string, { projectId: string; projectName: string; available: number; hold: number; booked: number; blocked: number; total: number }> = {};

    (projects || []).forEach((p) => {
      projectInventoryMap[p.id] = {
        projectId: p.id,
        projectName: p.name,
        available: 0,
        hold: 0,
        booked: 0,
        blocked: 0,
        total: 0,
      };
    });

    (units || []).forEach((u) => {
      if (!u.project_id || !projectInventoryMap[u.project_id]) return;

      const pObj = projectInventoryMap[u.project_id];
      pObj.total += 1;

      if (u.status === 'Available') pObj.available += 1;
      else if (u.status === 'Hold') pObj.hold += 1;
      else if (u.status === 'Booked') pObj.booked += 1;
      else if (u.status === 'Blocked') pObj.blocked += 1;
    });

    const inventoryByProject = Object.values(projectInventoryMap);

    res.json({
      range: { startDate, endDate },
      kpis: {
        leads: totalLeads,
        siteVisits: totalSiteVisits,
        bookings: totalBookings,
        bookingValue: totalBookingValue,
        pendingFollowupsToday,
        conversionPercent,
      },
      funnel,
      leadsBySource,
      monthlyTrend,
      leaderboard,
      inventoryByProject,
      todayFollowups,
      todaySiteVisits,
    });
  } catch (error: any) {
    res.status(500).json({ error: 'Internal server error', message: error.message });
  }
});

export default router;
