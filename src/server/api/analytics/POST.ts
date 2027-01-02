/**
 * POST /api/analytics
 * Accepts client-side event payloads and logs them server-side.
 * Extend this to write to a DB or forward to a third-party service.
 */
import type { Request, Response } from 'express';
import { recordAnalyticsEvent } from '../../analytics-store.js';
import { shouldSuppressAnalytics } from '../../../lib/private-routes.js';

export default async function handler(req: Request, res: Response) {
  try {
    const payload = req.body as Record<string, unknown>;
    // Defence in depth: the client already refuses to send events fired on a
    // report route, but a direct POST must not be able to write one either.
    // Report paths are access tokens, so the event is dropped before it is
    // logged or persisted rather than stored in a masked form.
    if (shouldSuppressAnalytics(typeof payload.page === 'string' ? payload.page : undefined)) {
      res.status(204).end();
      return;
    }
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
