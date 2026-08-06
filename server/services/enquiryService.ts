import { Request } from 'express';
import { getSupabaseAdmin } from '../supabase';

export interface CreateEnquiryInput {
  customer_name: string;
  phone?: string;
  email?: string;
  source?: string;
  status?: string;
  project_interested_id?: string;
  budget?: string;
  assigned_to?: string;
  notes?: string;
  salutation?: string;
  first_name?: string;
  last_name?: string;
  alternate_phone?: string;
  whatsapp_same_as_mobile?: boolean;
  dob?: string;
  nationality?: string;
  country?: string;
  state?: string;
  city?: string;
  area?: string;
  address?: string;
  occupation?: string;
  organization?: string;
  position?: string;
  education?: string;
  annual_income?: string;
  unit_type?: string;
  purpose?: string;
  possession_timeline?: string;
  preferred_locations?: string[];
  parking?: string;
  funding_source?: string;
  bank_name?: string;
  first_question?: string;
  enquiry_type?: string;
  campaign_id?: string;
  channel_partner_id?: string;
  contact_type?: string;
  prospect_grade?: string;
  sales_point?: string;
  [key: string]: any;
}

/**
 * Generate human readable display ID like ENQ-2026-0001
 */
export async function generateEnquiryDisplayId(): Promise<string> {
  const supabase = getSupabaseAdmin();
  const year = new Date().getFullYear();
  const prefix = `ENQ-${year}-`;

  // Find max sequence for current year
  const { data, error } = await supabase
    .from('enquiries')
    .select('lead_id_display')
    .like('lead_id_display', `${prefix}%`)
    .order('lead_id_display', { ascending: false })
    .limit(1);

  let nextSeq = 1;
  if (!error && data && data.length > 0 && data[0].lead_id_display) {
    const parts = data[0].lead_id_display.split('-');
    if (parts.length === 3) {
      const parsedSeq = parseInt(parts[2], 10);
      if (!isNaN(parsedSeq)) {
        nextSeq = parsedSeq + 1;
      }
    }
  }

  const paddedSeq = String(nextSeq).padStart(4, '0');
  return `${prefix}${paddedSeq}`;
}

/**
 * Validate required fields against mandatory_field_config table
 */
export async function validateMandatoryFields(input: Record<string, any>): Promise<string[]> {
  const supabase = getSupabaseAdmin();
  const { data: configs, error } = await supabase
    .from('mandatory_field_config')
    .select('field_key, field_label, is_mandatory, is_enabled')
    .eq('is_mandatory', true);

  if (error || !configs) return [];

  const missing: string[] = [];
  for (const config of configs) {
    const key = config.field_key;
    const value = input[key];
    if (value === undefined || value === null || (typeof value === 'string' && value.trim() === '')) {
      missing.push(config.field_label || key);
    }
  }
  return missing;
}

/**
 * Check if phone number already exists in enquiries
 */
export async function checkDuplicatePhone(phone: string) {
  if (!phone) return null;
  const supabase = getSupabaseAdmin();
  const { data } = await supabase
    .from('enquiries')
    .select('id, customer_name, assigned_to, status, lead_id_display, phone')
    .eq('phone', phone.trim())
    .limit(1)
    .single();

  return data || null;
}
