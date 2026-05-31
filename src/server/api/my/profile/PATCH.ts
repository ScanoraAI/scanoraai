/**
 * PATCH /api/my/profile
 *
 * Updates editable fields on the authenticated user's account.
 * Currently allows: name. Email is intentionally NOT editable here — it is
 * the BetterAuth identity key and changing it requires re-verification.
 */
import type { Request, Response } from 'express';
import { eq } from 'drizzle-orm';
import { db } from '../../../db/client.js';
import { user as userTable } from '../../../db/schema.js';
import { requireUser } from '../../../user-session.js';

export default async function handler(req: Request, res: Response): Promise<void> {
  const u = await requireUser(req, res);
  if (!u) return;

  try {
    const body = (req.body ?? {}) as { name?: unknown };
    const rawName = typeof body.name === 'string' ? body.name.trim() : '';

    if (!rawName) {
      res.status(400).json({ error: 'Name is required.' });
      return;
    }
    if (rawName.length > 120) {
      res.status(400).json({ error: 'Name must be 120 characters or fewer.' });
      return;
    }
    // Reasonable safety: strip control chars
    const name = rawName.replace(/[\u0000-\u001f\u007f]/g, '');

    await db!.update(userTable)
      .set({ name, updatedAt: new Date() })
      .where(eq(userTable.id, u.userId));

    res.json({ ok: true, profile: { name } });
  } catch (err) {
    console.error(JSON.stringify({
      event: 'my.profile.patch.error',
      error: err instanceof Error ? err.message : String(err),
    }));
    res.status(500).json({ error: 'Failed to update your profile.' });
  }
}
