/**
 * GET /api/transparency
 *
 * Returns the most recent self-audit of scanoraai.com.
 * Data is stored in persistent storage and refreshed every 7 days by a background job.
 * If no data exists yet, returns a placeholder indicating the first audit is pending.
 *
 * The read/resolve logic lives in ../../lib/self-audit-data so the SSR render
 * path (entry-server) and this endpoint can never disagree about what the
 * last-good self-audit is.
 */

import type { Request, Response } from 'express';
import { resolveSelfAuditFromDisk } from '../../lib/self-audit-data';

export default function handler(_req: Request, res: Response): void {
  // Self-audit data changes at most weekly — cache aggressively at CDN/browser level.
  res.setHeader('Cache-Control', 'public, max-age=3600, stale-while-revalidate=86400');

  // resolveSelfAuditFromDisk never throws — it returns the pending default on
  // any read/parse error, and surfaces all-zero/no-run data as pending rather
  // than as "we scored 0 across the board".
  const data = resolveSelfAuditFromDisk();

  // ─── Response freshness timestamp ────────────────────────────────────────
  // Distinct from `scannedAt` (when the underlying audit ran): `generated_at`
  // is the ISO timestamp of THIS response, so a caller can verify they're
  // seeing live data and not a cached/stale copy.
  const generated_at = new Date().toISOString();
  res.json({ ...data, generated_at });
}
