import { Router, Request, Response } from 'express';
import { getSupabaseAdmin } from '../supabase';

const router = Router();

// GET /api/users - List users with role permissions
router.get('/', async (req: Request, res: Response): Promise<void> => {
  try {
    const user = req.user!;
    const supabase = getSupabaseAdmin();

    let query = supabase.from('users').select('id, name, email, mobile, role, team, status, reporting_manager_id');

    if (user.role === 'Sales Manager') {
      query = query.or(`team.eq.${user.team || 'Sales'},reporting_manager_id.eq.${user.id},id.eq.${user.id}`);
    } else if (user.role === 'Sales Executive' || user.role === 'Telecaller') {
      query = query.eq('id', user.id);
    }

    const { data, error } = await query.order('name', { ascending: true });

    if (error) {
      res.status(500).json({ error: 'Database error', message: error.message });
      return;
    }

    res.json({ users: data || [] });
  } catch (error: any) {
    res.status(500).json({ error: 'Internal server error', message: error.message });
  }
});

// GET /api/users/me - Current user profile
router.get('/me', async (req: Request, res: Response): Promise<void> => {
  res.json({ user: req.user });
});

export default router;
