import { Router, Request, Response } from 'express';
import { getSupabaseAdmin } from '../supabase';

const router = Router();

// POST /api/webhooks/lead/:sourceId - Public unauthenticated webhook receiver
router.post('/lead/:sourceId', async (req: Request, res: Response): Promise<void> => {
  try {
    const { sourceId } = req.params;
    const rawPayload = req.body;
    const supabase = getSupabaseAdmin();

    // 1. Fetch source config
    const { data: config, error: configErr } = await supabase
      .from('lead_source_configs')
      .select('*')
      .eq('id', sourceId)
      .single();

    if (configErr || !config) {
      res.status(404).json({ error: 'Not Found', message: `Lead source config for '${sourceId}' not found.` });
      return;
    }

    if (!config.enabled) {
      res.status(400).json({ error: 'Bad Request', message: `Lead source integration '${sourceId}' is disabled.` });
      return;
    }

    // 2. Secret / signature verification (if api_key configured)
    if (config.api_key) {
      const headerSecret = req.headers['x-webhook-secret'] || req.headers['x-api-key'] || req.headers['authorization'];
      if (!headerSecret || (headerSecret !== config.api_key && headerSecret !== `Bearer ${config.api_key}`)) {
        res.status(401).json({ error: 'Unauthorized', message: 'Invalid or missing webhook signature/secret header.' });
        return;
      }
    }

    // 3. Insert into unprocessed_leads table
    const { data: inserted, error: insertErr } = await supabase
      .from('unprocessed_leads')
      .insert({
        source: sourceId,
        payload: rawPayload || {},
        status: 'Unprocessed',
        created_at: new Date().toISOString(),
      })
      .select()
      .single();

    if (insertErr) {
      res.status(500).json({ error: 'Database error', message: insertErr.message });
      return;
    }

    res.status(201).json({
      message: `Lead payload successfully received from ${sourceId} and queued in Alert Queue.`,
      unprocessedLeadId: inserted.id,
      status: 'Unprocessed',
    });
  } catch (error: any) {
    res.status(500).json({ error: 'Internal server error', message: error.message });
  }
});

// POST /api/dev/simulate-lead - Dev endpoint to simulate incoming lead without real webhook sender
router.post('/simulate-lead', async (req: Request, res: Response): Promise<void> => {
  try {
    const supabase = getSupabaseAdmin();
    const {
      source = 'facebook',
      customer_name = 'Rajesh Sharma',
      phone = `+9198${Math.floor(10000000 + Math.random() * 90000000)}`,
      email = 'rajesh.sharma@example.com',
      budget = 12500000,
      notes = 'Interested in 3BHK high floor unit with balcony view.',
      project_id,
    } = req.body;

    // Format source-specific simulated payload
    let mockPayload: Record<string, any> = {};

    if (source === 'facebook') {
      mockPayload = {
        ad_id: 'fb_ad_992104812',
        ad_name: 'Luxury 3BHK Campaign - Meta Ads',
        full_name: customer_name,
        phone_number: phone,
        user_email: email,
        budget_range: budget,
        user_comments: notes,
        project_id: project_id || null,
        timestamp: new Date().toISOString(),
      };
    } else if (source === '99acres') {
      mockPayload = {
        lead_type: 'Portal Inquiry',
        property_portal: '99acres.com',
        customer_name,
        mobile: phone,
        email,
        expected_budget: budget,
        query_details: notes,
        project_id: project_id || null,
      };
    } else if (source === 'magicbricks') {
      mockPayload = {
        mb_lead_id: `MB-${Math.floor(100000 + Math.random() * 900000)}`,
        name: customer_name,
        phone,
        email,
        max_budget: budget,
        remarks: notes,
      };
    } else {
      mockPayload = {
        customer_name,
        phone,
        email,
        budget,
        notes,
        project_id: project_id || null,
      };
    }

    const { data: inserted, error } = await supabase
      .from('unprocessed_leads')
      .insert({
        source,
        payload: mockPayload,
        status: 'Unprocessed',
        created_at: new Date().toISOString(),
      })
      .select()
      .single();

    if (error) {
      res.status(500).json({ error: 'Database error', message: error.message });
      return;
    }

    res.status(201).json({
      message: `Simulated lead created for source '${source}'.`,
      unprocessedLead: inserted,
    });
  } catch (error: any) {
    res.status(500).json({ error: 'Internal server error', message: error.message });
  }
});

export default router;
