import { createClient } from '@supabase/supabase-js';
import { Request } from 'express';

let isKeyValid = true;

export const markSupabaseKeyInvalid = () => {
  isKeyValid = false;
};

export const isSupabaseConfigured = (): boolean => {
  if (!isKeyValid) return false;

  const supabaseUrl = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_ANON_KEY;

  if (!supabaseUrl || !key) return false;

  const lowerUrl = supabaseUrl.toLowerCase();
  const lowerKey = key.toLowerCase();

  if (
    lowerUrl.includes('your-project.supabase.co') ||
    lowerUrl.includes('example.com') ||
    lowerUrl.includes('localhost') ||
    lowerKey.includes('your-anon-key') ||
    lowerKey.includes('your-service-role-key') ||
    lowerKey.includes('placeholder') ||
    lowerKey.includes('dummy') ||
    lowerKey.includes('invalid') ||
    lowerKey === 'sbp_dummy'
  ) {
    return false;
  }

  return true;
};

export const getSupabaseAdmin = () => {
  const supabaseUrl = process.env.SUPABASE_URL;
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_ANON_KEY;

  if (!supabaseUrl || !serviceRoleKey) {
    throw new Error('Missing SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY environment variables.');
  }

  return createClient(supabaseUrl, serviceRoleKey, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
    },
  });
};

export const getSupabaseUserClient = (req: Request) => {
  const supabaseUrl = process.env.SUPABASE_URL;
  const anonKey = process.env.SUPABASE_ANON_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!supabaseUrl || !anonKey) {
    throw new Error('Missing SUPABASE_URL or SUPABASE_ANON_KEY environment variables.');
  }

  const token = req.supabaseToken || req.headers.authorization?.split(' ')[1];

  return createClient(supabaseUrl, anonKey, {
    global: {
      headers: {
        Authorization: token ? `Bearer ${token}` : '',
      },
    },
    auth: {
      persistSession: false,
      autoRefreshToken: false,
    },
  });
};

