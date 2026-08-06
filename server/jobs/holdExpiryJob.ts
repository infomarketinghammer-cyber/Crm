import cron from 'node-cron';
import { getSupabaseAdmin, isSupabaseConfigured, markSupabaseKeyInvalid } from '../supabase';

export function startHoldExpiryJob() {
  // Run every 5 minutes
  cron.schedule('*/5 * * * *', async () => {
    if (!isSupabaseConfigured()) {
      return;
    }

    try {
      const supabase = getSupabaseAdmin();
      const nowIso = new Date().toISOString();

      // Find expired hold units
      const { data: expiredUnits, error: fetchError } = await supabase
        .from('units')
        .select('id, unit_number, held_by_enquiry_id, held_by_user_id')
        .eq('status', 'Hold')
        .lt('hold_expiry', nowIso);

      if (fetchError) {
        const errStr = fetchError.message || JSON.stringify(fetchError);
        if (
          errStr.includes('Invalid API key') ||
          errStr.includes('JWT') ||
          errStr.includes('apikey') ||
          errStr.includes('fetch failed') ||
          errStr.includes('ENOTFOUND') ||
          errStr.includes('ECONNREFUSED') ||
          (fetchError as any).code === 'PGRST301'
        ) {
          console.warn('[HoldExpiryJob] Supabase endpoint unreachable or credentials invalid. Disabling automated background hold checks.');
          markSupabaseKeyInvalid();
          return;
        }
        console.warn('[HoldExpiryJob] Unable to fetch expired holds:', errStr);
        return;
      }

      if (!expiredUnits || expiredUnits.length === 0) {
        return;
      }

      console.log(`[HoldExpiryJob] Found ${expiredUnits.length} expired unit holds. Reverting to Available...`);

      for (const unit of expiredUnits) {
        // Revert unit status to Available
        const { error: updateError } = await supabase
          .from('units')
          .update({
            status: 'Available',
            hold_expiry: null,
            held_by_enquiry_id: null,
            held_by_user_id: null,
            updated_at: new Date().toISOString(),
          })
          .eq('id', unit.id);

        if (updateError) {
          console.warn(`[HoldExpiryJob] Failed to release hold on unit ${unit.id}:`, updateError.message || JSON.stringify(updateError));
          continue;
        }

        // Write audit log entry
        await supabase.from('audit_log').insert({
          actor_type: 'system',
          action: 'auto_expire_hold',
          entity_table: 'units',
          entity_id: unit.id,
          payload: {
            unit_number: unit.unit_number,
            expired_at: nowIso,
            previous_held_by_enquiry_id: unit.held_by_enquiry_id,
            previous_held_by_user_id: unit.held_by_user_id,
          },
        });

        // Optional: log timeline event on enquiry if linked
        if (unit.held_by_enquiry_id) {
          await supabase.from('timeline_events').insert({
            enquiry_id: unit.held_by_enquiry_id,
            type: 'remark',
            title: 'Unit Hold Expired',
            description: `Hold on unit ${unit.unit_number} expired automatically and was released to Available.`,
          });
        }
      }
    } catch (err: any) {
      const errMsg = err?.message || String(err);
      if (
        errMsg.includes('fetch failed') ||
        errMsg.includes('ENOTFOUND') ||
        errMsg.includes('ECONNREFUSED') ||
        errMsg.includes('Invalid API key') ||
        errMsg.includes('JWT')
      ) {
        console.warn('[HoldExpiryJob] Supabase endpoint unreachable or credentials invalid. Disabling automated background hold checks.');
        markSupabaseKeyInvalid();
        return;
      }
      console.warn('[HoldExpiryJob] Unexpected error during execution:', errMsg);
    }
  });

  console.log('[HoldExpiryJob] Background cron job scheduled (every 5 mins).');
}

