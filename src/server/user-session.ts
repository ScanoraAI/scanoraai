/**
 * Customer session helpers for /api/* routes (non-admin).
 *
 * - getCurrentUser  → returns the user (or null) without sending a response.
 *                     Use during best-effort flows (e.g. verify-payment) where
 *                     auth is *nice to have* but not required.
 * - requireUser     → returns the user OR sends 401 and returns null. Use on
 *                     routes that must be logged in (e.g. /api/my/orders).
 *
 * NOTE: Admin auth lives in admin-middleware.ts; this file is for the
 * customer-facing portal. The pre-existing auth-middleware.ts owns the
 * BetterAuth catch-all handler and must not be modified for these helpers.
 */
import type { Request, Response } from 'express';
import { getAuth } from '@/lib/auth/auth';
import { toWebRequest } from '@/lib/auth/express-adapter';

export interface CurrentUser {
  userId: string;
  email: string;
  isAdmin: boolean;
}

export async function getCurrentUser(req: Request): Promise<CurrentUser | null> {
  try {
    const auth = getAuth();
    const session = await auth.api.getSession({ headers: toWebRequest(req).headers });
    if (!session?.user) return null;
    const u = session.user as { id: string; email: string; isAdmin?: boolean };
    return { userId: u.id, email: u.email, isAdmin: Boolean(u.isAdmin) };
  } catch {
    return null;
  }
}

export async function requireUser(req: Request, res: Response): Promise<CurrentUser | null> {
  const user = await getCurrentUser(req);
  if (!user) {
    res.status(401).json({ error: 'Authentication required.' });
    return null;
  }
  return user;
}
