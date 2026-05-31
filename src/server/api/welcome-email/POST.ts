/**
 * POST /api/welcome-email
 *
 * Manual trigger for the welcome email. The PRIMARY path is the
 * BetterAuth databaseHooks.user.create.after hook in src/lib/auth/auth.ts —
 * this endpoint exists as a fallback (e.g. resend on demand for an existing
 * user) and is kept around so older client-side calls do not 404.
 *
 * Auth-gated: only the currently-authenticated user can trigger their own
 * welcome email.
 *
 * Rate limiting
 * -------------
 * Even though this endpoint requires an authenticated session, a compromised
 * or misbehaving client could still hammer it. Sending welcome emails costs
 * us per-message credits and damages the sending domain's reputation if
 * abused (Gmail/Outlook will flag a domain that sends bursts of identical
 * emails to the same recipient).
 *
 * 5 requests per minute per IP is generous for legitimate use (a manual
 * "resend welcome email" button shouldn't be clicked more than that) and
 * tight enough to make abuse uneconomic. Scoped 'welcome-email' so it
 * doesn't share buckets with other endpoints.
 */
import type { Request, Response } from 'express';
import { sendWelcomeEmail } from '../../welcome-email.js';
import { requireUser } from '../../user-session.js';
import { checkRateLimit } from '../../lib/rate-limiter.js';

export default async function handler(req: Request, res: Response): Promise<void> {
  // Rate limit BEFORE doing the auth lookup. An unauthenticated bot hitting
  // this endpoint shouldn't get to consume our session-store cycles.
  const ip = (req.headers['x-forwarded-for'] as string)?.split(',')[0]?.trim()
    || req.socket.remoteAddress
    || 'unknown';
  const rl = checkRateLimit(ip, 5, 60_000, 'welcome-email');
  if (!rl.allowed) {
    res.setHeader('Retry-After', String(rl.retryAfterSecs));
    res.status(429).json({
      error: 'Too many requests. Please wait a moment.',
      retryAfterSecs: rl.retryAfterSecs,
    });
    return;
  }

  const user = await requireUser(req, res);
  if (!user) return;

  if (!user.email) {
    res.status(400).json({ error: 'No email on account.' });
    return;
  }

  try {
    await sendWelcomeEmail({ email: user.email, userId: user.userId });
    res.json({ success: true });
  } catch (err) {
    console.error(JSON.stringify({
      event: 'welcome_email.endpoint.error',
      userId: user.userId,
      error: err instanceof Error ? err.message : String(err),
    }));
    res.status(500).json({ success: false, error: 'Failed to send welcome email.' });
  }
}
