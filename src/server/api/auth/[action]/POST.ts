import type { Request, Response } from 'express';
import { authHandler } from '@/server/auth-middleware';
import { checkRateLimit } from '../../../lib/rate-limiter.js';

export default async function handler(req: Request, res: Response) {
  const action = (req.params as { action?: string }).action ?? 'unknown';

  // Rate Limiting — skip for sign-out (never abusable)
  const NO_LIMIT_ACTIONS = new Set(['sign-out']);
  if (!NO_LIMIT_ACTIONS.has(action)) {
    const ip = (req.headers['x-forwarded-for'] as string)?.split(',')[0]?.trim()
      || req.socket.remoteAddress
      || 'unknown';
    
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

  // Let BetterAuth handle ALL auth actions natively (sign-in, sign-up,
  // forget-password, reset-password, sign-out, etc.)
  //
  // IMPORTANT: A previous custom bypass intercepted 'forget-password' here,
  // generated its own token via randomBytes(), and stored it in the
  // verification table manually. This broke password reset because
  // BetterAuth's resetPassword() endpoint validates tokens it generated
  // itself — it didn't recognize the custom tokens, causing "invalid token"
  // errors. The fix: let BetterAuth own the entire flow. BetterAuth's
  // sendResetPassword callback in auth.ts sends the email, and BetterAuth
  // validates the token on reset. No custom bypass needed.
  await authHandler(req, res);
}