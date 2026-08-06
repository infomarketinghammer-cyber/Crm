import { Request, Response, NextFunction } from 'express';
import { createClient } from '@supabase/supabase-js';

// Extend Express Request interface to include user
export interface AuthenticatedUser {
  id: string;
  authId: string;
  email: string;
  name: string;
  role: 'Admin' | 'Sales Manager' | 'Sales Executive' | 'Telecaller';
  team?: string;
  status?: string;
}

declare global {
  namespace Express {
    interface Request {
      user?: AuthenticatedUser;
      supabaseToken?: string;
    }
  }
}

// Lazy-initialized Supabase Client using env vars
const getSupabaseClient = () => {
  const supabaseUrl = process.env.SUPABASE_URL;
  const supabaseAnonKey = process.env.SUPABASE_ANON_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!supabaseUrl || !supabaseAnonKey) {
    throw new Error('Missing SUPABASE_URL or SUPABASE_ANON_KEY environment variables.');
  }

  return createClient(supabaseUrl, supabaseAnonKey);
};

/**
 * authMiddleware: Verifies Supabase Bearer JWT token on every API request.
 * Fetches user profile from public.users and attaches req.user = { id, authId, email, name, role, team }.
 * Returns 401 Unauthorized if token is missing, invalid, or expired.
 */
export const authMiddleware = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      res.status(401).json({
        error: 'Unauthorized',
        message: 'Missing or malformed Authorization header. Expected Bearer token.'
      });
      return;
    }

    const token = authHeader.split(' ')[1];
    req.supabaseToken = token;

    const supabase = getSupabaseClient();

    // Verify token with Supabase Auth
    const { data: { user }, error: authError } = await supabase.auth.getUser(token);

    if (authError || !user) {
      res.status(401).json({
        error: 'Unauthorized',
        message: authError?.message || 'Invalid or expired access token.'
      });
      return;
    }

    // Fetch corresponding public.users record
    const { data: appUser, error: userError } = await supabase
      .from('users')
      .select('id, name, email, role, team, status')
      .eq('auth_id', user.id)
      .single();

    if (userError || !appUser) {
      res.status(401).json({
        error: 'Unauthorized',
        message: 'User profile not found in application database.'
      });
      return;
    }

    if (appUser.status === 'Inactive') {
      res.status(403).json({
        error: 'Forbidden',
        message: 'Account is inactive. Please contact system administrator.'
      });
      return;
    }

    // Attach user information to request
    req.user = {
      id: appUser.id,
      authId: user.id,
      email: appUser.email || user.email || '',
      name: appUser.name,
      role: appUser.role,
      team: appUser.team,
      status: appUser.status
    };

    next();
  } catch (error: any) {
    console.error('Auth middleware error:', error);
    res.status(500).json({
      error: 'Internal Server Error',
      message: 'Authentication verification failed.'
    });
  }
};

/**
 * Helper middleware factory: Enforces specific roles for API endpoints.
 * E.g.: router.delete('/enquiries/:id', requireRole(['Admin', 'Sales Manager']), deleteHandler)
 */
export const requireRole = (allowedRoles: ('Admin' | 'Sales Manager' | 'Sales Executive' | 'Telecaller')[]) => {
  return (req: Request, res: Response, next: NextFunction): void => {
    if (!req.user) {
      res.status(401).json({ error: 'Unauthorized', message: 'User authentication required.' });
      return;
    }

    if (!allowedRoles.includes(req.user.role)) {
      res.status(403).json({
        error: 'Forbidden',
        message: `Role '${req.user.role}' is not authorized to perform this operation.`
      });
      return;
    }

    next();
  };
};
