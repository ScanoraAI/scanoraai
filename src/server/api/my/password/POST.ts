/**
 * POST /api/my/password
 * Change the authenticated user's password. Verifies current password.
 * Delegates to BetterAuth's changePassword API.
 */
import type { Request, Response } from 'express';
import { getAuth } from '@/lib/auth/auth.js';
import { toWebRequest } from '@/lib/auth/express-adapter.js';
import { requireUser } from '../../../user-session.js';

export default async function handler(req: Request, res: Response): Promise<void> {
  const user = await requireUser(req, res);
  if (!user) return;

  const { currentPassword, newPassword } = req.body as {
    currentPassword: string; newPassword: string;
  };

  if (!currentPassword || !newPassword) {
    res.status(400).json({ error: 'Current and new passwords are required.' });
    return;
  }
  if (newPassword.length < 8) {
    res.status(400).json({ error: 'New password must be at least 8 characters.' });
    return;
  }
  if (newPassword === currentPassword) {
    res.status(400).json({ error: 'New password must be different from your current password.' });
    return;
  }

  try {
    const auth = getAuth();
    const webReq = toWebRequest(req);
    await auth.api.changePassword({
      headers: webReq.headers,
      body: { currentPassword, newPassword, revokeOtherSessions: true },
    });
    res.json({ success: true });
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    // BetterAuth returns generic errors — check for known patterns
    if (/incorrect|invalid.*password|wrong/i.test(msg)) {
      res.status(400).json({ error: 'Current password is incorrect.' });
      return;
    }
    console.error(JSON.stringify({ event: 'password.change.error', error: msg }));
    res.status(500).json({ error: 'Failed to change password. Please try again.' });
  }
}
