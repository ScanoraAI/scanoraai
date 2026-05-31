/**
 * GET /api/audit-diff?prev=<id>&curr=<id>
 *
 * Returns a structured diff between two saved audit reports — what was
 * resolved, what was introduced, severity changes, score deltas, and
 * coverage changes. Used by the profile page's audit history to show
 * users the receipt for fixes they applied between runs.
 *
 * Access model:
 *   Same as /api/report/:id — both reports are public-link-accessible
 *   (the share token IS the access token). We don't gate on ownership
 *   because the existing report endpoint doesn't either; diffing two
 *   already-public reports adds no new exposure surface.
 *
 * Rate limit: 60/min/IP, scoped separately from /api/report.
 *
 * Responses:
 *   200 { diff: AuditDiff, prevUrl, currUrl, prevScannedAt, currScannedAt }
 *   400 { error } — missing or malformed ID(s); URLs differ between runs
 *   404 { error } — one or both reports not found / expired
 *   429 { error, retryAfterSecs }
 */
import type { Request, Response } from 'express';
import { getAudit } from '../../audit-store.js';
import { checkRateLimit } from '../../lib/rate-limiter.js';
import { diffAuditReports } from '../../../lib/audit-diff.js';
import type { AuditReport } from '../../../lib/ai-engine.js';

const ID_RE = /^[A-Za-z0-9]{16}$/;

export default async function handler(req: Request, res: Response): Promise<void> {
  // ── Rate limit ───────────────────────────────────────────────────────
  const ip = (req.headers['x-forwarded-for'] as string)?.split(',')[0]?.trim()
    || req.socket.remoteAddress
    || 'unknown';
  const rl = checkRateLimit(ip, 60, 60_000, 'audit-diff');
  if (!rl.allowed) {
    res.setHeader('Retry-After', String(rl.retryAfterSecs));
    void res.status(429).json({
      error: 'Too many requests. Please slow down.',
      retryAfterSecs: rl.retryAfterSecs,
    });
    return;
  }

  // ── Input validation ─────────────────────────────────────────────────
  const prev = typeof req.query.prev === 'string' ? req.query.prev : '';
  const curr = typeof req.query.curr === 'string' ? req.query.curr : '';

  if (!prev || !curr) {
    void res.status(400).json({ error: 'Both `prev` and `curr` query parameters are required.' });
    return;
  }
  if (!ID_RE.test(prev) || !ID_RE.test(curr)) {
    void res.status(400).json({ error: 'Invalid report ID format.' });
    return;
  }
  if (prev === curr) {
    void res.status(400).json({ error: 'Cannot diff a report against itself.' });
    return;
  }

  // ── Load both reports in parallel ────────────────────────────────────
  const [prevRec, currRec] = await Promise.all([getAudit(prev), getAudit(curr)]);

  if (!prevRec || !currRec) {
    void res.status(404).json({
      error: 'One or both reports were not found. They may have expired or never existed.',
      missing: {
        prev: !prevRec,
        curr: !currRec,
      },
    });
    return;
  }

  // Diffs only make sense between runs of the same URL. Comparing two
  // unrelated audits would produce nonsense (every signal would look
  // resolved/introduced because the source URLs differ).
  const normalise = (u: string) => u.toLowerCase().replace(/\/$/, '');
  if (normalise(prevRec.url) !== normalise(currRec.url)) {
    void res.status(400).json({
      error: 'Reports are for different URLs and cannot be compared.',
      prevUrl: prevRec.url,
      currUrl: currRec.url,
    });
    return;
  }

  // The persisted reports were saved as JSON.stringify(report); getAudit()
  // already JSON.parse()d them. We trust the stored shape (the engine
  // produced it) and let the diff function tolerate older shapes via its
  // optional-chaining + fallback for `dataSources`.
  const prevReport = prevRec.report as AuditReport | null;
  const currReport = currRec.report as AuditReport | null;

  if (!prevReport || !currReport || typeof prevReport !== 'object' || typeof currReport !== 'object') {
    void res.status(404).json({
      error: 'Stored report data is unreadable. The audit may have been saved under an older schema.',
    });
    return;
  }

  let diff;
  try {
    diff = diffAuditReports(prevReport, currReport);
  } catch (err) {
    // diffAuditReports is pure and shouldn't throw on shape variance
    // (it falls back to defaults), but we never want a malformed cell to
    // 500 the request.
    void res.status(500).json({
      error: 'Failed to compute diff.',
      detail: err instanceof Error ? err.message : 'unknown',
    });
    return;
  }

  void res.status(200).json({
    diff,
    prev: { id: prevRec.id, url: prevRec.url, scannedAt: prevRec.scannedAt },
    curr: { id: currRec.id, url: currRec.url, scannedAt: currRec.scannedAt },
  });
}
