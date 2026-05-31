/**
 * GET /api/admin/subscribers
 *
 * Returns the full newsletter subscriber list from persistent storage.
 * Admin-only — uses the standard requireAdmin middleware.
 */
import type { Request, Response } from 'express';
import { promises as fs } from 'node:fs';
import { requireAdmin } from '../../../admin-middleware.js';

const STORE_PATH = '/private/newsletter-subscribers.json';

interface Subscriber {
  email: string;
  subscribedAt: string;
}

async function readSubscribers(): Promise<Subscriber[]> {
  try {
    const raw = await fs.readFile(STORE_PATH, 'utf-8');
    return JSON.parse(raw) as Subscriber[];
  } catch {
    return [];
  }
}

export default async function handler(req: Request, res: Response) {
  const admin = await requireAdmin(req, res);
  if (!admin) return;

  try {
    const subs = await readSubscribers();
    // Return newest first
    const sorted = [...subs].sort(
      (a, b) => new Date(b.subscribedAt).getTime() - new Date(a.subscribedAt).getTime()
    );
    return res.json({ subscribers: sorted, total: sorted.length });
  } catch (err) {
    console.error('[admin/subscribers GET]', err);
    return res.status(500).json({ error: 'Failed to load subscribers.' });
  }
}
