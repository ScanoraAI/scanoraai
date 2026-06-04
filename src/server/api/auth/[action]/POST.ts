import type { Request, Response } from 'express';
import { authHandler } from '@/server/auth-middleware';
import { checkRateLimit } from '../../../lib/rate-limiter.js';
import { db } from '@/server/db/client';
import { verification, user } from '@/server/db/schema';
import { eq } from 'drizzle-orm';
import { sendEmail } from '@/server/email.js';
import { getSecret } from '@/lib/secrets';
import { randomBytes } from 'crypto';

export default async function handler(req: Request, res: Response) {
  const action = (req.params as { action?: string }).action ?? 'unknown';

  // 1. Rate Limiting Logic (Original)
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

  // 2. OUR CUSTOM BYPASS: Intercept 'forget-password' before Better-Auth sees it
  if (action === 'forget-password') {
    const { email } = req.body ?? {};
    
    if (!email || typeof email !== 'string') {
      res.status(400).json({ error: 'Email is required' });
      return;
    }
    
    try {
      const normalised = email.toLowerCase().trim();
      const users = await db.select().from(user).where(eq(user.email, normalised)).limit(1);
      
      if (users.length === 0) {
        res.json({ success: true });
        return;
      }
      
      const token = randomBytes(32).toString('hex');
      const expiresAt = new Date(Date.now() + 60 * 60 * 1000);
      
      await db.insert(verification).values({
        id: randomBytes(16).toString('hex'),
        identifier: `reset-password:${normalised}`,
        value: token,
        expiresAt,
      });
      
      const baseUrl = (await getSecret('BETTER_AUTH_URL')) ?? 'https://scanoraai.com';
      const resetUrl = `${baseUrl}/reset-password?token=${token}&email=${encodeURIComponent(normalised)}`;
      
      await sendEmail({
        to: normalised,
        from: 'noreply@scanoraai.com', // Explicitly sets your domain to avoid spam filters!
        replyTo: 'admin@scanoraai.com',
        subject: 'Reset your ScanoraAI password',
        html: `<div style="font-family:system-ui,sans-serif;max-width:520px;margin:0 auto;padding:32px 24px;background:#0f0f1a;color:#e2e8f0;border-radius:12px">
          <span style="font-size:22px;font-weight:700;background:linear-gradient(135deg,#6366f1,#a763f1);-webkit-background-clip:text;-webkit-text-fill-color:transparent">ScanoraAI</span>
          <h1 style="font-size:20px;font-weight:700;margin:24px 0 12px;color:#f1f5f9">Reset your password</h1>
          <p style="font-size:15px;line-height:1.6;color:#94a3b8;margin:0 0 20px">Click the button below to reset your password.</p>
          <a href="${resetUrl}" style="display:inline-block;padding:12px 24px;background:linear-gradient(135deg,#6366f1,#a763f1);color:#fff;text-decoration:none;border-radius:8px;font-weight:600;font-size:14px">Reset password →</a>
          <p style="font-size:14px;color:#94a3b8;margin-top:24px">This link expires in <strong style="color:#e2e8f0">1 hour</strong>. If you didn't request this, ignore this email.</p>
        </div>`,
        text: `Reset your ScanoraAI password\n\nClick this link (expires in 1 hour):\n${resetUrl}`,
      });
      
      res.json({ success: true });
    } catch (err) {
      console.error('Forgot password error:', err);
      res.status(500).json({ error: 'Failed to send reset email' });
    }
    return; // STOP execution here so it doesn't pass down to Better-Auth
  }

  // 3. Let Better-Auth handle everything else (login, register, etc.)
  await authHandler(req, res);
}