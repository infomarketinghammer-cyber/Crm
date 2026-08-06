import { Router, Request, Response } from 'express';
import { getSupabaseAdmin } from '../supabase';

const router = Router();

// GET /api/targets/achievement - Computed live target achievement per user/period
router.get('/achievement', async (req: Request, res: Response): Promise<void> => {
  try {
    const supabase = getSupabaseAdmin();
    const currentUser = req.user!;
    const { userId, month, year = new Date().getFullYear().toString() } = req.query;

    let targetQuery = supabase.from('targets').select('*, user:users!user_id(id, name, email, role, team)');

    // Role visibility filtering
    if (currentUser.role === 'Sales Executive' || currentUser.role === 'Telecaller') {
      targetQuery = targetQuery.eq('user_id', currentUser.id);
    } else if (userId) {
      targetQuery = targetQuery.eq('user_id', String(userId));
    }

    if (month) {
      targetQuery = targetQuery.eq('month', String(month));
    }

    const { data: targets, error: tErr } = await targetQuery;

    if (tErr) {
      res.status(500).json({ error: 'Database error', message: tErr.message });
      return;
    }

    // Compute live achievement for each target record
    const enrichedTargets = await Promise.all(
      (targets || []).map(async (target) => {
        const uId = target.user_id;
        const startDate = target.period_start || `${year}-01-01`;
        const endDate = target.period_end || `${year}-12-31`;

        // 1. Calculate achievedLeads = count(enquiries created in period assigned to user)
        const { count: achievedLeads } = await supabase
          .from('enquiries')
          .select('id', { count: 'exact', head: true })
          .eq('assigned_to', uId)
          .gte('enquiry_date', startDate)
          .lte('enquiry_date', endDate);

        // 2. Calculate achievedAmount = sum(bookings.total_value for enquiries assigned to user in period)
        // First find user's enquiries
        const { data: userEnquiries } = await supabase
          .from('enquiries')
          .select('id')
          .eq('assigned_to', uId);

        const enquiryIds = (userEnquiries || []).map((e) => e.id);

        let achievedAmount = 0;
        let bookingsCount = 0;

        if (enquiryIds.length > 0) {
          const { data: userBookings } = await supabase
            .from('bookings')
            .select('total_value')
            .in('enquiry_id', enquiryIds)
            .neq('status', 'Cancelled')
            .gte('booking_date', startDate)
            .lte('booking_date', endDate);

          if (userBookings) {
            bookingsCount = userBookings.length;
            achievedAmount = userBookings.reduce((acc, b) => acc + (Number(b.total_value) || 0), 0);
          }
        }

        const targetAmountNum = Number(target.target_amount || 0);
        const targetLeadsNum = Number(target.target_leads || 0);

        const amountAchievementPercent = targetAmountNum > 0 ? Number(((achievedAmount / targetAmountNum) * 100).toFixed(2)) : 0;

        const leadsAchievementPercent = targetLeadsNum > 0 ? Number((((achievedLeads || 0) / targetLeadsNum) * 100).toFixed(2)) : 0;

        return {
          ...target,
          liveMetrics: {
            achievedLeads: achievedLeads || 0,
            achievedAmount,
            bookingsCount,
            amountAchievementPercent,
            leadsAchievementPercent,
          },
        };
      })
    );

    res.json({ targets: enrichedTargets });
  } catch (error: any) {
    res.status(500).json({ error: 'Internal server error', message: error.message });
  }
});

// POST /api/targets - Set target for user (Manager/Admin)
router.post('/', async (req: Request, res: Response): Promise<void> => {
  try {
    const supabase = getSupabaseAdmin();
    const user = req.user!;
    const body = req.body;

    if (user.role !== 'Admin' && user.role !== 'Sales Manager') {
      res.status(403).json({ error: 'Forbidden', message: 'Only Admin or Sales Manager can set targets.' });
      return;
    }

    const { data: target, error } = await supabase
      .from('targets')
      .insert({
        ...body,
        created_by: user.id,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      })
      .select()
      .single();

    if (error) {
      res.status(500).json({ error: 'Database error', message: error.message });
      return;
    }

    res.status(201).json({ message: 'Target set successfully.', target });
  } catch (error: any) {
    res.status(500).json({ error: 'Internal server error', message: error.message });
  }
});

export default router;
