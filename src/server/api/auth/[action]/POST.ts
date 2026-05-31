/**
 * POST /api/auth/:action
 *
 * BetterAuth dispatch endpoint for actions like sign-up-email, sign-in-email,
 * sign-out, etc. We intercept the request to apply per-IP, per-action rate
 * limiting BEFORE handing off to BetterAuth.
 *
 * Why rate-limit here:
 *   - sign-in-email is the canonical credential-stuffing target. Without a
 *     limit, an attacker can fire hundreds of password attempts against a
 *     known email address.
 *   - sign-up-email can be abused to enumerate the email-validity behaviour
 *     and to flood the user table.
 *   - forget-password / reset-password endpoints can be used for email-bomb
 *     attacks against arbitrary recipients.
 *
 * Strategy: 5 requests per minute per IP per action. The 'per action' part
 * is critical — without it, a single attacker hitting sign-in 4×/min would
 * also lock the legitimate user out of sign-up. We use the action name as
 * the rate-limit scope so each action gets its own bucket.
 *
 * 5/min is tight enough to make stuffing impractical (a 1M-password
 * dictionary at 5/min/IP needs ~140 days per IP, which is a lousy ROI),
 * generous enough that a real user mistyping a password three times in a
 * row will not be locked out.
 */
import type { Request, Response } from 'express';
import { authHandler } from '@/server/auth-middleware';
import { checkRateLimit } from '../../../lib/rate-limiter.js';

export default async function handler(req: Request, res: Response) {
  const action = (req.params as { action?: string }).action ?? 'unknown';

  // Whitelisted actions that don't carry abuse risk get no rate limit —
  // sign-out should always succeed instantly to clear a session.
  const NO_LIMIT_ACTIONS = new Set(['sign-out']);

  if (!NO_LIMIT_ACTIONS.has(action)) {
    const ip = (req.headers['x-forwarded-for'] as string)?.split(',')[0]?.trim()
      || req.socket.remoteAddress
      || 'unknown';
    // Sanitise the action name into the scope key. Action names are user-
    // controlled (they're URL params), so we coerce to a safe slug to avoid
    // path-traversal-style poisoning of the file-based rate-limit store.
    const safeAction = action.replace(/[^a-z0-9-]/gi, '').slice(0, 32) || 'unknown';
    const rl = checkRateLimit(ip, 5, 60_000, `auth-${safeAction}`);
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
