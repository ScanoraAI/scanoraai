/**
 * POST /api/transparency/refresh
 *
 * Triggers a fresh self-audit of scanoraai.com and writes the result to
 * /shared-storage/public/assets/self-audit.json so the transparency page
 * shows real data.
 *
 * Protected by a shared secret (TRANSPARENCY_REFRESH_SECRET) so only the
 * cron job / admin can trigger it. If the secret is not configured, the
 * endpoint is disabled.
 *
 * Called by the startup scheduler in entry.ts every 7 days.
 */

import type { Request, Response } from 'express';
import fs from 'fs';
import path from 'path';
import { getSecret } from '#airo/secrets';

const SELF_AUDIT_PATH = '/shared-storage/public/assets/self-audit.json';

// Minimal subset of the PSI response we need for the transparency page
interface PsiScore {
  overall: number;
  performance: number;
  seo: number;
  ux: number;
  design: number;
}

async function runSelfAudit(): Promise<PsiScore> {
  const apiKey = getSecret('PAGESPEED_API_KEY');
  if (!apiKey) throw new Error('PAGESPEED_API_KEY not configured');

  const target = 'https://scanoraai.com';
  const url = `https://www.googleapis.com/pagespeedonline/v5/runPagespeed?url=${encodeURIComponent(target)}&strategy=mobile&key=${apiKey}`;

  const res = await fetch(url, { signal: AbortSignal.timeout(30_000) });
  if (!res.ok) throw new Error(`PSI returned ${res.status}`);

  const json = await res.json() as {
    lighthouseResult?: {
      categories?: {
        performance?: { score?: number };
        seo?: { score?: number };
        accessibility?: { score?: number };
        'best-practices'?: { score?: number };
      };
    };
  };

  const cats = json.lighthouseResult?.categories ?? {};
  const perf = Math.round((cats.performance?.score ?? 0) * 100);
  const seo  = Math.round((cats.seo?.score ?? 0) * 100);
  const a11y = Math.round((cats.accessibility?.score ?? 0) * 100);
  const bp   = Math.round((cats['best-practices']?.score ?? 0) * 100);

  // overall = weighted average matching our engine weights
  const overall = Math.round(perf * 0.35 + seo * 0.30 + a11y * 0.20 + bp * 0.15);

  return { overall, performance: perf, seo, ux: a11y, design: bp };
}

export default async function handler(req: Request, res: Response): Promise<void> {
  // Verify secret — if not set, endpoint is disabled
  const secret = getSecret('TRANSPARENCY_REFRESH_SECRET');
  if (!secret) {
    res.status(503).json({ error: 'Transparency refresh not configured (missing TRANSPARENCY_REFRESH_SECRET).' });
    return;
  }

  const provided = req.headers['x-refresh-secret'] ?? req.body?.secret;
  if (provided !== secret) {
    res.status(401).json({ error: 'Unauthorized.' });
    return;
  }

  try {
    const scores = await runSelfAudit();

    const data = {
      scannedAt: new Date().toISOString(),
      scores,
      unfixedIssues: [] as Array<{ title: string; reason: string; severity: 'Critical' | 'Medium' | 'Low' }>,
      metadata: {
        runCount: 1,
        scoreRange: `${scores.overall}`,
      },
    };

    // Read existing to preserve unfixedIssues if present
    try {
      if (fs.existsSync(SELF_AUDIT_PATH)) {
        const existing = JSON.parse(fs.readFileSync(SELF_AUDIT_PATH, 'utf-8')) as typeof data;
        data.unfixedIssues = existing.unfixedIssues ?? [];
        data.metadata.runCount = (existing.metadata?.runCount ?? 0) + 1;
      }
    } catch { /* use defaults */ }

    fs.mkdirSync(path.dirname(SELF_AUDIT_PATH), { recursive: true });
    fs.writeFileSync(SELF_AUDIT_PATH, JSON.stringify(data, null, 2), 'utf-8');

    res.json({ ok: true, scores, scannedAt: data.scannedAt });
  } catch (err) {
    console.error('transparency.refresh.error', err);
    res.status(500).json({ error: String(err) });
  }
}
