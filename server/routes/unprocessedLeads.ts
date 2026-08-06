import { Router, Request, Response } from 'express';
import { getSupabaseAdmin } from '../supabase';
import { processUnprocessedLead } from '../services/leadSourceService';

const router = Router();

// GET /api/unprocessed-leads - List unprocessed/alert queue leads
router.get('/', async (req: Request, res: Response): Promise<void> => {
  try {
    const { status = 'Unprocessed' } = req.query;
    const supabase = getSupabaseAdmin();

    let query = supabase.from('unprocessed_leads').select('*');
    if (status && status !== 'all') {
      query = query.eq('status', String(status));
    }

    const { data, error } = await query.order('created_at', { ascending: false });

    if (error) {
      res.status(500).json({ error: 'Database error', message: error.message });
      return;
    }

    res.json({ unprocessedLeads: data || [] });
  } catch (error: any) {
    res.status(500).json({ error: 'Internal server error', message: error.message });
  }
});

// POST /api/unprocessed-leads/:id/process - Map payload, apply round-robin/fixed assignment, create enquiry
router.post('/:id/process', async (req: Request, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    const currentUser = req.user!;

    const result = await processUnprocessedLead(id, currentUser.id);

    res.status(200).json({
      message: 'Unprocessed lead successfully converted to Enquiry.',
      ...result,
    });
  } catch (error: any) {
    res.status(400).json({ error: 'Processing Error', message: error.message });
  }
});

export default router;
