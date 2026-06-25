/**
 * GET /api/my/audits
 *
 * Returns the authenticated user's audit history (single-page audits +
 * multi-page site audits), newest first. Lightweight: only metadata,
 * never the full report blob.
 *
 * Query params:
 *   ?limit=20  (default 20, max 100)
 *   ?offset=0  (default 0)
 */
import type { Request, Response } from 'express';
import { eq, desc, sql } from 'drizzle-orm';
import { db } from '../../../db/client.js';
import { auditResults, siteAudits } from '../../../db/schema.js';
import { requireUser } from '../../../user-session.js';

export default async function handler(req: Request, res: Response): Promise<void> {
  const u = await requireUser(req, res);
  if (!u) return;

  const limit  = Math.min(100, Math.max(1, Number(req.query.limit)  || 20));
  const offset =            Math.max(0, Number(req.query.offset) || 0);

  try {
    const [singleRows, siteRows, [singleCount], [siteCount]] = await Promise.all([
      db.select({
        id:           auditResults.id,
        url:          auditResults.url,
        overallScore: auditResults.overallScore,
        scannedAt:    auditResults.scannedAt,
        expiresAt:    auditResults.expiresAt,
        reportJson:   auditResults.reportJson,
      })
        .from(auditResults)
        .where(eq(auditResults.userId, u.userId))
        .orderBy(desc(auditResults.scannedAt))
        .limit(limit)
        .offset(offset),

      db.select({
        id:           siteAudits.id,
        rootUrl:      siteAudits.rootUrl,
        pagesAudited: siteAudits.pagesAudited,
        scannedAt:    siteAudits.scannedAt,
        expiresAt:    siteAudits.expiresAt,
      })
        .from(siteAudits)
        .where(eq(siteAudits.userId, u.userId))
        .orderBy(desc(siteAudits.scannedAt))
        .limit(limit)
        .offset(offset),

      db.select({ n: sql<number>`COUNT(*)` })
        .from(auditResults)
        .where(eq(auditResults.userId, u.userId)),

      db.select({ n: sql<number>`COUNT(*)` })
        .from(siteAudits)
        .where(eq(siteAudits.userId, u.userId)),
    ]);

    const single = singleRows.map(r => {
      let scores = { seo: 0, performance: 0, ux: 0, design: 0 };
      let reachable = true;
      try {
        const rj = JSON.parse(r.reportJson) as {
          scores?: { seo?: number; performance?: number; ux?: number; design?: number };
          reachable?: boolean;
        };
        if (rj.scores) {
          scores = {
            seo:         rj.scores.seo         ?? 0,
            performance: rj.scores.performance ?? 0,
            ux:          rj.scores.ux          ?? 0,
            design:      rj.scores.design      ?? 0,
          };
        }
        if (rj.reachable !== undefined) reachable = rj.reachable;
      } catch { /* malformed JSON — leave defaults */ }
      return {
        kind:         'single' as const,
        id:           r.id,
        url:          r.url,
        overallScore: r.overallScore,
        scannedAt:    r.scannedAt,
        expiresAt:    r.expiresAt,
        reportUrl:    `/report/${r.id}`,
        scores,
        reachable,
      };
    });
    const site = siteRows.map(r => ({
      kind:         'site' as const,
      id:           r.id,
      url:          r.rootUrl,
      pagesAudited: r.pagesAudited,
      scannedAt:    r.scannedAt,
      expiresAt:    r.expiresAt,
      reportUrl:    `/site-audit?id=${r.id}`,
    }));

    // Merge by scannedAt desc, slice to limit
    const merged = [...single, ...site]
      .sort((a, b) => new Date(b.scannedAt).getTime() - new Date(a.scannedAt).getTime())
      .slice(0, limit);

    res.json({
      audits: merged,
      total: {
        single: Number(singleCount?.n ?? 0),
        site:   Number(siteCount?.n   ?? 0),
        all:    Number(singleCount?.n ?? 0) + Number(siteCount?.n ?? 0),
      },
      page: { limit, offset },
    });
  } catch (err) {
    console.error(JSON.stringify({
      event: 'my.audits.error',
      error: err instanceof Error ? err.message : String(err),
    }));
    res.status(500).json({ error: 'Failed to load your audit history.' });
  }
}
