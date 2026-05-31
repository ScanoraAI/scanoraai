/**
 * GET /api/stats/audits
 *
 * Returns the total number of single-page audits ever run, used by the
 * homepage "Live audit counter" widget. No auth required — it's a public
 * vanity metric.
 *
 * Response: { total: number; updatedAt: string }
 *
 * Caching: result is cached in-process for 60 seconds so a burst of homepage
 * loads doesn't hammer the DB. The cache is module-level (survives across
 * requests within the same process lifetime).
 */
import type { Request, Response } from 'express';
import { sql } from 'drizzle-orm';
import { db } from '../../../db/client.js';
import { auditResults } from '../../../db/schema.js';

let cachedTotal: number | null = null;
let cacheExpiry = 0;
const CACHE_TTL_MS = 60_000; // 60 s

export default async function handler(_req: Request, res: Response): Promise<void> {
  try {
    const now = Date.now();
    if (cachedTotal !== null && now < cacheExpiry) {
      res.json({ total: cachedTotal, updatedAt: new Date(cacheExpiry - CACHE_TTL_MS).toISOString() });
      return;
    }

    const [row] = await db.select({ n: sql<number>`COUNT(*)` }).from(auditResults);
    const total = Number(row?.n ?? 0);

    cachedTotal = total;
    cacheExpiry = now + CACHE_TTL_MS;

    res.json({ total, updatedAt: new Date().toISOString() });
  } catch (err) {
    console.error(JSON.stringify({
      event: 'stats.audits.error',
      error: err instanceof Error ? err.message : String(err),
    }));
    // Graceful fallback — never let a DB error break the homepage
    res.json({ total: cachedTotal ?? 0, updatedAt: new Date().toISOString() });
  }
}
