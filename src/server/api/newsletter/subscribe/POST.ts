import type { Request, Response } from 'express';
import { promises as fs } from 'node:fs';
import path from 'node:path';
import { sendEmail } from '../../../email.js';
import { getSecret } from '#airo/secrets';

const STORE_PATH = '/private/newsletter-subscribers.json';

interface Subscriber {
  email: string;
  subscribedAt: string;
}

async function readSubscribers(): Promise<Subscriber[]> {
  try {
    const raw = await fs.readFile(STORE_PATH, 'utf-8');
    return JSON.parse(raw) as Subscriber[];
  } catch {
    return [];
  }
}

async function writeSubscribers(subs: Subscriber[]): Promise<void> {
  await fs.mkdir(path.dirname(STORE_PATH), { recursive: true });
  await fs.writeFile(STORE_PATH, JSON.stringify(subs, null, 2), 'utf-8');
}

export default async function handler(req: Request, res: Response) {
  const { email } = req.body as { email?: string };

  if (!email || typeof email !== 'string') {
    return res.status(400).json({ error: 'A valid email address is required.' });
  }

  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!emailRegex.test(email.trim())) {
    return res.status(400).json({ error: 'Please enter a valid email address.' });
  }

  const normalised = email.trim().toLowerCase();

  try {
    const subs = await readSubscribers();

    if (subs.some(s => s.email === normalised)) {
      return res.status(200).json({ ok: true, message: "You're already subscribed!" });
    }

    subs.push({ email: normalised, subscribedAt: new Date().toISOString() });
    await writeSubscribers(subs);

    // ── 1. Confirmation email to the subscriber ──────────────────────────────
    sendEmail({
      to: normalised,
      replyTo: 'admin@scanoraai.com',
      subject: "You're subscribed to ScanoraAI updates",
      html: `
        <div style="font-family:system-ui,sans-serif;max-width:520px;margin:0 auto;padding:32px 24px;background:#0f0f1a;color:#e2e8f0;border-radius:12px">
          <div style="margin-bottom:24px">
            <span style="font-size:22px;font-weight:700;background:linear-gradient(135deg,#6366f1,#a763f1);-webkit-background-clip:text;-webkit-text-fill-color:transparent">ScanoraAI</span>
          </div>
          <h1 style="font-size:20px;font-weight:700;margin:0 0 12px;color:#f1f5f9">You're on the list.</h1>
          <p style="font-size:15px;line-height:1.6;color:#94a3b8;margin:0 0 20px">
            Thanks for subscribing. We'll send you product updates, new audit features, and SEO tips — at most once a week, no spam.
          </p>
          <p style="font-size:15px;line-height:1.6;color:#94a3b8;margin:0 0 28px">
            In the meantime, run a free audit on any site:
          </p>
          <a href="https://scanoraai.com" style="display:inline-block;padding:12px 24px;background:linear-gradient(135deg,#6366f1,#a763f1);color:#fff;text-decoration:none;border-radius:8px;font-weight:600;font-size:14px">
            Run a free audit →
          </a>
          <p style="font-size:12px;color:#475569;margin-top:32px">
            You subscribed with ${normalised}. To unsubscribe, reply to this email with "unsubscribe" in the subject.
          </p>
        </div>
      `,
      text: `You're subscribed to ScanoraAI updates.\n\nThanks for subscribing. We'll send product updates and SEO tips — at most once a week, no spam.\n\nRun a free audit: https://scanoraai.com\n\nTo unsubscribe, reply with "unsubscribe" in the subject.`,
    }).catch(err => console.error('[newsletter/subscribe] confirmation email failed:', err));

    // ── 2. Operator notification ─────────────────────────────────────────────
    const operatorEmail = getSecret('OPERATOR_EMAIL');
    if (operatorEmail && typeof operatorEmail === 'string') {
      sendEmail({
        to: operatorEmail,
        replyTo: 'admin@scanoraai.com',
        subject: `New subscriber: ${normalised}`,
        html: `
          <div style="font-family:system-ui,sans-serif;max-width:480px;margin:0 auto;padding:24px;background:#0f0f1a;color:#e2e8f0;border-radius:10px">
            <h2 style="font-size:16px;font-weight:700;margin:0 0 12px;color:#a5b4fc">New newsletter subscriber</h2>
            <p style="font-size:14px;color:#94a3b8;margin:0 0 8px"><strong style="color:#e2e8f0">Email:</strong> ${normalised}</p>
            <p style="font-size:14px;color:#94a3b8;margin:0 0 8px"><strong style="color:#e2e8f0">Subscribed at:</strong> ${new Date().toUTCString()}</p>
            <p style="font-size:14px;color:#94a3b8;margin:0 0 20px"><strong style="color:#e2e8f0">Total subscribers:</strong> ${subs.length}</p>
            <a href="https://app.scanoraai.com/admin/subscribers" style="display:inline-block;padding:10px 20px;background:#6366f1;color:#fff;text-decoration:none;border-radius:6px;font-size:13px;font-weight:600">
              View subscriber list →
            </a>
          </div>
        `,
        text: `New newsletter subscriber: ${normalised}\nSubscribed at: ${new Date().toUTCString()}\nTotal subscribers: ${subs.length}\n\nView list: https://app.scanoraai.com/admin/subscribers`,
      }).catch(err => console.error('[newsletter/subscribe] operator notification failed:', err));
    }

    return res.status(201).json({ ok: true });
  } catch (err) {
    console.error('[newsletter/subscribe]', err);
    return res.status(500).json({ error: 'Failed to subscribe. Please try again.' });
  }
}
