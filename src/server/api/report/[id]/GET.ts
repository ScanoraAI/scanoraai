import type { Request, Response } from 'express';
import { getAudit } from '../../../audit-store.js';
import { checkRateLimit } from '../../../lib/rate-limiter.js';

/**
 * GET /api/report/:id
 *
 * Public endpoint — anyone with the link can view the report. This is by
 * design: the share link IS the access token. To make a report private,
 * a user would need to delete it (a future feature).
 *
 * Rate limiting
 * -------------
 * The 16-char base62 ID space is roughly 7×10²⁸, so brute-force enumeration
 * is astronomically unlikely. But a misbehaving scraper hitting valid IDs
 * (e.g. someone scraping every link they find on a competitor's blog) can
 * still hammer the DB. We cap at 60 requests per IP per minute, scoped
 * separately from /api/scan so legitimate use of either endpoint doesn't
 * consume the other's quota.
 *
 * 60/min is generous enough that a person clicking through their own
 * report (which makes ~1-3 requests in total) won't notice; tight enough
 * to make industrial-scale scraping uneconomical.
 *
 * Responses:
 *   200 { id, url, report, scannedAt, expiresAt, ... } — full audit
 *   400 { error: '...' } — invalid ID
 *   404 { error: '...' } — not found or expired
 *   429 { error: 'Too many requests', retryAfterSecs }
 */
export default async function handler(req: Request, res: Response): Promise<void> {
  // ── Rate limit: 60 requests per minute per IP, scoped to this endpoint.
  const ip = (req.headers['x-forwarded-for'] as string)?.split(',')[0]?.trim()
    || req.socket.remoteAddress
    || 'unknown';
  const rl = checkRateLimit(ip, 60, 60_000, 'report-get');
  if (!rl.allowed) {
    res.setHeader('Retry-After', String(rl.retryAfterSecs));
    void res.status(429).json({
      error: 'Too many requests. Please slow down.',
      retryAfterSecs: rl.retryAfterSecs,
    });
    return;
  }

  const { id } = req.params as { id: string };

  // ID format: 16 chars from our base62-ish alphabet. Reject anything else
  // before hitting the DB to avoid wasted queries.
  if (!id || typeof id !== 'string' || id.length !== 16 || !/^[A-Za-z0-9]+$/.test(id)) {
    void res.status(400).json({ error: 'Invalid report ID.' });
    return;
  }

  const record = await getAudit(id);

  if (!record) {
    void res.status(404).json({
      error: 'Report not found. It may have expired or never existed.',
      hint: 'Free audit reports are kept for 90 days. Run a new audit to get a fresh report.',
    });
    return;
  }

  // Strip the userId — it's not relevant to the public viewer and could
  // leak info about who ran the audit. Everything else is fine to expose.
  void res.status(200).json({
    id: record.id,
    url: record.url,
    report: record.report,
    rawPsiResponse: record.rawPsiResponse,
    overallScore: record.overallScore,
    scannedAt: record.scannedAt,
    expiresAt: record.expiresAt,
    createdAt: record.createdAt,
  });
}
