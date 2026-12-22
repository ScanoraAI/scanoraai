/**
 * POST /api/analytics
 * Accepts client-side event payloads and logs them server-side.
 * Extend this to write to a DB or forward to a third-party service.
 */
import type { Request, Response } from 'express';
import { recordAnalyticsEvent } from '../../analytics-store.js';

export default async function handler(req: Request, res: Response) {
  try {
    const payload = req.body as Record<string, unknown>;
    // Sanitise — only log safe fields
    const safe = {
      event: String(payload.event ?? 'unknown').slice(0, 64),
      page: String(payload.page ?? '').slice(0, 256),
      label: String(payload.label ?? '').slice(0, 128),
      value: payload.value !== undefined ? String(payload.value).slice(0, 256) : undefined,
      session: String(payload.session ?? '').slice(0, 64),
      timestamp: typeof payload.timestamp === 'number' ? payload.timestamp : Date.now(),
    };
    // Log to stdout — visible in server logs / future DB integration point
    console.log('[analytics]', JSON.stringify(safe));
    // Persist for funnel counts; failure must never break the client.
    recordAnalyticsEvent(safe).catch(() => {});
    res.status(204).end();
  } catch {
    res.status(204).end(); // Always 204 — never expose errors to client
  }
}
