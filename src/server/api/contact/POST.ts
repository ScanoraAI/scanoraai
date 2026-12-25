import type { Request, Response } from 'express';
import { sendEmail } from '../../email.js';

const ADMIN_EMAIL = 'admin@scanoraai.com';
const SITE_URL = 'https://scanoraai.com';

/** Build the user-facing confirmation email — different copy for waitlist vs contact. */
function buildUserConfirmation(args: {
  isWaitlist: boolean;
  name: string;
  reasonLabel: string;
  message: string;
}): { subject: string; text: string; html: string } {
  const { isWaitlist, name, reasonLabel, message } = args;

  if (isWaitlist) {
    const subject = `You're on the waitlist — ScanoraAI`;
    const text = [
      `Hey there,`,
      ``,
      `Thanks for joining the ScanoraAI early-access waitlist.`,
      ``,
      `You'll be among the first 500 people to get access to managed AI rebuilds, priority pricing, and direct founder support when we launch the paid tier.`,
      ``,
      `In the meantime, the free audit is open right now — no signup needed:`,
      `${SITE_URL}`,
      ``,
      `If you have a specific site you'd like rebuilt, just reply to this email and we'll personally take a look.`,
      ``,
      `— The ScanoraAI Team`,
      `${SITE_URL}`,
    ].join('\n');
    const html = `
      <div style="font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif;max-width:560px;margin:0 auto;padding:32px 24px;color:#1a1a2e;background:#ffffff;">
        <div style="text-align:center;margin-bottom:24px;">
          <div style="display:inline-block;padding:8px 16px;border-radius:999px;background:linear-gradient(135deg,#6366F1,#a763f1);color:#fff;font-weight:800;font-size:13px;letter-spacing:0.05em;">SCANORAAI</div>
        </div>
        <h1 style="font-size:24px;font-weight:800;color:#0f172a;margin:0 0 16px;">You're on the list 🎉</h1>
        <p style="font-size:15px;line-height:1.65;color:#334155;margin:0 0 16px;">
          Thanks for joining the ScanoraAI early-access waitlist. You'll be among the first 500 people to get:
        </p>
        <ul style="font-size:14px;line-height:1.8;color:#334155;padding-left:20px;margin:0 0 24px;">
          <li><strong>Priority access</strong> to managed AI rebuilds when we launch</li>
          <li><strong>Early pricing</strong> — locked in before public launch</li>
          <li><strong>Direct founder support</strong> via this email thread</li>
        </ul>
        <p style="font-size:15px;line-height:1.65;color:#334155;margin:0 0 24px;">
          The free audit is open right now — no signup needed.
        </p>
        <div style="text-align:center;margin:32px 0;">
          <a href="${SITE_URL}" style="display:inline-block;padding:14px 28px;border-radius:12px;background:linear-gradient(135deg,#6366F1,#a763f1);color:#fff;text-decoration:none;font-weight:700;font-size:15px;">Run a free audit →</a>
        </div>
        <p style="font-size:13px;line-height:1.6;color:#64748b;margin:24px 0 0;border-top:1px solid #e2e8f0;padding-top:16px;">
          Questions? Just reply to this email — it goes straight to the founder.
        </p>
        <p style="font-size:12px;color:#94a3b8;margin:16px 0 0;text-align:center;">
          — The ScanoraAI Team · <a href="${SITE_URL}" style="color:#6366F1;text-decoration:none;">scanoraai.com</a>
        </p>
      </div>
    `;
    return { subject, text, html };
  }

  // Contact form confirmation
  const subject = `We received your message — ScanoraAI`;
  const text = [
    `Hi ${name},`,
    ``,
    `Thanks for reaching out — we got your message and we aim to reply within one business day (usually faster).`,
    ``,
    `What you sent:`,
    `Reason: ${reasonLabel}`,
    ``,
    `${message}`,
    ``,
    `If you need to add anything, just reply to this email.`,
    ``,
    `— The ScanoraAI Team`,
    `${SITE_URL}`,
  ].join('\n');
  const html = `
    <div style="font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif;max-width:560px;margin:0 auto;padding:32px 24px;color:#1a1a2e;background:#ffffff;">
      <div style="text-align:center;margin-bottom:24px;">
        <div style="display:inline-block;padding:8px 16px;border-radius:999px;background:linear-gradient(135deg,#6366F1,#a763f1);color:#fff;font-weight:800;font-size:13px;letter-spacing:0.05em;">SCANORAAI</div>
      </div>
      <h1 style="font-size:24px;font-weight:800;color:#0f172a;margin:0 0 16px;">We got your message</h1>
      <p style="font-size:15px;line-height:1.65;color:#334155;margin:0 0 16px;">
        Hi ${escapeHtml(name)} — thanks for reaching out. We aim to reply within one business day (usually faster).
      </p>
      <div style="background:#f8fafc;border:1px solid #e2e8f0;border-radius:12px;padding:16px 20px;margin:0 0 24px;">
        <p style="font-size:12px;font-weight:700;letter-spacing:0.08em;color:#64748b;text-transform:uppercase;margin:0 0 8px;">Reason</p>
        <p style="font-size:14px;color:#0f172a;margin:0 0 12px;">${escapeHtml(reasonLabel)}</p>
        <p style="font-size:12px;font-weight:700;letter-spacing:0.08em;color:#64748b;text-transform:uppercase;margin:0 0 8px;">Your message</p>
        <p style="font-size:14px;line-height:1.6;color:#334155;margin:0;white-space:pre-wrap;">${escapeHtml(message)}</p>
      </div>
      <p style="font-size:14px;line-height:1.6;color:#64748b;margin:0 0 0;">
        Need to add something? Just reply to this email.
      </p>
      <p style="font-size:12px;color:#94a3b8;margin:24px 0 0;text-align:center;border-top:1px solid #e2e8f0;padding-top:16px;">
        — The ScanoraAI Team · <a href="${SITE_URL}" style="color:#6366F1;text-decoration:none;">scanoraai.com</a>
      </p>
    </div>
  `;
  return { subject, text, html };
}

function escapeHtml(s: string): string {
  return s
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export default async function handler(req: Request, res: Response) {
  const { name, email, website, message, reason, type } = req.body as {
    name?: string;
    email?: string;
    website?: string;
    message?: string;
    reason?: string;
    type?: string;
  };

  const isWaitlist = type === 'waitlist';

  // Waitlist signups only require email; contact form requires name + email + message
  if (!email?.trim()) {
    return res.status(400).json({ error: 'Email address is required.' });
  }
  if (!isWaitlist && (!name?.trim() || !message?.trim())) {
    return res.status(400).json({ error: 'Missing required fields: name, email, message.' });
  }

  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!emailRegex.test(email.trim())) {
    return res.status(400).json({ error: 'Invalid email address.' });
  }

  const resolvedName = name?.trim() || 'Waitlist signup';
  const resolvedMessage = message?.trim() || 'Early access waitlist signup.';
  const reasonLabel = isWaitlist ? 'Waitlist signup' : (reason ?? 'General question');
  const websiteLine = website?.trim() ? `Website: ${website.trim()}` : 'Website: not provided';

  const adminTextBody = [
    isWaitlist ? `New waitlist signup — ScanoraAI` : `New contact form submission — ScanoraAI`,
    ``,
    `Name:    ${resolvedName}`,
    `Email:   ${email.trim()}`,
    websiteLine,
    `Reason:  ${reasonLabel}`,
    ``,
    `Message:`,
    resolvedMessage,
  ].join('\n');

  // ── Send admin notification (always required — this is the system of record) ──
  try {
    await sendEmail({
      to: ADMIN_EMAIL,
      replyTo: email.trim(),
      subject: `[ScanoraAI Contact] ${reasonLabel} — ${resolvedName}`,
      text: adminTextBody,
      html: `<p>${adminTextBody.replace(/\n/g, '<br>')}</p>`,
    });
  } catch (err) {
    console.error('[contact] admin email send failed:', err);
    return res.status(500).json({ error: 'Failed to send message. Please try again.' });
  }

  // ── Send user confirmation (best-effort — never blocks success response) ──
  // The submission is already saved to admin; if the user confirmation fails
  // we still return success rather than making the user re-submit.
  const userMail = buildUserConfirmation({
    isWaitlist,
    name: resolvedName,
    reasonLabel,
    message: resolvedMessage,
  });
  try {
    await sendEmail({
      to: email.trim(),
      replyTo: ADMIN_EMAIL,
      subject: userMail.subject,
      text: userMail.text,
      html: userMail.html,
    });
  } catch (err) {
    // Log but don't fail — admin already has the submission
    console.error('[contact] user confirmation send failed (non-fatal):', err);
  }

  return res.json({ success: true });
}
