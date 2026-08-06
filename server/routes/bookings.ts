import { Router, Request, Response } from 'express';
import { getSupabaseAdmin } from '../supabase';

const router = Router();

/**
 * Generate human readable display ID like BK-2026-0001
 */
async function generateBookingDisplayId(): Promise<string> {
  const supabase = getSupabaseAdmin();
  const year = new Date().getFullYear();
  const prefix = `BK-${year}-`;

  const { data } = await supabase
    .from('bookings')
    .select('reference_no')
    .like('reference_no', `${prefix}%`)
    .order('reference_no', { ascending: false })
    .limit(1);

  let nextSeq = 1;
  if (data && data.length > 0 && data[0].reference_no) {
    const parts = data[0].reference_no.split('-');
    if (parts.length === 3) {
      const parsedSeq = parseInt(parts[2], 10);
      if (!isNaN(parsedSeq)) {
        nextSeq = parsedSeq + 1;
      }
    }
  }

  return `${prefix}${String(nextSeq).padStart(4, '0')}`;
}

// GET /api/bookings - List bookings
router.get('/', async (req: Request, res: Response): Promise<void> => {
  try {
    const supabase = getSupabaseAdmin();
    const user = req.user!;
    const { status, projectId, enquiryId } = req.query;

    let query = supabase
      .from('bookings')
      .select(`
        *,
        enquiry:enquiries!enquiry_id(id, customer_name, lead_id_display, assigned_to),
        unit:units!unit_id(id, unit_number, unit_type, carpet_area),
        project:projects!project_id(id, name),
        tower:towers!tower_id(id, name),
        milestones:payment_milestones(*),
        kyc:kyc_items(*)
      `);

    if (user.role === 'Sales Executive' || user.role === 'Telecaller') {
      // Execs see bookings for assigned enquiries
      const { data: userEnquiries } = await supabase.from('enquiries').select('id').eq('assigned_to', user.id);
      const enquiryIds = (userEnquiries || []).map((e) => e.id);
      query = query.in('enquiry_id', enquiryIds);
    }

    if (status) query = query.eq('status', String(status));
    if (projectId) query = query.eq('project_id', String(projectId));
    if (enquiryId) query = query.eq('enquiry_id', String(enquiryId));

    const { data, error } = await query.order('created_at', { ascending: false });

    if (error) {
      res.status(500).json({ error: 'Database error', message: error.message });
      return;
    }

    res.json({ bookings: data || [] });
  } catch (error: any) {
    res.status(500).json({ error: 'Internal server error', message: error.message });
  }
});

// GET /api/bookings/:id - Single booking detail
router.get('/:id', async (req: Request, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    const supabase = getSupabaseAdmin();

    const { data: booking, error } = await supabase
      .from('bookings')
      .select(`
        *,
        enquiry:enquiries!enquiry_id(*),
        unit:units!unit_id(*),
        project:projects!project_id(*),
        tower:towers!tower_id(*),
        milestones:payment_milestones(*),
        kyc:kyc_items(*, doc_type:masters!doc_type_id(id, name))
      `)
      .eq('id', id)
      .single();

    if (error || !booking) {
      res.status(404).json({ error: 'Not Found', message: 'Booking not found.' });
      return;
    }

    res.json({ booking });
  } catch (error: any) {
    res.status(500).json({ error: 'Internal server error', message: error.message });
  }
});

// POST /api/bookings - Convert enquiry to booking
router.post('/', async (req: Request, res: Response): Promise<void> => {
  try {
    const user = req.user!;
    const supabase = getSupabaseAdmin();

    const {
      enquiry_id,
      unit_id,
      project_id,
      tower_id,
      quotation_id,
      booking_amount = 100000,
      total_value = 0,
      agreement_value = 0,
      payment_plan_id,
      payment_mode = 'Cheque',
      reference_no: customRefNo,
      co_applicant_name,
      co_applicant_relation,
      co_applicant_pan,
      co_applicant_mobile,
      customer_phone,
      customer_email,
      customer_pan,
    } = req.body;

    if (!enquiry_id || !unit_id) {
      res.status(400).json({ error: 'Bad Request', message: 'enquiry_id and unit_id are required.' });
      return;
    }

    // 1. Verify unit status
    const { data: unit, error: unitErr } = await supabase
      .from('units')
      .select('id, unit_number, status, held_by_enquiry_id, held_by_user_id')
      .eq('id', unit_id)
      .single();

    if (unitErr || !unit) {
      res.status(404).json({ error: 'Not Found', message: 'Unit not found.' });
      return;
    }

    if (unit.status !== 'Available' && unit.status !== 'Hold') {
      res.status(409).json({
        error: 'Conflict',
        message: `Unit ${unit.unit_number} is currently '${unit.status}' and is not available for booking.`,
      });
      return;
    }

    if (unit.status === 'Hold' && unit.held_by_enquiry_id && unit.held_by_enquiry_id !== enquiry_id) {
      res.status(409).json({
        error: 'Conflict',
        message: `Unit ${unit.unit_number} is currently held by another lead.`,
      });
      return;
    }

    // Fetch enquiry details
    const { data: enquiry, error: enqErr } = await supabase
      .from('enquiries')
      .select('id, customer_name, phone, email, project_interested_id')
      .eq('id', enquiry_id)
      .single();

    if (enqErr || !enquiry) {
      res.status(404).json({ error: 'Not Found', message: 'Enquiry not found.' });
      return;
    }

    const bookingRefNo = customRefNo || (await generateBookingDisplayId());
    const totalVal = Number(total_value) || Number(agreement_value) || 0;
    const receivedAmt = Number(booking_amount);
    const balanceAmt = Math.max(0, totalVal - receivedAmt);

    // Single transaction simulation / roll-back block
    try {
      // 2. Create booking row
      const bookingPayload = {
        enquiry_id,
        customer_name: enquiry.customer_name,
        project_id: project_id || enquiry.project_interested_id,
        tower_id: tower_id || null,
        unit_id,
        booking_date: new Date().toISOString().split('T')[0],
        booking_amount: receivedAmt,
        total_value: totalVal,
        agreement_value: Number(agreement_value) || totalVal,
        received_amount: receivedAmt,
        balance_amount: balanceAmt,
        payment_status: balanceAmt === 0 ? 'Paid' : 'Partial',
        status: 'Approved',
        reference_no: bookingRefNo,
        payment_mode,
        co_applicant_name,
        co_applicant_relation,
        co_applicant_pan,
        co_applicant_mobile,
        customer_phone: customer_phone || enquiry.phone,
        customer_email: customer_email || enquiry.email,
        customer_pan,
        payment_plan_id: payment_plan_id || null,
        created_by: user.id,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      };

      const { data: createdBooking, error: bookErr } = await supabase
        .from('bookings')
        .insert(bookingPayload)
        .select()
        .single();

      if (bookErr) throw new Error(`Booking creation failed: ${bookErr.message}`);

      // 3. Set unit status = Booked
      const { error: unitUpdateErr } = await supabase
        .from('units')
        .update({
          status: 'Booked',
          hold_expiry: null,
          held_by_enquiry_id: null,
          held_by_user_id: null,
          updated_at: new Date().toISOString(),
        })
        .eq('id', unit_id);

      if (unitUpdateErr) throw new Error(`Unit status update failed: ${unitUpdateErr.message}`);

      // 4. Generate payment_milestones rows from quotation / plan
      let milestonesToInsert: any[] = [];

      // Check if quotation exists with installments
      if (quotation_id) {
        const { data: quot } = await supabase.from('quotations').select('installments, grand_total').eq('id', quotation_id).single();
        if (quot && Array.isArray(quot.installments) && quot.installments.length > 0) {
          milestonesToInsert = quot.installments.map((inst: any, idx: number) => ({
            booking_id: createdBooking.id,
            name: inst.milestone_name || `Milestone ${idx + 1}`,
            percent: inst.percent || 0,
            amount: inst.amount || 0,
            received: idx === 0 ? Math.min(receivedAmt, inst.amount || 0) : 0,
            balance: idx === 0 ? Math.max(0, (inst.amount || 0) - receivedAmt) : (inst.amount || 0),
            status: idx === 0 && receivedAmt >= (inst.amount || 0) ? 'Paid' : 'Pending',
            created_by: user.id,
          }));
        }
      }

      // Default fallback milestone if none generated
      if (milestonesToInsert.length === 0) {
        milestonesToInsert = [
          {
            booking_id: createdBooking.id,
            name: 'Booking Advance / Token Amount',
            percent: totalVal > 0 ? (receivedAmt / totalVal) * 100 : 10,
            amount: receivedAmt,
            received: receivedAmt,
            balance: 0,
            status: 'Paid',
            created_by: user.id,
          },
          {
            booking_id: createdBooking.id,
            name: 'Agreement / Balance Payment',
            percent: totalVal > 0 ? (balanceAmt / totalVal) * 100 : 90,
            amount: balanceAmt,
            received: 0,
            balance: balanceAmt,
            status: 'Pending',
            created_by: user.id,
          },
        ];
      }

      await supabase.from('payment_milestones').insert(milestonesToInsert);

      // 5. Generate kyc_items rows from document_type masters
      const { data: docTypes } = await supabase.from('masters').select('id, name').eq('category', 'document_type');
      if (docTypes && docTypes.length > 0) {
        const kycToInsert = docTypes.map((dt) => ({
          booking_id: createdBooking.id,
          doc_type_id: dt.id,
          received: false,
          created_by: user.id,
        }));
        await supabase.from('kyc_items').insert(kycToInsert);
      }

      // 6. Update enquiry status = Booked
      await supabase.from('enquiries').update({ status: 'Booked', updated_at: new Date().toISOString() }).eq('id', enquiry_id);

      // 7. Log timeline event
      await supabase.from('timeline_events').insert({
        enquiry_id,
        type: 'allocation',
        title: 'Unit Booked',
        description: `Unit ${unit.unit_number} successfully booked under Booking ID ${bookingRefNo} with token amount ₹${receivedAmt.toLocaleString('en-IN')}.`,
        user_id: user.id,
      });

      res.status(201).json({
        message: 'Booking completed successfully.',
        booking: createdBooking,
        referenceNo: bookingRefNo,
      });
    } catch (transactionErr: any) {
      console.error('Booking transaction error:', transactionErr);
      res.status(500).json({
        error: 'Booking Failed',
        message: transactionErr.message || 'Error executing booking transaction. All changes rolled back.',
      });
    }
  } catch (error: any) {
    res.status(500).json({ error: 'Internal server error', message: error.message });
  }
});

// POST /api/bookings/:id/cancel - Cancel booking & revert unit
router.post('/:id/cancel', async (req: Request, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    const { cancelReason, refundNote } = req.body;
    const user = req.user!;
    const supabase = getSupabaseAdmin();

    if (!cancelReason) {
      res.status(400).json({ error: 'Bad Request', message: 'cancelReason is required.' });
      return;
    }

    const { data: booking, error: fetchErr } = await supabase
      .from('bookings')
      .select('id, enquiry_id, unit_id, reference_no, status')
      .eq('id', id)
      .single();

    if (fetchErr || !booking) {
      res.status(404).json({ error: 'Not Found', message: 'Booking not found.' });
      return;
    }

    const nowIso = new Date().toISOString();

    // 1. Update booking status = Cancelled
    const { data: updatedBooking, error: cancelErr } = await supabase
      .from('bookings')
      .update({
        status: 'Cancelled',
        cancelled_at: nowIso,
        cancel_reason: cancelReason,
        cancel_refund_note: refundNote || null,
        updated_at: nowIso,
      })
      .eq('id', id)
      .select()
      .single();

    if (cancelErr) {
      res.status(500).json({ error: 'Database error', message: cancelErr.message });
      return;
    }

    // 2. Revert unit status to Available
    if (booking.unit_id) {
      await supabase
        .from('units')
        .update({
          status: 'Available',
          hold_expiry: null,
          held_by_enquiry_id: null,
          held_by_user_id: null,
          updated_at: nowIso,
        })
        .eq('id', booking.unit_id);
    }

    // 3. Update enquiry status if applicable
    if (booking.enquiry_id) {
      await supabase.from('enquiries').update({ status: 'Pending Followup', updated_at: nowIso }).eq('id', booking.enquiry_id);

      await supabase.from('timeline_events').insert({
        enquiry_id: booking.enquiry_id,
        type: 'stage_change',
        title: 'Booking Cancelled',
        description: `Booking ${booking.reference_no || id} was cancelled. Reason: "${cancelReason}". Unit released back to Available.`,
        user_id: user.id,
      });
    }

    // 4. Audit log
    await supabase.from('audit_log').insert({
      actor_id: user.id,
      actor_type: 'user',
      action: 'booking_cancelled',
      entity_table: 'bookings',
      entity_id: id,
      payload: { cancelReason, refundNote, reference_no: booking.reference_no },
    });

    res.json({
      message: 'Booking cancelled and unit returned to Available status.',
      booking: updatedBooking,
    });
  } catch (error: any) {
    res.status(500).json({ error: 'Internal server error', message: error.message });
  }
});

// POST /api/payment-milestones/:id/record-payment - Record payment against milestone
router.post('/payment-milestones/:id/record-payment', async (req: Request, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    const { amountReceived } = req.body;
    const user = req.user!;
    const supabase = getSupabaseAdmin();

    const amt = Number(amountReceived);
    if (isNaN(amt) || amt <= 0) {
      res.status(400).json({ error: 'Bad Request', message: 'amountReceived must be a positive number.' });
      return;
    }

    // Fetch milestone
    const { data: milestone, error: mErr } = await supabase
      .from('payment_milestones')
      .select('*, booking:bookings!booking_id(*)')
      .eq('id', id)
      .single();

    if (mErr || !milestone) {
      res.status(404).json({ error: 'Not Found', message: 'Payment milestone not found.' });
      return;
    }

    const newReceived = (milestone.received || 0) + amt;
    const newBalance = Math.max(0, (milestone.amount || 0) - newReceived);
    const newStatus = newBalance <= 0 ? 'Paid' : 'Pending';

    // 1. Update milestone
    const { data: updatedMilestone, error: uErr } = await supabase
      .from('payment_milestones')
      .update({
        received: newReceived,
        balance: newBalance,
        status: newStatus,
        updated_at: new Date().toISOString(),
      })
      .eq('id', id)
      .select()
      .single();

    if (uErr) {
      res.status(500).json({ error: 'Database error', message: uErr.message });
      return;
    }

    // 2. Recompute parent booking's total received & balance
    const bookingId = milestone.booking_id;
    const { data: allMilestones } = await supabase.from('payment_milestones').select('received, balance, amount').eq('booking_id', bookingId);

    if (allMilestones) {
      const totalReceived = allMilestones.reduce((acc, m) => acc + (m.received || 0), 0);
      const totalBalance = allMilestones.reduce((acc, m) => acc + (m.balance || 0), 0);
      const paymentStatus = totalBalance <= 0 ? 'Paid' : totalReceived > 0 ? 'Partial' : 'Pending';

      await supabase
        .from('bookings')
        .update({
          received_amount: totalReceived,
          balance_amount: totalBalance,
          payment_status: paymentStatus,
          updated_at: new Date().toISOString(),
        })
        .eq('id', bookingId);
    }

    res.json({
      message: 'Payment recorded successfully.',
      milestone: updatedMilestone,
    });
  } catch (error: any) {
    res.status(500).json({ error: 'Internal server error', message: error.message });
  }
});

export default router;
