import { Router, Request, Response } from 'express';
import { getSupabaseAdmin } from '../supabase';

const router = Router();

/**
 * Price computation helper
 */
export function computeUnitPrice(
  baseRate: number,
  carpetArea: number,
  floorRiseCharge: number = 0,
  plcCharge: number = 0,
  parkingCharge: number = 0,
  parkingIncluded: boolean = true
): number {
  const baseValue = (baseRate || 0) * (carpetArea || 0);
  const parking = parkingIncluded ? (parkingCharge || 0) : 0;
  return baseValue + (floorRiseCharge || 0) + (plcCharge || 0) + parking;
}

// POST /api/towers/:id/generate-units - Bulk generate units for tower
router.post('/towers/:id/generate-units', async (req: Request, res: Response): Promise<void> => {
  try {
    const { id: towerId } = req.params;
    const {
      floorNamingPattern = '{tower}-{floor}{unitIndex:02d}',
      unitsPerFloor = 4,
      totalFloors = 10,
      carpetArea = 850,
      baseRate = 6000,
      floorRisePerFloor = 50,
      plcCharge = 0,
      parkingCharge = 250000,
      unitType = '2BHK',
      facing = 'East',
    } = req.body;

    const supabase = getSupabaseAdmin();
    const user = req.user!;

    // Verify tower exists
    const { data: tower, error: towerErr } = await supabase
      .from('towers')
      .select('id, name, project_id')
      .eq('id', towerId)
      .single();

    if (towerErr || !tower) {
      res.status(404).json({ error: 'Not Found', message: 'Tower not found.' });
      return;
    }

    const unitsToInsert: any[] = [];

    for (let floor = 1; floor <= Number(totalFloors); floor++) {
      for (let unitIdx = 1; unitIdx <= Number(unitsPerFloor); unitIdx++) {
        const paddedIdx = String(unitIdx).padStart(2, '0');
        let unitNumber = floorNamingPattern
          .replace('{tower}', tower.name)
          .replace('{floor}', String(floor))
          .replace('{unitIndex:02d}', paddedIdx)
          .replace('{unitIndex}', String(unitIdx));

        const floorRise = (floor - 1) * Number(floorRisePerFloor);

        unitsToInsert.push({
          tower_id: towerId,
          project_id: tower.project_id,
          unit_number: unitNumber,
          floor_number: floor,
          carpet_area: Number(carpetArea),
          base_rate: Number(baseRate),
          floor_rise_charge: floorRise,
          plc_charge: Number(plcCharge),
          parking_charge: Number(parkingCharge),
          unit_type: unitType,
          facing: facing,
          status: 'Available',
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
        });
      }
    }

    const { data: inserted, error: insertErr } = await supabase
      .from('units')
      .insert(unitsToInsert)
      .select();

    if (insertErr) {
      res.status(500).json({ error: 'Database error', message: insertErr.message });
      return;
    }

    res.status(201).json({
      message: `Generated ${inserted?.length || 0} units for tower ${tower.name}.`,
      generatedCount: inserted?.length || 0,
    });
  } catch (error: any) {
    res.status(500).json({ error: 'Internal server error', message: error.message });
  }
});

// GET /api/availability/:projectId/:towerId - Units grouped by floor (top floor first)
router.get('/availability/:projectId/:towerId', async (req: Request, res: Response): Promise<void> => {
  try {
    const { projectId, towerId } = req.params;
    const supabase = getSupabaseAdmin();

    let query = supabase
      .from('units')
      .select('*')
      .eq('project_id', projectId);

    if (towerId && towerId !== 'all') {
      query = query.eq('tower_id', towerId);
    }

    const { data: units, error } = await query.order('floor_number', { ascending: false }).order('unit_number', { ascending: true });

    if (error) {
      res.status(500).json({ error: 'Database error', message: error.message });
      return;
    }

    // Group by floor_number
    const floorMap: Record<number, any[]> = {};
    (units || []).forEach((unit) => {
      const computedPrice = computeUnitPrice(
        unit.base_rate,
        unit.carpet_area,
        unit.floor_rise_charge,
        unit.plc_charge,
        unit.parking_charge,
        true
      );
      const enriched = { ...unit, computedPrice };

      const f = unit.floor_number || 1;
      if (!floorMap[f]) floorMap[f] = [];
      floorMap[f].push(enriched);
    });

    const floors = Object.keys(floorMap)
      .map(Number)
      .sort((a, b) => b - a) // top floor first
      .map((floorNum) => ({
        floorNumber: floorNum,
        units: floorMap[floorNum],
      }));

    res.json({ floors, totalUnits: units?.length || 0 });
  } catch (error: any) {
    res.status(500).json({ error: 'Internal server error', message: error.message });
  }
});

// POST /api/units/:id/hold - Put unit on hold
router.post('/units/:id/hold', async (req: Request, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    const { holdHours = 24, enquiryId } = req.body;
    const user = req.user!;
    const supabase = getSupabaseAdmin();

    const { data: unit, error: fetchErr } = await supabase
      .from('units')
      .select('id, unit_number, status')
      .eq('id', id)
      .single();

    if (fetchErr || !unit) {
      res.status(404).json({ error: 'Not Found', message: 'Unit not found.' });
      return;
    }

    if (unit.status !== 'Available') {
      res.status(409).json({
        error: 'Conflict',
        message: `Unit ${unit.unit_number} is currently in '${unit.status}' status and cannot be put on hold.`,
      });
      return;
    }

    const expiryDate = new Date(Date.now() + Number(holdHours) * 60 * 60 * 1000).toISOString();

    const { data: updated, error: updateErr } = await supabase
      .from('units')
      .update({
        status: 'Hold',
        hold_expiry: expiryDate,
        held_by_enquiry_id: enquiryId || null,
        held_by_user_id: user.id,
        updated_at: new Date().toISOString(),
      })
      .eq('id', id)
      .select()
      .single();

    if (updateErr) {
      res.status(500).json({ error: 'Database error', message: updateErr.message });
      return;
    }

    // Log timeline event on enquiry if linked
    if (enquiryId) {
      await supabase.from('timeline_events').insert({
        enquiry_id: enquiryId,
        type: 'remark',
        title: 'Unit Put on Hold',
        description: `Unit ${unit.unit_number} placed on hold for ${holdHours} hours by ${user.name}. Expiry: ${expiryDate}.`,
        user_id: user.id,
      });
    }

    res.json({
      message: `Unit ${unit.unit_number} placed on hold for ${holdHours} hours.`,
      unit: updated,
    });
  } catch (error: any) {
    res.status(500).json({ error: 'Internal server error', message: error.message });
  }
});

// POST /api/units/:id/block - Manual admin/manager block
router.post('/units/:id/block', async (req: Request, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    const { reason } = req.body;
    const user = req.user!;
    const supabase = getSupabaseAdmin();

    if (user.role !== 'Admin' && user.role !== 'Sales Manager') {
      res.status(403).json({ error: 'Forbidden', message: 'Only Admin and Sales Manager can block units.' });
      return;
    }

    const { data: updated, error } = await supabase
      .from('units')
      .update({
        status: 'Blocked',
        hold_expiry: null,
        held_by_enquiry_id: null,
        held_by_user_id: null,
        updated_at: new Date().toISOString(),
      })
      .eq('id', id)
      .select()
      .single();

    if (error) {
      res.status(500).json({ error: 'Database error', message: error.message });
      return;
    }

    await supabase.from('audit_log').insert({
      actor_id: user.id,
      actor_type: 'user',
      action: 'unit_blocked',
      entity_table: 'units',
      entity_id: id,
      payload: { reason },
    });

    res.json({ message: 'Unit blocked successfully.', unit: updated });
  } catch (error: any) {
    res.status(500).json({ error: 'Internal server error', message: error.message });
  }
});

// POST /api/units/bulk-price-update - Bulk price update
router.post('/units/bulk-price-update', async (req: Request, res: Response): Promise<void> => {
  try {
    const { towerId, floorMin, floorMax, mode, value } = req.body;
    const user = req.user!;
    const supabase = getSupabaseAdmin();

    if (user.role !== 'Admin' && user.role !== 'Sales Manager') {
      res.status(403).json({ error: 'Forbidden', message: 'Only Admin or Sales Manager can update pricing.' });
      return;
    }

    if (!mode || value === undefined) {
      res.status(400).json({ error: 'Bad Request', message: 'mode ("percent"|"amount") and value are required.' });
      return;
    }

    let query = supabase.from('units').select('id, base_rate');
    if (towerId) query = query.eq('tower_id', towerId);
    if (floorMin !== undefined) query = query.gte('floor_number', Number(floorMin));
    if (floorMax !== undefined) query = query.lte('floor_number', Number(floorMax));

    const { data: matchingUnits, error: fetchErr } = await query;

    if (fetchErr || !matchingUnits || matchingUnits.length === 0) {
      res.status(404).json({ error: 'Not Found', message: 'No matching units found for bulk price update.' });
      return;
    }

    let updatedCount = 0;
    for (const u of matchingUnits) {
      let newBaseRate = u.base_rate || 0;
      if (mode === 'percent') {
        newBaseRate = newBaseRate * (1 + Number(value) / 100);
      } else if (mode === 'amount') {
        newBaseRate = newBaseRate + Number(value);
      }

      await supabase
        .from('units')
        .update({
          base_rate: Math.round(newBaseRate * 100) / 100,
          updated_at: new Date().toISOString(),
        })
        .eq('id', u.id);

      updatedCount++;
    }

    res.json({
      message: `Updated base rate for ${updatedCount} units.`,
      updatedCount,
    });
  } catch (error: any) {
    res.status(500).json({ error: 'Internal server error', message: error.message });
  }
});

export default router;
