import type { Request, Response } from 'express';
import { promises as fs } from 'node:fs';
import path from 'node:path';

/**
 * POST /api/notify-when-done
 *
 * Captures email + jobId + url so we can email a user the report when
 * their audit finishes. Best-effort lead-capture for long audits.
 *
 * Body: { email: string; jobId?: string; url?: string }
 * 200: { ok: true }
 * 400: { error: 'invalid' }
 */

const STORE_DIR = '/private/scanora';
const STORE_FILE = path.join(STORE_DIR, 'notify-queue.jsonl');

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export default async function handler(req: Request, res: Response) {
  try {
    const body = (req.body ?? {}) as { email?: unknown; jobId?: unknown; url?: unknown };
    const email = typeof body.email === 'string' ? body.email.trim() : '';
    if (!EMAIL_RE.test(email) || email.length > 200) {
      return res.status(400).json({ error: 'invalid' });
    }
    const jobId = typeof body.jobId === 'string' ? body.jobId.slice(0, 80) : null;
    const url = typeof body.url === 'string' ? body.url.slice(0, 500) : null;

    await fs.mkdir(STORE_DIR, { recursive: true });
    const line = JSON.stringify({
      email,
      jobId,
      url,
      ts: new Date().toISOString(),
      ip: (req.headers['x-forwarded-for'] as string | undefined)?.split(',')[0]?.trim() ?? req.ip ?? null,
      ua: (req.headers['user-agent'] ?? '').toString().slice(0, 200),
    }) + '\n';
    await fs.appendFile(STORE_FILE, line, 'utf8');

    return res.json({ ok: true });
  } catch (err) {
    return res.status(500).json({ error: 'failed', message: String(err) });
  }
}
