/**
 * GET /api/unlock?reportId=...&token=...
 *
 * Server-side answer to "has this report been paid for?". The report page
 * asks this instead of trusting a localStorage flag.
 *
 * Unlocked when either:
 *   - a valid signed unlock token for this report is presented (guest checkout), or
 *   - the logged-in user owns a non-refunded order recorded against this report.
 */
import type { Request, Response } from 'express';
import { and, eq, ne } from 'drizzle-orm';
import { db } from '../../db/client.js';
import { orders } from '../../db/schema.js';
import { getCurrentUser } from '../../user-session.js';
import { verifyUnlockToken } from '../../lib/unlock-token.js';

export default async function handler(req: Request, res: Response): Promise<void> {
  const reportId = String(req.query.reportId ?? '').trim().slice(0, 128);
  const token = typeof req.query.token === 'string' ? req.query.token : '';
  if (!reportId) {
    res.status(400).json({ unlocked: false, error: 'reportId is required.' });
    return;
  }

  if (verifyUnlockToken(token, reportId)) {
    res.json({ unlocked: true, via: 'token' });
    return;
  }

  const user = await getCurrentUser(req);
  if (user) {
    try {
      const rows = await db!.select({ id: orders.id })
        .from(orders)
        .where(and(
          eq(orders.reportId, reportId),
          eq(orders.customerEmail, user.email.toLowerCase()),
          ne(orders.status, 'refunded'),
        ))
        .limit(1);
      if (rows.length > 0) {
        res.json({ unlocked: true, via: 'order' });
        return;
      }
    } catch (err) {
      console.error(JSON.stringify({ event: 'unlock.lookup.error', error: String(err) }));
    }
  }

  res.json({ unlocked: false });
}
