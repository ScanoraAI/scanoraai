/**
 * GET /api/schedules
 * Returns the authenticated user's scheduled audits.
 */
import type { Request, Response } from 'express';
import { eq, desc } from 'drizzle-orm';
import { db } from '../../db/client.js';
import { scheduledAudits } from '../../db/schema.js';
import { requireUser } from '../../user-session.js';

export default async function handler(req: Request, res: Response): Promise<void> {
  const u = await requireUser(req, res);
  if (!u) return;

  try {
    const rows = await db
      .select()
      .from(scheduledAudits)
      .where(eq(scheduledAudits.userId, u.userId))
      .orderBy(desc(scheduledAudits.createdAt));

    res.json({ schedules: rows });
  } catch (err) {
    console.error(JSON.stringify({ event: 'schedules.get.error', error: err instanceof Error ? err.message : String(err) }));
    res.status(500).json({ error: 'Failed to load schedules.' });
  }
}
