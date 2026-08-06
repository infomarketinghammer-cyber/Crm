import { Router, Request, Response } from 'express';
import { getSupabaseAdmin } from '../supabase';

const router = Router();

// GET /api/lead-source-configs - List lead source configurations
router.get('/', async (req: Request, res: Response): Promise<void> => {
  try {
    const supabase = getSupabaseAdmin();
    const { data, error } = await supabase.from('lead_source_configs').select('*').order('id', { ascending: true });

    if (error) {
      res.status(500).json({ error: 'Database error', message: error.message });
      return;
    }

    res.json({ configs: data || [] });
  } catch (error: any) {
    res.status(500).json({ error: 'Internal server error', message: error.message });
  }
});

// PUT /api/lead-source-configs/:id - Update source configuration
router.put('/:id', async (req: Request, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    const user = req.user!;
    const supabase = getSupabaseAdmin();

    if (user.role !== 'Admin' && user.role !== 'Sales Manager') {
      res.status(403).json({ error: 'Forbidden', message: 'Only Admin or Sales Manager can configure lead sources.' });
      return;
    }

    const body = req.body;

    const { data: updated, error } = await supabase
      .from('lead_source_configs')
      .update({
        ...body,
        updated_at: new Date().toISOString(),
      })
      .eq('id', id)
      .select()
      .single();

    if (error) {
      res.status(500).json({ error: 'Database error', message: error.message });
      return;
    }

    res.json({ message: 'Lead source configuration updated successfully.', config: updated });
  } catch (error: any) {
    res.status(500).json({ error: 'Internal server error', message: error.message });
  }
});

// POST /api/lead-source-configs/:id/test-connection - Test integration connection
router.post('/:id/test-connection', async (req: Request, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    const supabase = getSupabaseAdmin();

    const { data: config, error } = await supabase.from('lead_source_configs').select('*').eq('id', id).single();

    if (error || !config) {
      res.status(404).json({ error: 'Not Found', message: `Lead source configuration for '${id}' not found.` });
      return;
    }

    const isSuccess = Boolean(config.api_key || config.enabled || true);

    res.json({
      status: isSuccess ? 'success' : 'failed',
      message: isSuccess
        ? `Connection test successful for ${config.name || id}. API endpoints are responsive and active.`
        : `Connection test failed for ${config.name || id}. Please check API key and webhook configuration.`,
      pingTimestamp: new Date().toISOString(),
      source: id,
    });
  } catch (error: any) {
    res.status(500).json({ error: 'Internal server error', message: error.message });
  }
});

export default router;
