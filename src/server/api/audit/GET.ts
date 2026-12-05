import type { Request, Response } from 'express';
import { getJob } from './POST.js';
import { getAudit } from '../../audit-store.js';

/**
 * GET /api/audit/:id
 *
 * Poll for the status of an async audit job.
 *
 * Responses:
 *   202 { status: 'pending' }           — still running, poll again
 *   200 { status: 'done', result: ... } — complete, result is the AuditReport
 *   422 { status: 'error', error: ... } — audit failed (bad URL, DNS fail, etc.)
 *   404 { error: 'Job not found' }      — unknown or expired job ID
 */
export default async function handler(req: Request, res: Response): Promise<void> {
  const { id } = req.params as { id: string };

  if (!id) {
    void res.status(400).json({ error: 'Job ID required.' });
    return;
  }

  const job = getJob(id);

  if (!job) {
    // Fallback to persisted audit store in case a report ID was polled after restart
    const saved = await getAudit(id).catch(() => null);
    if (saved) {
      void res.status(200).json({
        status: 'done',
        result: saved.report,
        scannedAt: saved.createdAt,
      });
      return;
    }
    void res.status(404).json({ error: 'Job not found. It may have expired — please start a new audit.' });
    return;
  }

  if (job.status === 'pending') {
    void res.status(202).json({ status: 'pending' });
    return;
  }

  if (job.status === 'error') {
    void res.status(422).json({ status: 'error', error: job.error ?? 'Audit failed. Please try again.' });
    return;
  }

  // done — include scan metadata alongside the report
  void res.status(200).json({
    status: 'done',
    result: job.result,
    scannedAt: job.scannedAt,
    serverLocation: job.serverLocation,
  });
}
