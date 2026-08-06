import { getSupabaseAdmin } from '../supabase';
import { checkDuplicatePhone, generateEnquiryDisplayId, validateMandatoryFields } from './enquiryService';

/**
 * Get next user for round-robin assignment.
 * Selects the active Sales Executive or Telecaller with the fewest open leads.
 */
export async function getRoundRobinUser(): Promise<string | null> {
  const supabase = getSupabaseAdmin();

  // 1. Fetch active sales executives / telecallers
  const { data: users, error } = await supabase
    .from('users')
    .select('id, name, role')
    .in('role', ['Sales Executive', 'Telecaller'])
    .eq('status', 'Active');

  if (error || !users || users.length === 0) {
    // Fallback: fetch any active user
    const { data: anyUsers } = await supabase.from('users').select('id').eq('status', 'Active').limit(1);
    return anyUsers && anyUsers.length > 0 ? anyUsers[0].id : null;
  }

  // 2. Count open leads for each user
  const userCounts: { userId: string; count: number }[] = [];

  for (const user of users) {
    const { count } = await supabase
      .from('enquiries')
      .select('id', { count: 'exact', head: true })
      .eq('assigned_to', user.id)
      .not('status', 'in', '("Lost","Booked")');

    userCounts.push({ userId: user.id, count: count || 0 });
  }

  // 3. Sort by count ascending
  userCounts.sort((a, b) => a.count - b.count);

  return userCounts.length > 0 ? userCounts[0].userId : null;
}

/**
 * Maps an unprocessed lead payload to an Enquiry object using field_mapping config.
 */
export function extractMappedFields(payload: Record<string, any>, fieldMapping: Record<string, string>): Record<string, any> {
  const mapped: Record<string, any> = {};

  // Default fallback extractors if direct properties exist in payload
  if (payload.customer_name || payload.name || payload.full_name) {
    mapped.customer_name = payload.customer_name || payload.name || payload.full_name;
  }
  if (payload.phone || payload.phone_number || payload.mobile) {
    mapped.phone = payload.phone || payload.phone_number || payload.mobile;
  }
  if (payload.email) mapped.email = payload.email;
  if (payload.budget) mapped.budget = payload.budget;
  if (payload.notes || payload.comments) mapped.notes = payload.notes || payload.comments;
  if (payload.project_id || payload.project_interested_id) mapped.project_interested_id = payload.project_id || payload.project_interested_id;

  // Apply explicit field mapping definitions if configured
  if (fieldMapping && typeof fieldMapping === 'object') {
    Object.entries(fieldMapping).forEach(([enquiryField, payloadKey]) => {
      if (payload[payloadKey] !== undefined) {
        mapped[enquiryField] = payload[payloadKey];
      }
    });
  }

  return mapped;
}

/**
 * Process a single unprocessed_leads row into a real Enquiry record.
 */
export async function processUnprocessedLead(leadId: string, currentUserId?: string) {
  const supabase = getSupabaseAdmin();

  // 1. Fetch unprocessed lead
  const { data: lead, error: fetchErr } = await supabase
    .from('unprocessed_leads')
    .select('*')
    .eq('id', leadId)
    .single();

  if (fetchErr || !lead) {
    throw new Error('Unprocessed lead not found.');
  }

  if (lead.status === 'Processed') {
    throw new Error('This lead has already been processed.');
  }

  const payload = lead.payload || {};

  // 2. Fetch config for lead source
  const { data: config } = await supabase
    .from('lead_source_configs')
    .select('*')
    .eq('id', lead.source)
    .single();

  const fieldMapping = config?.field_mapping || {};
  const mappedFields = extractMappedFields(payload, fieldMapping);

  // 3. Determine lead assignment
  let assignedUser: string | null = null;
  if (config?.default_assignment_type === 'user' && config?.default_assignment_user_id) {
    assignedUser = config.default_assignment_user_id;
  } else {
    assignedUser = await getRoundRobinUser();
  }

  // 4. Check for duplicates
  let isDuplicate = false;
  let existingLeadInfo = null;

  if (mappedFields.phone) {
    const dup = await checkDuplicatePhone(mappedFields.phone);
    if (dup) {
      isDuplicate = true;
      existingLeadInfo = dup;
    }
  }

  // 5. Generate display ID
  const displayId = await generateEnquiryDisplayId();

  // 6. Construct enquiry payload
  const enquiryPayload = {
    ...mappedFields,
    customer_name: mappedFields.customer_name || 'Web Lead',
    source: lead.source || 'website',
    status: 'New',
    lead_id_display: displayId,
    assigned_to: assignedUser,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  };

  const { data: createdEnquiry, error: insErr } = await supabase
    .from('enquiries')
    .insert(enquiryPayload)
    .select()
    .single();

  if (insErr) {
    throw new Error(`Failed to create enquiry from lead: ${insErr.message}`);
  }

  // 7. Mark unprocessed lead as Processed
  await supabase
    .from('unprocessed_leads')
    .update({ status: 'Processed' })
    .eq('id', leadId);

  // 8. Write timeline event
  await supabase.from('timeline_events').insert({
    enquiry_id: createdEnquiry.id,
    type: 'created',
    title: 'Lead Ingested from Integration',
    description: `Lead ingested from ${lead.source || 'integration'} and assigned to user. Lead ID: ${displayId}.`,
    user_id: currentUserId || assignedUser || null,
  });

  return {
    enquiry: createdEnquiry,
    isDuplicate,
    existingLeadInfo,
    assignedUser,
  };
}
