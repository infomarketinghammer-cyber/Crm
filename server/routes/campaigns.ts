import { Router, Request, Response } from 'express';
import { getSupabaseAdmin } from '../supabase';

const router = Router();

// GET /api/campaigns - List campaigns
router.get('/', async (req: Request, res: Response): Promise<void> => {
  try {
    const supabase = getSupabaseAdmin();
    const { status, projectId } = req.query;

    let query = supabase.from('campaigns').select('*, project:projects!project_id(id, name)');

    if (status) query = query.eq('status', String(status));
    if (projectId) query = query.eq('project_id', String(projectId));

    const { data, error } = await query.order('created_at', { ascending: false });

    if (error) {
      res.status(500).json({ error: 'Database error', message: error.message });
      return;
    }

    res.json({ campaigns: data || [] });
  } catch (error: any) {
    res.status(500).json({ error: 'Internal server error', message: error.message });
  }
});

// GET /api/campaigns/:id/analysis - Live computed campaign metrics
router.get('/:id/analysis', async (req: Request, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    const supabase = getSupabaseAdmin();

    // Fetch campaign
    const { data: campaign, error: cErr } = await supabase.from('campaigns').select('*, project:projects!project_id(id, name)').eq('id', id).single();

    if (cErr || !campaign) {
      res.status(404).json({ error: 'Not Found', message: 'Campaign not found.' });
      return;
    }

    // 1. Fetch enquiries linked to this campaign
    const { data: campaignEnquiries } = await supabase.from('enquiries').select('id').eq('campaign_id', id);
    const enquiryIds = (campaignEnquiries || []).map((e) => e.id);
    const leadsGenerated = enquiryIds.length;

    // 2. Count site visits for these enquiries
    let siteVisitsCount = 0;
    if (enquiryIds.length > 0) {
      const { count } = await supabase
        .from('site_visits')
        .select('id', { count: 'exact', head: true })
        .in('enquiry_id', enquiryIds);
      siteVisitsCount = count || 0;
    }

    // 3. Count bookings for these enquiries
    let bookingsCount = 0;
    if (enquiryIds.length > 0) {
      const { count } = await supabase
        .from('bookings')
        .select('id', { count: 'exact', head: true })
        .in('enquiry_id', enquiryIds)
        .neq('status', 'Cancelled');
      bookingsCount = count || 0;
    }

    // 4. Sum spend from media_bills for this campaign
    const { data: mediaBills } = await supabase.from('media_bills').select('total').eq('campaign_id', id);
    const spend = (mediaBills || []).reduce((acc, b) => acc + (Number(b.total) || 0), 0);

    // 5. Compute derived metrics
    const costPerLead = leadsGenerated > 0 ? Math.round(spend / leadsGenerated) : 0;
    const costPerBooking = bookingsCount > 0 ? Math.round(spend / bookingsCount) : 0;
    const conversionPercent = leadsGenerated > 0 ? Number(((bookingsCount / leadsGenerated) * 100).toFixed(2)) : 0;

    res.json({
      campaign,
      metrics: {
        leadsGenerated,
        siteVisits: siteVisitsCount,
        bookings: bookingsCount,
        spend,
        costPerLead,
        costPerBooking,
        conversionPercent,
        budget: campaign.budget || 0,
        budgetUtilizationPercent: campaign.budget > 0 ? Number(((spend / campaign.budget) * 100).toFixed(2)) : 0,
      },
    });
  } catch (error: any) {
    res.status(500).json({ error: 'Internal server error', message: error.message });
  }
});

// POST /api/campaigns - Create campaign
router.post('/', async (req: Request, res: Response): Promise<void> => {
  try {
    const supabase = getSupabaseAdmin();
    const user = req.user!;
    const body = req.body;

    if (!body.name) {
      res.status(400).json({ error: 'Bad Request', message: 'Campaign name is required.' });
      return;
    }

    const { data: campaign, error } = await supabase
      .from('campaigns')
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

    res.status(201).json({ message: 'Campaign created successfully.', campaign });
  } catch (error: any) {
    res.status(500).json({ error: 'Internal server error', message: error.message });
  }
});

export default router;
