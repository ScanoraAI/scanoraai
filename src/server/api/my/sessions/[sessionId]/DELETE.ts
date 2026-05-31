/**
 * DELETE /api/my/sessions/:sessionId
 *
 * Revokes one of the user's own sessions. Cannot revoke the current
 * session through this endpoint — use sign-out for that, otherwise
 * the UI ends up in a half-broken state.
 */
import type { Request, Response } from 'express';
import { and, eq } from 'drizzle-orm';
import { db } from '../../../../db/client.js';
import { session as sessionTable } from '../../../../db/schema.js';
import { requireUser } from '../../../../user-session.js';
import { getAuth } from '@/lib/auth/auth';
import { toWebRequest } from '@/lib/auth/express-adapter';

export default async function handler(req: Request, res: Response): Promise<void> {
  const u = await requireUser(req, res);
  if (!u) return;

  const rawId = req.params.sessionId;
  const sessionId = Array.isArray(rawId) ? rawId[0] : rawId;
  if (!sessionId || typeof sessionId !== 'string') {
    res.status(400).json({ error: 'sessionId is required.' });
    return;
  }

  // Refuse to revoke the current session (use /api/auth/sign-out instead)
  try {
    const auth = getAuth();
    const s = await auth.api.getSession({ headers: toWebRequest(req).headers });
    const currentId = (s?.session as { id?: string } | undefined)?.id;
    if (currentId === sessionId) {
      res.status(400).json({ error: 'Use sign-out to end the current session.' });
      return;
    }
  } catch { /* noop */ }

  try {
    const where = and(eq(sessionTable.id, sessionId), eq(sessionTable.userId, u.userId))!;
    const result = await db.delete(sessionTable).where(where);

    // mysql2 returns ResultSetHeader with affectedRows; drizzle wraps it
    const affected = (result as unknown as { affectedRows?: number }).affectedRows
      ?? (Array.isArray(result) ? (result[0] as { affectedRows?: number })?.affectedRows : 0)
      ?? 0;

    if (!affected) {
      res.status(404).json({ error: 'Session not found.' });
      return;
    }
    res.json({ success: true });
  } catch (err) {
    console.error(JSON.stringify({
      event: 'my.sessions.delete.error',
      error: err instanceof Error ? err.message : String(err),
    }));
    res.status(500).json({ error: 'Failed to revoke session.' });
  }
}
