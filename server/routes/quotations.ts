import { Router, Request, Response } from 'express';
import { getSupabaseAdmin } from '../supabase';

const router = Router();

// GET /api/quotations - List or filter quotations
router.get('/', async (req: Request, res: Response): Promise<void> => {
  try {
    const { enquiryId } = req.query;
    const supabase = getSupabaseAdmin();

    let query = supabase.from('quotations').select('*, enquiry:enquiries!enquiry_id(id, customer_name, lead_id_display), unit:units!unit_id(id, unit_number)');

    if (enquiryId) query = query.eq('enquiry_id', String(enquiryId));

    const { data, error } = await query.order('version', { ascending: false });

    if (error) {
      res.status(500).json({ error: 'Database error', message: error.message });
      return;
    }

    res.json({ quotations: data || [] });
  } catch (error: any) {
    res.status(500).json({ error: 'Internal server error', message: error.message });
  }
});

// POST /api/quotations - Create quotation with server-side calculations
router.post('/', async (req: Request, res: Response): Promise<void> => {
  try {
    const user = req.user!;
    const supabase = getSupabaseAdmin();

    const {
      enquiry_id,
      unit_id,
      carpet_area = 0,
      base_rate = 0,
      floor_rise_charge = 0,
      plc_charge = 0,
      parking_charge = 0,
      other_charges = [],
      discount_type = 'percent', // 'percent' | 'amount'
      discount_value = 0,
      gst_percent = 5,
      stamp_duty_percent = 6,
      registration_charge = 30000,
      approved_by,
      payment_plan_id,
      installments: customInstallments,
    } = req.body;

    if (!enquiry_id || !unit_id) {
      res.status(400).json({ error: 'Bad Request', message: 'enquiry_id and unit_id are required.' });
      return;
    }

    // 1. Server-side math calculations
    const carpetArea = Number(carpet_area);
    const baseRate = Number(base_rate);
    const agreementValue = carpetArea * baseRate;

    const floorRise = Number(floor_rise_charge);
    const plc = Number(plc_charge);
    const parking = Number(parking_charge);

    let otherChargesSum = 0;
    if (Array.isArray(other_charges)) {
      otherChargesSum = other_charges.reduce((acc, curr) => acc + (Number(curr.amount) || 0), 0);
    }

    let discountAmount = 0;
    let discountPercentEquivalent = 0;

    if (discount_type === 'percent') {
      discountPercentEquivalent = Number(discount_value);
      discountAmount = (agreementValue * discountPercentEquivalent) / 100;
    } else {
      discountAmount = Number(discount_value);
      discountPercentEquivalent = agreementValue > 0 ? (discountAmount / agreementValue) * 100 : 0;
    }

    // Discount approval threshold check (> 2%)
    if (discountPercentEquivalent > 2) {
      const isManagerOrAdmin = user.role === 'Admin' || user.role === 'Sales Manager';
      const actualApprover = approved_by || (isManagerOrAdmin ? user.id : null);

      if (!actualApprover) {
        res.status(400).json({
          error: 'Bad Request',
          message: `Discount of ${discountPercentEquivalent.toFixed(2)}% exceeds the 2% maximum threshold and requires Manager/Admin approval (approved_by).`,
        });
        return;
      }
    }

    const taxableBase = agreementValue + floorRise + plc + parking + otherChargesSum - discountAmount;
    const gstAmount = (Math.max(0, taxableBase) * Number(gst_percent)) / 100;
    const stampDutyAmount = (agreementValue * Number(stamp_duty_percent)) / 100;
    const registrationChargeNum = Number(registration_charge);

    const grandTotal = agreementValue + floorRise + plc + parking + otherChargesSum + gstAmount + stampDutyAmount + registrationChargeNum - discountAmount;

    // 2. Auto-increment version per enquiry_id
    const { data: existingQuotations } = await supabase
      .from('quotations')
      .select('version')
      .eq('enquiry_id', enquiry_id)
      .order('version', { ascending: false })
      .limit(1);

    const nextVersion = (existingQuotations && existingQuotations.length > 0 && existingQuotations[0].version)
      ? existingQuotations[0].version + 1
      : 1;

    // 3. Generate installments if payment_plan_id supplied
    let generatedInstallments = customInstallments || [];
    if (payment_plan_id && (!customInstallments || customInstallments.length === 0)) {
      const { data: planMaster } = await supabase
        .from('masters')
        .select('extra')
        .eq('id', payment_plan_id)
        .single();

      if (planMaster && planMaster.extra && Array.isArray(planMaster.extra.milestones)) {
        generatedInstallments = planMaster.extra.milestones.map((m: any, index: number) => {
          const milestonePercent = Number(m.percent || 0);
          const milestoneAmount = (grandTotal * milestonePercent) / 100;
          return {
            milestone_name: m.name || `Milestone ${index + 1}`,
            percent: milestonePercent,
            amount: Math.round(milestoneAmount),
            due_days: m.due_days || 30,
          };
        });
      }
    }

    // 4. Insert quotation row
    const quotationPayload = {
      enquiry_id,
      unit_id,
      version: nextVersion,
      carpet_area: carpetArea,
      base_rate: baseRate,
      agreement_value: Math.round(agreementValue),
      floor_rise_charge: floorRise,
      plc_charge: plc,
      parking_charge: parking,
      other_charges: other_charges,
      discount_type,
      discount_value: Number(discount_value),
      discount_amount: Math.round(discountAmount),
      gst_percent: Number(gst_percent),
      gst_amount: Math.round(gstAmount),
      stamp_duty_percent: Number(stamp_duty_percent),
      stamp_duty_amount: Math.round(stampDutyAmount),
      registration_charge: registrationChargeNum,
      grand_total: Math.round(grandTotal),
      approved_by: discountPercentEquivalent > 2 ? (approved_by || user.id) : approved_by,
      payment_plan_id: payment_plan_id || null,
      installments: generatedInstallments,
      created_by: user.id,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    };

    const { data: createdQuotation, error: insertErr } = await supabase
      .from('quotations')
      .insert(quotationPayload)
      .select()
      .single();

    if (insertErr) {
      res.status(500).json({ error: 'Database error', message: insertErr.message });
      return;
    }

    // 5. Log timeline event
    await supabase.from('timeline_events').insert({
      enquiry_id,
      type: 'quotation',
      title: 'Quotation Created',
      description: `Quotation v${nextVersion} created with Grand Total ₹${Math.round(grandTotal).toLocaleString('en-IN')}.`,
      user_id: user.id,
    });

    res.status(201).json({
      message: `Quotation v${nextVersion} created successfully.`,
      quotation: createdQuotation,
    });
  } catch (error: any) {
    res.status(500).json({ error: 'Internal server error', message: error.message });
  }
});

export default router;
