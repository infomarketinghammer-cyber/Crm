import { Router, Request, Response } from 'express';
import { getSupabaseAdmin } from '../supabase';

const router = Router();

// GET /api/followups/pending - Grouped overdue, today, upcoming
router.get('/pending', async (req: Request, res: Response): Promise<void> => {
  try {
    const supabase = getSupabaseAdmin();
    const user = req.user!;
    const todayStr = new Date().toISOString().split('T')[0];

    let query = supabase
      .from('followups')
      .select('*, enquiry:enquiries!enquiry_id(id, customer_name, lead_id_display, phone, status, assigned_to)')
      .eq('status', 'Pending');

    if (user.role === 'Sales Executive' || user.role === 'Telecaller') {
      query = query.eq('owner_id', user.id);
    }

    const { data: followups, error } = await query.order('date', { ascending: true });

    if (error) {
      res.status(500).json({ error: 'Database error', message: error.message });
      return;
    }

    const overdue: any[] = [];
    const today: any[] = [];
    const upcoming: any[] = [];

    (followups || []).forEach((item) => {
      if (!item.date) {
        upcoming.push(item);
      } else if (item.date < todayStr) {
        overdue.push(item);
      } else if (item.date === todayStr) {
        today.push(item);
      } else {
        upcoming.push(item);
      }
    });

    res.json({
      summary: {
        overdueCount: overdue.length,
        todayCount: today.length,
        upcomingCount: upcoming.length,
      },
      overdue,
      today,
      upcoming,
    });
  } catch (error: any) {
    res.status(500).json({ error: 'Internal server error', message: error.message });
  }
});

// POST /api/followups - Create new followup
router.post('/', async (req: Request, res: Response): Promise<void> => {
  try {
    const supabase = getSupabaseAdmin();
    const user = req.user!;
    const body = req.body;

    if (!body.enquiry_id || !body.date) {
      res.status(400).json({ error: 'Bad Request', message: 'enquiry_id and date are required.' });
      return;
    }

    const payload = {
      ...body,
      status: body.status || 'Pending',
      owner_id: body.owner_id || user.id,
      created_by: user.id,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    };

    const { data: followup, error } = await supabase
      .from('followups')
      .insert(payload)
      .select()
      .single();

    if (error) {
      res.status(500).json({ error: 'Database error', message: error.message });
      return;
    }

    // Log timeline event
    await supabase.from('timeline_events').insert({
      enquiry_id: body.enquiry_id,
      type: 'followup',
      title: 'Followup Scheduled',
      description: `Followup scheduled for ${body.date} ${body.time || ''} (${body.mode || 'Call'}).`,
      user_id: user.id,
    });

    res.status(201).json({ message: 'Followup created successfully.', followup });
  } catch (error: any) {
    res.status(500).json({ error: 'Internal server error', message: error.message });
  }
});

// POST /api/followups/:id/complete - Complete followup & schedule next
router.post('/:id/complete', async (req: Request, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    const { outcome, next_followup_date, next_followup_time, next_followup_mode, notes } = req.body;
    const user = req.user!;
    const supabase = getSupabaseAdmin();

    if (!outcome) {
      res.status(400).json({ error: 'Bad Request', message: 'outcome is required to complete a followup.' });
      return;
    }

    // Fetch existing followup
    const { data: existing, error: fetchErr } = await supabase
      .from('followups')
      .select('*, enquiry:enquiries!enquiry_id(id, status)')
      .eq('id', id)
      .single();

    if (fetchErr || !existing) {
      res.status(404).json({ error: 'Not Found', message: 'Followup not found.' });
      return;
    }

    const nowIso = new Date().toISOString();

    // 1. Update current followup
    const { data: completed, error: updateErr } = await supabase
      .from('followups')
      .update({
        status: 'Completed',
        outcome,
        notes: notes || existing.notes,
        next_followup_date: next_followup_date || null,
        next_followup_time: next_followup_time || null,
        next_followup_mode: next_followup_mode || null,
        completed_at: nowIso,
        updated_at: nowIso,
      })
      .eq('id', id)
      .select()
      .single();

    if (updateErr) {
      res.status(500).json({ error: 'Database error', message: updateErr.message });
      return;
    }

    let nextFollowup = null;

    // 2. Auto-create next followup row if next_followup_date provided
    if (next_followup_date) {
      const { data: nextRow, error: nextErr } = await supabase
        .from('followups')
        .insert({
          enquiry_id: existing.enquiry_id,
          date: next_followup_date,
          time: next_followup_time || null,
          mode: next_followup_mode || existing.mode || 'Call',
          status: 'Pending',
          owner_id: user.id,
          created_by: user.id,
          lead_stage_snapshot: existing.enquiry?.status || null,
        })
        .select()
        .single();

      if (!nextErr) {
        nextFollowup = nextRow;
      }
    }

    // 3. Log timeline event
    await supabase.from('timeline_events').insert({
      enquiry_id: existing.enquiry_id,
      type: 'followup',
      title: 'Followup Completed',
      description: `Followup completed. Outcome: "${outcome}". ${next_followup_date ? `Next followup scheduled for ${next_followup_date}.` : 'No next followup set.'}`,
      user_id: user.id,
    });

    res.json({
      message: 'Followup completed successfully.',
      followup: completed,
      nextFollowup,
    });
  } catch (error: any) {
    res.status(500).json({ error: 'Internal server error', message: error.message });
  }
});

export default router;
