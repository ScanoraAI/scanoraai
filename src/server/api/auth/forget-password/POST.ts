/**
 * POST /api/auth/forget-password
 * Custom handler to bypass Better-Auth routing
 */
import type { Request, Response } from 'express';
import { db } from '@/server/db/client';
import { verification, user } from '@/server/db/schema';
import { eq } from 'drizzle-orm';
import { sendEmail } from '@/server/email';
import { getSecret } from '@/lib/secrets';
import { randomBytes } from 'crypto';

export default async function handler(req: Request, res: Response) {
  const email = req.body?.email;
  
  if (!email || typeof email !== 'string') {
    res.status(400).json({ error: 'Email is required' });
    return;
  }
  
  try {
    const normalised = email.toLowerCase().trim();
    const users = await db.select().from(user).where(eq(user.email, normalised)).limit(1);

    // Always succeed to prevent email enumeration
    if (users.length === 0) {
      res.json({ success: true });
      return;
    }

    const token = randomBytes(32).toString('hex');
    const expiresAt = new Date(Date.now() + 60 * 60 * 1000); // 1 hour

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
      replyTo: 'admin@scanoraai.com',
      subject: 'Reset your ScanoraAI password',
      html: `
        <div style="font-family:system-ui,sans-serif;max-width:520px;margin:0 auto;padding:32px 24px;background:#0f0f1a;color:#e2e8f0;border-radius:12px">
          <h1 style="font-size:20px;font-weight:700;margin:0 0 12px;color:#f1f5f9">Reset your password</h1>
          <p style="font-size:15px;line-height:1.6;color:#94a3b8;margin:0 0 20px">
            We received a request to reset the password for your ScanoraAI account.
          </p>
          <a href="${resetUrl}" style="display:inline-block;padding:12px 24px;background:linear-gradient(135deg,#6366f1,#a763f1);color:#fff;text-decoration:none;border-radius:8px;font-weight:600;font-size:14px">
            Reset password →
          </a>
        </div>
      `,
      text: `Click this link to reset your password:\n${resetUrl}`,
    });

    res.json({ success: true });
  } catch (err) {
    console.error('forget-password.error:', String(err));
    res.status(500).json({ error: 'Failed to send reset email' });
  }
}