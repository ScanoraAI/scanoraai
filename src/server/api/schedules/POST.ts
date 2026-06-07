/**
 * POST /api/schedules
 * Creates a new scheduled audit for the authenticated user.
 * Body: { url: string, frequency: 'weekly' | 'monthly' }
 */
import type { Request, Response } from 'express';
import { eq, and } from 'drizzle-orm';
import { db } from '../../db/client.js';
import { scheduledAudits } from '../../db/schema.js';
import { requireUser } from '../../user-session.js';

function nextRunDate(frequency: 'weekly' | 'monthly'): Date {
  const d = new Date();
  if (frequency === 'weekly') {
    d.setDate(d.getDate() + 7);
  } else {
    d.setMonth(d.getMonth() + 1);
  }
  return d;
}

function isValidUrl(url: string): boolean {
  try {
    const u = new URL(url);
    return u.protocol === 'http:' || u.protocol === 'https:';
  } catch { return false; }
}

export default async function handler(req: Request, res: Response): Promise<void> {
  const u = await requireUser(req, res);
  if (!u) return;

  const { url, frequency } = req.body as { url?: string; frequency?: string };

  if (!url || !isValidUrl(url)) {
    res.status(400).json({ error: 'Invalid URL.' });
    return;
  }
  if (frequency !== 'weekly' && frequency !== 'monthly') {
    res.status(400).json({ error: 'frequency must be weekly or monthly.' });
    return;
  }

  try {
    const existing = await db
      .select({ id: scheduledAudits.id })
      .from(scheduledAudits)
      .where(and(
        eq(scheduledAudits.userId, u.userId),
        eq(scheduledAudits.url, url),
        eq(scheduledAudits.active, true),
      ))
      .limit(1);

    if (existing.length > 0) {
      res.status(409).json({ error: 'An active schedule already exists for this URL.' });
      return;
    }

    const activeCount = await db
      .select({ id: scheduledAudits.id })
      .from(scheduledAudits)
      .where(and(
        eq(scheduledAudits.userId, u.userId),
        eq(scheduledAudits.active, true),
      ));

    if (activeCount.length >= 5) {
      res.status(429).json({ error: 'Maximum of 5 active schedules per account.' });
      return;
    }

    await db.insert(scheduledAudits).values({
      userId:    u.userId,
      url:       url.trim(),
      frequency,
      active:    true,
      nextRunAt: nextRunDate(frequency),
    });

    res.status(201).json({ ok: true, message: `${frequency === 'weekly' ? 'Weekly' : 'Monthly'} audit scheduled for ${url}` });
  } catch (err) {
    console.error(JSON.stringify({ event: 'schedules.post.error', error: err instanceof Error ? err.message : String(err) }));
    res.status(500).json({ error: 'Failed to create schedule.' });
  }
}
