/**
 * GET /api/my/sessions
 *
 * Returns the authenticated user's active sessions (devices currently
 * signed in). Includes IP, user-agent, created/expires timestamps, and
 * a flag for the current session so the UI can mark "this device".
 */
import type { Request, Response } from 'express';
import { eq, desc, gt } from 'drizzle-orm';
import { db } from '../../../db/client.js';
import { session as sessionTable } from '../../../db/schema.js';
import { requireUser } from '../../../user-session.js';
import { getAuth } from '@/lib/auth/auth';
import { toWebRequest } from '@/lib/auth/express-adapter';

interface UASummary { browser: string; os: string; device: string }

function summariseUA(ua: string | null): UASummary {
  if (!ua) return { browser: 'Unknown', os: 'Unknown', device: 'desktop' };
  const lower = ua.toLowerCase();

  let browser = 'Unknown';
  if (lower.includes('edg/'))       browser = 'Edge';
  else if (lower.includes('chrome/') && !lower.includes('chromium/')) browser = 'Chrome';
  else if (lower.includes('firefox/')) browser = 'Firefox';
  else if (lower.includes('safari/') && !lower.includes('chrome/')) browser = 'Safari';
  else if (lower.includes('opera') || lower.includes('opr/')) browser = 'Opera';

  let os = 'Unknown';
  if (lower.includes('windows nt'))   os = 'Windows';
  else if (lower.includes('mac os x') || lower.includes('macintosh')) os = 'macOS';
  else if (lower.includes('android')) os = 'Android';
  else if (lower.includes('iphone') || lower.includes('ipad') || lower.includes('ios')) os = 'iOS';
  else if (lower.includes('linux'))   os = 'Linux';

  const device = (lower.includes('mobile') || lower.includes('iphone') || lower.includes('android'))
    ? 'mobile' : (lower.includes('ipad') || lower.includes('tablet') ? 'tablet' : 'desktop');

  return { browser, os, device };
}

export default async function handler(req: Request, res: Response): Promise<void> {
  const u = await requireUser(req, res);
  if (!u) return;

  // Pull current session id from BetterAuth so we can flag "this device"
  let currentSessionId: string | null = null;
  try {
    const auth = getAuth();
    const s = await auth.api.getSession({ headers: toWebRequest(req).headers });
    currentSessionId = (s?.session as { id?: string } | undefined)?.id ?? null;
  } catch { /* noop */ }

  try {
    const now = new Date();
    const rows = await db.select({
      id:        sessionTable.id,
      ipAddress: sessionTable.ipAddress,
      userAgent: sessionTable.userAgent,
      expiresAt: sessionTable.expiresAt,
      createdAt: sessionTable.createdAt,
      updatedAt: sessionTable.updatedAt,
    })
      .from(sessionTable)
      .where(eq(sessionTable.userId, u.userId))
      .orderBy(desc(sessionTable.updatedAt));

    const enriched = rows
      .filter(r => new Date(r.expiresAt).getTime() > now.getTime())
      .map(r => ({
        id:        r.id,
        ipAddress: r.ipAddress,
        ua:        summariseUA(r.userAgent),
        userAgent: r.userAgent,
        createdAt: r.createdAt,
        updatedAt: r.updatedAt,
        expiresAt: r.expiresAt,
        current:   r.id === currentSessionId,
      }));

    res.json({ sessions: enriched, currentSessionId });
  } catch (err) {
    console.error(JSON.stringify({
      event: 'my.sessions.error',
      error: err instanceof Error ? err.message : String(err),
    }));
    res.status(500).json({ error: 'Failed to load sessions.' });
  }
}

// Re-export gt to avoid unused import warning if we tighten this later.
void gt;
