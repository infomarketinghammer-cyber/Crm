import { Router, Request, Response } from 'express';
import { getSupabaseAdmin } from '../supabase';
import {
  checkDuplicatePhone,
  generateEnquiryDisplayId,
  validateMandatoryFields,
} from '../services/enquiryService';

const router = Router();

// GET /api/enquiries - List with filters & role permissions
router.get('/', async (req: Request, res: Response): Promise<void> => {
  try {
    const supabase = getSupabaseAdmin();
    const user = req.user!;
    const {
      stage,
      contactType,
      source,
      project,
      assignedTo,
      startDate,
      endDate,
      search,
      page = '1',
      limit = '20',
    } = req.query;

    let query = supabase
      .from('enquiries')
      .select('*, assigned_user:users!assigned_to(id, name, email), project:projects!project_interested_id(id, name)', { count: 'exact' });

    // Role-based visibility enforcement
    if (user.role === 'Sales Executive' || user.role === 'Telecaller') {
      query = query.eq('assigned_to', user.id);
    } else if (assignedTo) {
      query = query.eq('assigned_to', String(assignedTo));
    }

    if (stage) query = query.eq('status', String(stage));
    if (contactType) query = query.eq('contact_type', String(contactType));
    if (source) query = query.eq('source', String(source));
    if (project) query = query.eq('project_interested_id', String(project));
    if (startDate) query = query.gte('enquiry_date', String(startDate));
    if (endDate) query = query.lte('enquiry_date', String(endDate));

    if (search) {
      const searchTerm = `%${search}%`;
      query = query.or(`customer_name.ilike.${searchTerm},phone.ilike.${searchTerm},email.ilike.${searchTerm},lead_id_display.ilike.${searchTerm}`);
    }

    const pageNum = Math.max(1, parseInt(String(page), 10));
    const limitNum = Math.max(1, parseInt(String(limit), 10));
    const from = (pageNum - 1) * limitNum;
    const to = from + limitNum - 1;

    query = query.order('created_at', { ascending: false }).range(from, to);

    const { data, count, error } = await query;

    if (error) {
      res.status(500).json({ error: 'Database error', message: error.message });
      return;
    }

    res.json({
      enquiries: data || [],
      total: count || 0,
      page: pageNum,
      limit: limitNum,
    });
  } catch (error: any) {
    res.status(500).json({ error: 'Internal server error', message: error.message });
  }
});

// GET /api/enquiries/:id - Single enquiry details
router.get('/:id', async (req: Request, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    const supabase = getSupabaseAdmin();

    const { data: enquiry, error } = await supabase
      .from('enquiries')
      .select(`
        *,
        assigned_user:users!assigned_to(id, name, email, mobile),
        project:projects!project_interested_id(id, name, location),
        campaign:campaigns!campaign_id(id, name),
        channel_partner:channel_partners!channel_partner_id(id, company_name, contact_person_name),
        timeline:timeline_events(*),
        followups(*),
        site_visits(*),
        quotations(*),
        bookings(*)
      `)
      .eq('id', id)
      .single();

    if (error || !enquiry) {
      res.status(404).json({ error: 'Not Found', message: 'Enquiry not found.' });
      return;
    }

    // Role check
    const user = req.user!;
    if (
      (user.role === 'Sales Executive' || user.role === 'Telecaller') &&
      enquiry.assigned_to !== user.id
    ) {
      res.status(403).json({ error: 'Forbidden', message: 'You do not have access to this enquiry.' });
      return;
    }

    res.json({ enquiry });
  } catch (error: any) {
    res.status(500).json({ error: 'Internal server error', message: error.message });
  }
});

// POST /api/enquiries - Create new enquiry
router.post('/', async (req: Request, res: Response): Promise<void> => {
  try {
    const supabase = getSupabaseAdmin();
    const user = req.user!;
    const body = req.body;
    const force = req.query.force === 'true';

    // 1. Check duplicate phone if provided
    if (body.phone && !force) {
      const existing = await checkDuplicatePhone(body.phone);
      if (existing) {
        res.status(409).json({
          error: 'Conflict',
          isDuplicate: true,
          message: 'An enquiry with this phone number already exists.',
          existingLead: {
            id: existing.id,
            name: existing.customer_name,
            assigned_to: existing.assigned_to,
            status: existing.status,
            lead_id_display: existing.lead_id_display,
          },
        });
        return;
      }
    }

    // 2. Validate mandatory fields
    const missingFields = await validateMandatoryFields(body);
    if (missingFields.length > 0) {
      res.status(400).json({
        error: 'Bad Request',
        message: 'Missing required mandatory fields.',
        missingFields,
      });
      return;
    }

    // 3. Generate lead_id_display
    const leadIdDisplay = await generateEnquiryDisplayId();

    // 4. Construct enquiry payload
    const customerName = body.customer_name || `${body.first_name || ''} ${body.last_name || ''}`.trim() || 'Valued Lead';
    const assignedTo = body.assigned_to || (user.role === 'Sales Executive' || user.role === 'Telecaller' ? user.id : null);

    const newEnquiryPayload = {
      ...body,
      customer_name: customerName,
      lead_id_display: leadIdDisplay,
      status: body.status || 'New',
      assigned_to: assignedTo,
      created_by: user.id,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    };

    const { data: createdEnquiry, error: insertError } = await supabase
      .from('enquiries')
      .insert(newEnquiryPayload)
      .select()
      .single();

    if (insertError) {
      res.status(500).json({ error: 'Database Error', message: insertError.message });
      return;
    }

    // 5. Insert timeline event
    await supabase.from('timeline_events').insert({
      enquiry_id: createdEnquiry.id,
      type: 'created',
      title: 'Enquiry Created',
      description: `Enquiry created with Lead ID ${leadIdDisplay} by ${user.name}.`,
      user_id: user.id,
    });

    res.status(201).json({
      message: 'Enquiry created successfully.',
      enquiry: createdEnquiry,
    });
  } catch (error: any) {
    res.status(500).json({ error: 'Internal server error', message: error.message });
  }
});

// PATCH /api/enquiries/:id/stage - Update status & log timeline
router.patch('/:id/stage', async (req: Request, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    const { status } = req.body;
    const user = req.user!;
    const supabase = getSupabaseAdmin();

    if (!status) {
      res.status(400).json({ error: 'Bad Request', message: 'Status is required.' });
      return;
    }

    // Fetch existing enquiry
    const { data: existing, error: fetchErr } = await supabase
      .from('enquiries')
      .select('id, status, customer_name, assigned_to')
      .eq('id', id)
      .single();

    if (fetchErr || !existing) {
      res.status(404).json({ error: 'Not Found', message: 'Enquiry not found.' });
      return;
    }

    const oldStatus = existing.status;

    // Update status
    const { data: updated, error: updateErr } = await supabase
      .from('enquiries')
      .update({
        status,
        updated_at: new Date().toISOString(),
      })
      .eq('id', id)
      .select()
      .single();

    if (updateErr) {
      res.status(500).json({ error: 'Database Error', message: updateErr.message });
      return;
    }

    // Insert timeline event
    await supabase.from('timeline_events').insert({
      enquiry_id: id,
      type: 'stage_change',
      title: 'Stage Changed',
      description: `Stage changed from '${oldStatus}' to '${status}' by ${user.name}.`,
      user_id: user.id,
    });

    res.json({
      message: 'Stage updated successfully.',
      enquiry: updated,
    });
  } catch (error: any) {
    res.status(500).json({ error: 'Internal server error', message: error.message });
  }
});

// POST /api/enquiries/:id/lost - Mark lost & free held units
router.post('/:id/lost', async (req: Request, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    const { lostReasonId, notes } = req.body;
    const user = req.user!;
    const supabase = getSupabaseAdmin();

    // Fetch enquiry
    const { data: existing, error: fetchErr } = await supabase
      .from('enquiries')
      .select('id, status, notes')
      .eq('id', id)
      .single();

    if (fetchErr || !existing) {
      res.status(404).json({ error: 'Not Found', message: 'Enquiry not found.' });
      return;
    }

    // Update enquiry status to Lost
    const { data: updated, error: updateErr } = await supabase
      .from('enquiries')
      .update({
        status: 'Lost',
        notes: notes ? `${existing.notes || ''}\nLost Note: ${notes}` : existing.notes,
        updated_at: new Date().toISOString(),
      })
      .eq('id', id)
      .select()
      .single();

    if (updateErr) {
      res.status(500).json({ error: 'Database Error', message: updateErr.message });
      return;
    }

    // Insert timeline event
    await supabase.from('timeline_events').insert({
      enquiry_id: id,
      type: 'stage_change',
      title: 'Enquiry Marked Lost',
      description: `Enquiry marked as Lost. Reason ID/Note: ${lostReasonId || notes || 'N/A'}.`,
      user_id: user.id,
    });

    // Free any held unit tied to this lead
    const { data: heldUnits } = await supabase
      .from('units')
      .select('id, unit_number')
      .eq('held_by_enquiry_id', id)
      .eq('status', 'Hold');

    if (heldUnits && heldUnits.length > 0) {
      for (const unit of heldUnits) {
        await supabase
          .from('units')
          .update({
            status: 'Available',
            hold_expiry: null,
            held_by_enquiry_id: null,
            held_by_user_id: null,
            updated_at: new Date().toISOString(),
          })
          .eq('id', unit.id);

        await supabase.from('audit_log').insert({
          actor_id: user.id,
          actor_type: 'user',
          action: 'unit_freed_lead_lost',
          entity_table: 'units',
          entity_id: unit.id,
          payload: { unit_number: unit.unit_number, enquiry_id: id },
        });
      }
    }

    res.json({
      message: 'Enquiry marked as Lost and held units released.',
      enquiry: updated,
    });
  } catch (error: any) {
    res.status(500).json({ error: 'Internal server error', message: error.message });
  }
});

// POST /api/enquiries/duplicates/merge - Merge two enquiry records
router.post('/duplicates/merge', async (req: Request, res: Response): Promise<void> => {
  try {
    const { primaryId, duplicateId } = req.body;
    const user = req.user!;
    const supabase = getSupabaseAdmin();

    if (!primaryId || !duplicateId) {
      res.status(400).json({ error: 'Bad Request', message: 'primaryId and duplicateId are required.' });
      return;
    }

    if (primaryId === duplicateId) {
      res.status(400).json({ error: 'Bad Request', message: 'Primary and duplicate IDs cannot be identical.' });
      return;
    }

    // Verify both exist
    const { data: primary } = await supabase.from('enquiries').select('id, lead_id_display, customer_name').eq('id', primaryId).single();
    const { data: duplicate } = await supabase.from('enquiries').select('id, lead_id_display, customer_name').eq('id', duplicateId).single();

    if (!primary || !duplicate) {
      res.status(404).json({ error: 'Not Found', message: 'One or both enquiries were not found.' });
      return;
    }

    // Move timeline events
    await supabase.from('timeline_events').update({ enquiry_id: primaryId }).eq('enquiry_id', duplicateId);

    // Move followups
    await supabase.from('followups').update({ enquiry_id: primaryId }).eq('enquiry_id', duplicateId);

    // Move site visits
    await supabase.from('site_visits').update({ enquiry_id: primaryId }).eq('enquiry_id', duplicateId);

    // Move quotations
    await supabase.from('quotations').update({ enquiry_id: primaryId }).eq('enquiry_id', duplicateId);

    // Move bookings
    await supabase.from('bookings').update({ enquiry_id: primaryId }).eq('enquiry_id', duplicateId);

    // Delete duplicate enquiry
    await supabase.from('enquiries').delete().eq('id', duplicateId);

    // Log merge event on primary enquiry
    await supabase.from('timeline_events').insert({
      enquiry_id: primaryId,
      type: 'merge',
      title: 'Enquiries Merged',
      description: `Merged duplicate lead (${duplicate.lead_id_display || duplicate.customer_name}) into this primary lead.`,
      user_id: user.id,
    });

    res.json({
      message: 'Enquiries successfully merged.',
      primaryId,
      mergedDuplicateDisplayId: duplicate.lead_id_display,
    });
  } catch (error: any) {
    res.status(500).json({ error: 'Internal server error', message: error.message });
  }
});

// POST /api/enquiries/import - Import bulk CSV rows
router.post('/import', async (req: Request, res: Response): Promise<void> => {
  try {
    const { rows } = req.body;
    const user = req.user!;
    const supabase = getSupabaseAdmin();

    if (!Array.isArray(rows) || rows.length === 0) {
      res.status(400).json({ error: 'Bad Request', message: 'rows array is required and must not be empty.' });
      return;
    }

    const results: any[] = [];
    let importedCount = 0;
    let skippedCount = 0;
    let failedCount = 0;

    for (const row of rows) {
      try {
        // Check duplicate phone
        if (row.phone) {
          const dup = await checkDuplicatePhone(row.phone);
          if (dup) {
            results.push({
              row,
              status: 'skipped_duplicate',
              reason: `Phone ${row.phone} already exists in lead ${dup.lead_id_display || dup.id}`,
            });
            skippedCount++;
            continue;
          }
        }

        // Validate mandatory
        const missing = await validateMandatoryFields(row);
        if (missing.length > 0) {
          results.push({
            row,
            status: 'error',
            reason: `Missing required fields: ${missing.join(', ')}`,
          });
          failedCount++;
          continue;
        }

        const displayId = await generateEnquiryDisplayId();
        const customerName = row.customer_name || `${row.first_name || ''} ${row.last_name || ''}`.trim() || 'Imported Lead';

        const { data: newLead, error: insErr } = await supabase
          .from('enquiries')
          .insert({
            ...row,
            customer_name: customerName,
            lead_id_display: displayId,
            status: row.status || 'New',
            assigned_to: row.assigned_to || user.id,
            created_by: user.id,
          })
          .select('id, lead_id_display, customer_name')
          .single();

        if (insErr) {
          results.push({ row, status: 'error', reason: insErr.message });
          failedCount++;
        } else {
          await supabase.from('timeline_events').insert({
            enquiry_id: newLead.id,
            type: 'created',
            title: 'Enquiry Imported',
            description: `Imported via bulk CSV by ${user.name}`,
            user_id: user.id,
          });

          results.push({ row, status: 'imported', leadId: newLead.lead_id_display, id: newLead.id });
          importedCount++;
        }
      } catch (err: any) {
        results.push({ row, status: 'error', reason: err.message });
        failedCount++;
      }
    }

    res.json({
      summary: {
        total: rows.length,
        imported: importedCount,
        skipped: skippedCount,
        failed: failedCount,
      },
      results,
    });
  } catch (error: any) {
    res.status(500).json({ error: 'Internal server error', message: error.message });
  }
});

export default router;
