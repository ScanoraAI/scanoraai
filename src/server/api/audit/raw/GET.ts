import type { Request, Response } from 'express';
import { getJob } from '../POST.js';

/**
 * GET /api/audit/:id/raw
 *
 * Returns the full raw PageSpeed Insights / Lighthouse JSON response
 * for a completed audit job. Used by the "View Raw Lighthouse JSON" button.
 *
 * Responses:
 *   200 { jobId, url, scannedAt, serverLocation, lighthouseJson: {...} }
 *   202 { status: 'pending' }   — job still running
 *   404 { error: '...' }        — job not found / expired
 *   422 { error: '...' }        — job errored
 */
export default function handler(req: Request, res: Response): void {
  const { id } = req.params as { id: string };

  if (!id) {
    void res.status(400).json({ error: 'Job ID required.' });
    return;
  }

  const job = getJob(id);

  if (!job) {
    void res.status(404).json({ error: 'Job not found. It may have expired — please start a new audit.' });
    return;
  }

  if (job.status === 'pending') {
    void res.status(202).json({ status: 'pending', message: 'Audit still running — try again shortly.' });
    return;
  }

  if (job.status === 'error') {
    void res.status(422).json({ status: 'error', error: job.error ?? 'Audit failed.' });
    return;
  }

  const report = job.result as { url?: string } | undefined;

  void res.status(200).json({
    jobId: job.id,
    url: report?.url ?? null,
    scannedAt: job.scannedAt ?? null,
    serverLocation: job.serverLocation ?? null,
    dataSource: 'Google PageSpeed Insights API v5 (Lighthouse)',
    apiEndpoint: 'https://www.googleapis.com/pagespeedonline/v5/runPagespeed',
    strategy: 'desktop',
    note: 'This is the verbatim response from the Google PageSpeed Insights API. Lab data may differ slightly from real-user field data (CrUX).',
    lighthouseJson: job.rawLighthouseJson ?? null,
  });
}
