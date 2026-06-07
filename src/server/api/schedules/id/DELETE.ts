/**
 * DELETE /api/schedules/:id
 * Deactivates a scheduled audit owned by the authenticated user.
 */
import type { Request, Response } from 'express';
import { eq, and } from 'drizzle-orm';
import { db } from '../../../db/client.js';
import { scheduledAudits } from '../../../db/schema.js';
import { requireUser } from '../../../user-session.js';

export default async function handler(req: Request, res: Response): Promise<void> {
  const u = await requireUser(req, res);
  if (!u) return;

  const id = Number(req.params.id);
  if (!id || isNaN(id)) {
    res.status(400).json({ error: 'Invalid schedule ID.' });
    return;
  }

  try {
    await db
      .update(scheduledAudits)
      .set({ active: false })
      .where(and(
        eq(scheduledAudits.id, id),
        eq(scheduledAudits.userId, u.userId),
      ));

    res.json({ ok: true });
  } catch (err) {
    console.error(JSON.stringify({ event: 'schedules.delete.error', error: err instanceof Error ? err.message : String(err) }));
    res.status(500).json({ error: 'Failed to delete schedule.' });
  }
}
