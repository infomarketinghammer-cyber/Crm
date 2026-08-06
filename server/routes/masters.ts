import { Router, Request, Response } from 'express';
import { getSupabaseAdmin } from '../supabase';

const router = Router();

// GET /api/masters - List masters (optionally filtered by category)
router.get('/', async (req: Request, res: Response): Promise<void> => {
  try {
    const { category } = req.query;
    const supabase = getSupabaseAdmin();

    let query = supabase.from('masters').select('*').eq('is_active', true);
    if (category) query = query.eq('category', String(category));

    const { data, error } = await query.order('sort_order', { ascending: true }).order('name', { ascending: true });

    if (error) {
      res.status(500).json({ error: 'Database error', message: error.message });
      return;
    }

    res.json({ masters: data || [] });
  } catch (error: any) {
    res.status(500).json({ error: 'Internal server error', message: error.message });
  }
});

// POST /api/masters - Create master item (Admin only)
router.post('/', async (req: Request, res: Response): Promise<void> => {
  try {
    const user = req.user!;
    if (user.role !== 'Admin') {
      res.status(403).json({ error: 'Forbidden', message: 'Only Admin can manage master configuration.' });
      return;
    }

    const supabase = getSupabaseAdmin();
    const { data, error } = await supabase.from('masters').insert(req.body).select().single();

    if (error) {
      res.status(500).json({ error: 'Database error', message: error.message });
      return;
    }

    res.status(201).json({ master: data });
  } catch (error: any) {
    res.status(500).json({ error: 'Internal server error', message: error.message });
  }
});

export default router;
