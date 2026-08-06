import { Router, Request, Response } from 'express';
import { getSupabaseAdmin } from '../supabase';

const router = Router();

// GET /api/site-visits - List site visits
router.get('/', async (req: Request, res: Response): Promise<void> => {
  try {
    const supabase = getSupabaseAdmin();
    const user = req.user!;
    const { status, enquiryId, projectId, startDate, endDate } = req.query;

    let query = supabase
      .from('site_visits')
      .select('*, enquiry:enquiries!enquiry_id(id, customer_name, lead_id_display, phone, status), project:projects!project_id(id, name)');

    if (user.role === 'Sales Executive' || user.role === 'Telecaller') {
      query = query.eq('accompanied_by', user.id);
    }

    if (status) query = query.eq('status', String(status));
    if (enquiryId) query = query.eq('enquiry_id', String(enquiryId));
    if (projectId) query = query.eq('project_id', String(projectId));
    if (startDate) query = query.gte('visit_date', String(startDate));
    if (endDate) query = query.lte('visit_date', String(endDate));

    const { data, error } = await query.order('visit_date', { ascending: false });

    if (error) {
      res.status(500).json({ error: 'Database error', message: error.message });
      return;
    }

    res.json({ siteVisits: data || [] });
  } catch (error: any) {
    res.status(500).json({ error: 'Internal server error', message: error.message });
  }
});

// POST /api/site-visits - Create site visit (status='Scheduled')
router.post('/', async (req: Request, res: Response): Promise<void> => {
  try {
    const supabase = getSupabaseAdmin();
    const user = req.user!;
    const body = req.body;

    if (!body.enquiry_id || !body.visit_date) {
      res.status(400).json({ error: 'Bad Request', message: 'enquiry_id and visit_date are required.' });
      return;
    }

    const payload = {
      ...body,
      status: body.status || 'Scheduled',
      accompanied_by: body.accompanied_by || user.id,
      created_by: user.id,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    };

    const { data: siteVisit, error } = await supabase
      .from('site_visits')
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
      type: 'site_visit',
      title: 'Site Visit Scheduled',
      description: `Site visit scheduled for ${body.visit_date} ${body.visit_time || ''}.`,
      user_id: user.id,
    });

    res.status(201).json({ message: 'Site visit scheduled.', siteVisit });
  } catch (error: any) {
    res.status(500).json({ error: 'Internal server error', message: error.message });
  }
});

// POST /api/site-visits/:id/complete - Complete site visit & update enquiry stage
router.post('/:id/complete', async (req: Request, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    const { feedback, interest_level, interestLevel, rating, units_shown, next_step } = req.body;
    const user = req.user!;
    const supabase = getSupabaseAdmin();

    const actualInterest = interest_level || interestLevel;

    if (!feedback || !actualInterest) {
      res.status(400).json({
        error: 'Bad Request',
        message: 'feedback and interest_level (High/Medium/Low) are required to complete a site visit.',
      });
      return;
    }

    // Fetch site visit
    const { data: visit, error: fetchErr } = await supabase
      .from('site_visits')
      .select('*, enquiry:enquiries!enquiry_id(id, status)')
      .eq('id', id)
      .single();

    if (fetchErr || !visit) {
      res.status(404).json({ error: 'Not Found', message: 'Site visit not found.' });
      return;
    }

    // Update site visit status to Completed
    const { data: completed, error: updateErr } = await supabase
      .from('site_visits')
      .update({
        status: 'Completed',
        feedback,
        interest_level: actualInterest,
        rating: rating !== undefined ? rating : visit.rating,
        units_shown: units_shown || visit.units_shown,
        next_step: next_step || visit.next_step,
        updated_at: new Date().toISOString(),
      })
      .eq('id', id)
      .select()
      .single();

    if (updateErr) {
      res.status(500).json({ error: 'Database error', message: updateErr.message });
      return;
    }

    // Auto-update parent enquiry status to 'Site Visit' if in early stage
    const currentEnquiryStatus = visit.enquiry?.status;
    const earlyStages = ['New', 'Contacted', 'Pending Followup'];

    if (earlyStages.includes(currentEnquiryStatus)) {
      await supabase
        .from('enquiries')
        .update({ status: 'Site Visit', updated_at: new Date().toISOString() })
        .eq('id', visit.enquiry_id);
    }

    // Log timeline event
    await supabase.from('timeline_events').insert({
      enquiry_id: visit.enquiry_id,
      type: 'site_visit',
      title: 'Site Visit Completed',
      description: `Site visit completed. Rating: ${rating || 'N/A'}/5, Interest: ${actualInterest}. Feedback: "${feedback}".`,
      user_id: user.id,
    });

    res.json({
      message: 'Site visit completed successfully.',
      siteVisit: completed,
      enquiryStageUpdated: earlyStages.includes(currentEnquiryStatus),
    });
  } catch (error: any) {
    res.status(500).json({ error: 'Internal server error', message: error.message });
  }
});

export default router;
