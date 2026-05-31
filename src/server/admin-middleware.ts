/**
 * Admin session guard for /api/admin/* routes.
 * Returns the authenticated admin user or sends 401/403 and returns null.
 */
import type { Request, Response } from 'express';
import { getAuth } from '@/lib/auth/auth';
import { toWebRequest } from '@/lib/auth/express-adapter';

export interface AdminUser {
  userId: string;
  email: string;
  isAdmin: boolean;
}

export async function requireAdmin(req: Request, res: Response): Promise<AdminUser | null> {
  try {
    const auth = getAuth();
    const session = await auth.api.getSession({ headers: toWebRequest(req).headers });

    if (!session?.user) {
      res.status(401).json({ error: 'Authentication required.' });
      return null;
    }

    const user = session.user as { id: string; email: string; isAdmin?: boolean };

    if (!user.isAdmin) {
      res.status(403).json({ error: 'Admin access required.' });
      return null;
    }

    return { userId: user.id, email: user.email, isAdmin: true };
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    console.error(JSON.stringify({ event: 'admin.auth.error', error: msg }));
    res.status(500).json({ error: 'Authentication check failed.' });
    return null;
  }
}
