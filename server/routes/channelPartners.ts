import { Router, Request, Response } from 'express';
import { getSupabaseAdmin } from '../supabase';

const router = Router();

// GET /api/channel-partners - List channel partners with live stats
router.get('/', async (req: Request, res: Response): Promise<void> => {
  try {
    const supabase = getSupabaseAdmin();
    const { status } = req.query;

    let query = supabase.from('channel_partners').select('*');
    if (status) query = query.eq('status', String(status));

    const { data: partners, error } = await query.order('company_name', { ascending: true });

    if (error) {
      res.status(500).json({ error: 'Database error', message: error.message });
      return;
    }

    // Enrich each partner with live computed metrics
    const enriched = await Promise.all(
      (partners || []).map(async (partner) => {
        // Find enquiries linked to channel partner
        const { data: partnerEnquiries } = await supabase
          .from('enquiries')
          .select('id, status')
          .eq('channel_partner_id', partner.id);

        const enquiryIds = (partnerEnquiries || []).map((e) => e.id);

        const activeLeads = (partnerEnquiries || []).filter((e) => e.status !== 'Lost').length;

        let totalBookings = 0;
        let totalBookingValue = 0;

        if (enquiryIds.length > 0) {
          const { data: bookings } = await supabase
            .from('bookings')
            .select('id, total_value')
            .in('enquiry_id', enquiryIds)
            .neq('status', 'Cancelled');

          totalBookings = bookings?.length || 0;
          totalBookingValue = (bookings || []).reduce((acc, b) => acc + (Number(b.total_value) || 0), 0);
        }

        const brokeragePercent = Number(partner.brokerage_percent || 2);
        const brokerageEarned = Math.round((totalBookingValue * brokeragePercent) / 100);

        return {
          ...partner,
          stats: {
            activeLeads,
            totalBookings,
            totalBookingValue,
            brokerageEarned,
          },
        };
      })
    );

    res.json({ channelPartners: enriched });
  } catch (error: any) {
    res.status(500).json({ error: 'Internal server error', message: error.message });
  }
});

// GET /api/channel-partners/:id/stats - Single partner stats
router.get('/:id/stats', async (req: Request, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    const supabase = getSupabaseAdmin();

    const { data: partner, error: fetchErr } = await supabase.from('channel_partners').select('*').eq('id', id).single();

    if (fetchErr || !partner) {
      res.status(404).json({ error: 'Not Found', message: 'Channel partner not found.' });
      return;
    }

    const { data: enquiries } = await supabase.from('enquiries').select('id, status, customer_name, lead_id_display').eq('channel_partner_id', id);
    const enquiryIds = (enquiries || []).map((e) => e.id);

    const activeLeads = (enquiries || []).filter((e) => e.status !== 'Lost').length;

    let bookings: any[] = [];
    if (enquiryIds.length > 0) {
      const { data: bData } = await supabase
        .from('bookings')
        .select('*, unit:units!unit_id(unit_number)')
        .in('enquiry_id', enquiryIds)
        .neq('status', 'Cancelled');
      bookings = bData || [];
    }

    const totalBookingValue = bookings.reduce((acc, b) => acc + (Number(b.total_value) || 0), 0);
    const brokeragePercent = Number(partner.brokerage_percent || 2);
    const brokerageEarned = Math.round((totalBookingValue * brokeragePercent) / 100);

    res.json({
      partner,
      stats: {
        activeLeads,
        totalBookings: bookings.length,
        totalBookingValue,
        brokeragePercent,
        brokerageEarned,
      },
      bookings,
    });
  } catch (error: any) {
    res.status(500).json({ error: 'Internal server error', message: error.message });
  }
});

// POST /api/channel-partners - Create channel partner
router.post('/', async (req: Request, res: Response): Promise<void> => {
  try {
    const supabase = getSupabaseAdmin();
    const user = req.user!;
    const body = req.body;

    const { data: partner, error } = await supabase
      .from('channel_partners')
      .insert({
        ...body,
        status: body.status || 'Active',
        created_by: user.id,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      })
      .select()
      .single();

    if (error) {
      res.status(500).json({ error: 'Database error', message: error.message });
      return;
    }

    res.status(201).json({ message: 'Channel partner created successfully.', partner });
  } catch (error: any) {
    res.status(500).json({ error: 'Internal server error', message: error.message });
  }
});

export default router;
