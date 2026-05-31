/**
 * POST /api/auth/:action/:detail
 *
 * Two-segment BetterAuth actions like reset-password/<token>,
 * verify-email/<token>, callback/<provider>. Different abuse profile from
 * the single-segment routes:
 *   - OAuth callbacks (callback/google etc.) are rate-limited upstream by
 *     the OAuth provider — no extra limit needed and adding one risks
 *     bouncing legitimate sign-ins on slow networks.
 *   - reset-password/<token> and verify-email/<token> CAN be brute-forced
 *     if the token space is small. Rate-limit per IP at 10/min/action.
 */
import type { Request, Response } from 'express';
import { authHandler } from '@/server/auth-middleware';
import { checkRateLimit } from '../../../../lib/rate-limiter.js';

const RATE_LIMITED_ACTIONS = new Set(['reset-password', 'verify-email', 'forget-password']);

export default async function handler(req: Request, res: Response) {
  const action = (req.params as { action?: string }).action ?? 'unknown';

  if (RATE_LIMITED_ACTIONS.has(action)) {
    const ip = (req.headers['x-forwarded-for'] as string)?.split(',')[0]?.trim()
      || req.socket.remoteAddress
      || 'unknown';
    const safeAction = action.replace(/[^a-z0-9-]/gi, '').slice(0, 32) || 'unknown';
    const rl = checkRateLimit(ip, 10, 60_000, `auth-${safeAction}`);
    if (!rl.allowed) {
      res.setHeader('Retry-After', String(rl.retryAfterSecs));
      res.status(429).json({
        error: 'Too many requests. Please wait a moment and try again.',
        retryAfterSecs: rl.retryAfterSecs,
      });
      return;
    }
  }

  await authHandler(req, res);
}
