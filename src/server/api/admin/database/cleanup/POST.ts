/**
 * POST /api/admin/database/cleanup
 *
 * Manually purges expired rows. Body: { target: 'expiredAudits' | 'expiredSessions' | 'all' }.
 * Admin-only. Returns counts of rows removed.
 *
 * Retention policy:
 *   - audit_results / site_audits: rows where expiresAt < NOW() are eligible
 *   - session: BetterAuth doesn't auto-purge expired sessions; this clears them
 */
import type { Request, Response } from 'express';
import { lt, isNotNull, and } from 'drizzle-orm';
import { db } from '../../../../db/client.js';
import { auditResults, siteAudits, session } from '../../../../db/schema.js';
import { requireAdmin } from '../../../../admin-middleware.js';

type Target = 'expiredAudits' | 'expiredSessions' | 'all';

function affected(result: unknown): number {
  if (result && typeof result === 'object' && 'affectedRows' in result) {
    return Number((result as { affectedRows: number }).affectedRows) || 0;
  }
  if (Array.isArray(result) && result[0] && typeof result[0] === 'object' && 'affectedRows' in result[0]) {
    return Number((result[0] as { affectedRows: number }).affectedRows) || 0;
  }
  return 0;
}

export default async function handler(req: Request, res: Response): Promise<void> {
  const admin = await requireAdmin(req, res);
  if (!admin) return;

  const body = req.body as { target?: Target };
  const target: Target = body.target ?? 'all';
  if (!['expiredAudits', 'expiredSessions', 'all'].includes(target)) {
    res.status(400).json({ error: 'Invalid target.' });
    return;
  }

  const now = new Date();
  const result = { auditResultsDeleted: 0, siteAuditsDeleted: 0, sessionsDeleted: 0 };

  try {
    if (target === 'expiredAudits' || target === 'all') {
      const r1 = await db.delete(auditResults)
        .where(and(isNotNull(auditResults.expiresAt), lt(auditResults.expiresAt, now)));
      result.auditResultsDeleted = affected(r1);

      const r2 = await db.delete(siteAudits)
        .where(and(isNotNull(siteAudits.expiresAt), lt(siteAudits.expiresAt, now)));
      result.siteAuditsDeleted = affected(r2);
    }

    if (target === 'expiredSessions' || target === 'all') {
      const r3 = await db.delete(session).where(lt(session.expiresAt, now));
      result.sessionsDeleted = affected(r3);
    }

    console.log(JSON.stringify({
      event: 'admin.database.cleanup',
      adminUserId: admin.userId,
      adminEmail: admin.email,
      target,
      ...result,
    }));

    res.json({ success: true, ...result, target, runAt: now.toISOString() });
  } catch (err) {
    console.error(JSON.stringify({
      event: 'admin.database.cleanup.error',
      error: err instanceof Error ? err.message : String(err),
    }));
    res.status(500).json({ error: 'Cleanup failed.' });
  }
}
