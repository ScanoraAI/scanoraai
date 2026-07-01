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
import { execSync } from 'child_process';
import { getSecret } from '@/lib/secrets';
import { runSinglePageAudit } from '../../audit/runner.js';
import { engineConfig } from '@/lib/engine-config';

const SELF_AUDIT_PATH = '/shared-storage/public/assets/self-audit.json';

export default async function handler(req: Request, res: Response): Promise<void> {
  // Verify secret — if not set, endpoint is disabled
  const secret = getSecret('TRANSPARENCY_REFRESH_SECRET');
  if (!secret) {
    res.status(503).json({ error: 'Transparency refresh not configured.' });
    return;
  }

  const provided = req.headers['x-refresh-secret'] ?? req.body?.secret;
  if (provided !== secret) {
    res.status(401).json({ error: 'Unauthorized.' });
    return;
  }

  try {
    // 1. Run the full real engine against scanoraai.com
    const report = await runSinglePageAudit('https://scanoraai.com');

    // 2. Extract Git SHA
    let gitSha = 'unknown';
    try {
      gitSha = execSync('git rev-parse --short HEAD').toString().trim();
    } catch {
      /* ignore if not in git repo */
    }

    const scores = {
      overall: report.score,
      performance: report.performanceScore,
      seo: report.seoScore,
      ux: report.accessibilityScore,
      design: report.bestPracticesScore, // mapped to design/BP
    };

    const newRun = {
      scannedAt: new Date().toISOString(),
      engineVersion: engineConfig.version,
      gitSha,
      scores,
      unfixedIssues: report.signals.map(s => ({
        title: s.ruleId,
        reason: s.description,
        severity: s.penalty >= 10 ? 'Critical' : (s.penalty >= 5 ? 'Medium' : 'Low')
      })) as Array<{ title: string; reason: string; severity: 'Critical' | 'Medium' | 'Low' }>,
      cwv: {
        lcpMs: report.coreWebVitals?.lcpMs,
        clsScore: report.coreWebVitals?.clsScore,
        inpMs: report.coreWebVitals?.inpMs,
      }
    };

    const data = {
      ...newRun,
      metadata: {
        runCount: 1,
        scoreRange: `${scores.overall}`,
      },
      history: [] as Array<typeof scores & { scannedAt: string; engineVersion: string }>,
    };

    // 3. Read existing to preserve history and runCount
    try {
      if (fs.existsSync(SELF_AUDIT_PATH)) {
        const existing = JSON.parse(fs.readFileSync(SELF_AUDIT_PATH, 'utf-8'));
        data.metadata.runCount = (existing.metadata?.runCount ?? 0) + 1;
        
        // Append previous run to history (capped at 52 entries = 1 year weekly)
        const prevHistory = existing.history ?? [];
        if (existing.scannedAt && existing.scores) {
          prevHistory.unshift({
            scannedAt: existing.scannedAt,
            engineVersion: existing.engineVersion ?? '10.0',
            ...existing.scores
          });
        }
        data.history = prevHistory.slice(0, 52);
      }
    } catch { /* use defaults */ }

    fs.mkdirSync(path.dirname(SELF_AUDIT_PATH), { recursive: true });
    fs.writeFileSync(SELF_AUDIT_PATH, JSON.stringify(data, null, 2), 'utf-8');
    
    // 4. Save the full audit report for /self-audit page
    const FULL_AUDIT_PATH = '/shared-storage/public/assets/self-audit-full.json';
    fs.writeFileSync(FULL_AUDIT_PATH, JSON.stringify(report, null, 2), 'utf-8');

    res.json({ ok: true, scores, scannedAt: data.scannedAt });
  } catch (err) {
    console.error('transparency.refresh.error', err);
    res.status(500).json({ error: String(err) });
  }
}
