import type { Request, Response } from 'express';
import { sendEmail } from '../../email.js';

const ADMIN_EMAIL = 'admin@scanoraai.com';
const SITE_URL = 'https://scanoraai.com';

function escapeHtml(s: string): string {
  return s
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export default async function handler(req: Request, res: Response) {
  const { name, email, company, website, message, plan, auditScore } = req.body as {
    name?: string;
    email?: string;
    company?: string;
    website?: string;
    message?: string;
    plan?: string;
    auditScore?: string | number;
  };

  if (!name?.trim() || !email?.trim() || !website?.trim()) {
    return res.status(400).json({ error: 'Missing required fields: name, email, website.' });
  }

  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!emailRegex.test(email.trim())) {
    return res.status(400).json({ error: 'Invalid email address.' });
  }

  const safeName = name.trim();
  const safeWebsite = website.trim();
  const safePlan = plan ?? 'not specified';
  const safeScore = auditScore != null ? String(auditScore) : 'not provided';
  const safeNotes = message?.trim() || '(none)';

  const adminTextBody = [
    `New Managed Rebuild Request — ScanoraAI`,
    ``,
    `Name:        ${safeName}`,
    `Email:       ${email.trim()}`,
    `Company:     ${company?.trim() || 'not provided'}`,
    `Website:     ${safeWebsite}`,
    `Plan:        ${safePlan}`,
    `Audit Score: ${safeScore}`,
    ``,
    `Additional notes:`,
    safeNotes,
  ].join('\n');

  // ── Send admin notification (required) ──
  try {
    await sendEmail({
      to: ADMIN_EMAIL,
      replyTo: email.trim(),
      subject: `[ScanoraAI Rebuild] ${safeName} — ${safeWebsite}`,
      text: adminTextBody,
      html: `<p>${adminTextBody.replace(/\n/g, '<br>')}</p>`,
    });
  } catch (err) {
    console.error('[rebuild-request] admin email send failed:', err);
    return res.status(500).json({ error: 'Failed to submit request. Please try again.' });
  }

  // ── Send user confirmation (best-effort) ──
  const userText = [
    `Hi ${safeName},`,
    ``,
    `We received your managed rebuild request for ${safeWebsite} — thanks for trusting us with it.`,
    ``,
    `What happens next:`,
    `  • Within 24 hours, our team reviews your audit and current site.`,
    `  • You'll get a personalised proposal with scope, timeline, and pricing.`,
    `  • If you say yes, we start work and ship within 7-14 days.`,
    ``,
    `Plan requested: ${safePlan}`,
    `Audit score:    ${safeScore}`,
    ``,
    `If anything changes or you want to add detail, just reply to this email.`,
    ``,
    `— The ScanoraAI Team`,
    `${SITE_URL}`,
  ].join('\n');

  const userHtml = `
    <div style="font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif;max-width:560px;margin:0 auto;padding:32px 24px;color:#1a1a2e;background:#ffffff;">
      <div style="text-align:center;margin-bottom:24px;">
        <div style="display:inline-block;padding:8px 16px;border-radius:999px;background:linear-gradient(135deg,#6366F1,#a763f1);color:#fff;font-weight:800;font-size:13px;letter-spacing:0.05em;">SCANORAAI</div>
      </div>
      <h1 style="font-size:24px;font-weight:800;color:#0f172a;margin:0 0 16px;">Rebuild request received</h1>
      <p style="font-size:15px;line-height:1.65;color:#334155;margin:0 0 16px;">
        Hi ${escapeHtml(safeName)} — we got your request for <strong>${escapeHtml(safeWebsite)}</strong>. Thanks for trusting us with it.
      </p>
      <h2 style="font-size:14px;font-weight:700;color:#0f172a;margin:24px 0 12px;">What happens next</h2>
      <ol style="font-size:14px;line-height:1.7;color:#334155;padding-left:20px;margin:0 0 24px;">
        <li>Within <strong>24 hours</strong>, our team reviews your audit and current site.</li>
        <li>You'll get a personalised proposal with scope, timeline, and pricing.</li>
        <li>If you say yes, we start work and ship within <strong>7–14 days</strong>.</li>
      </ol>
      <div style="background:#f8fafc;border:1px solid #e2e8f0;border-radius:12px;padding:16px 20px;margin:0 0 24px;">
        <p style="font-size:13px;color:#64748b;margin:0 0 6px;"><strong style="color:#0f172a;">Plan requested:</strong> ${escapeHtml(safePlan)}</p>
        <p style="font-size:13px;color:#64748b;margin:0;"><strong style="color:#0f172a;">Audit score:</strong> ${escapeHtml(safeScore)}</p>
      </div>
      <p style="font-size:13px;line-height:1.6;color:#64748b;margin:24px 0 0;border-top:1px solid #e2e8f0;padding-top:16px;">
        Need to add something? Just reply to this email — it goes straight to the founder.
      </p>
      <p style="font-size:12px;color:#94a3b8;margin:16px 0 0;text-align:center;">
        — The ScanoraAI Team · <a href="${SITE_URL}" style="color:#6366F1;text-decoration:none;">scanoraai.com</a>
      </p>
    </div>
  `;

  try {
    await sendEmail({
      to: email.trim(),
      replyTo: ADMIN_EMAIL,
      subject: `Rebuild request received — ScanoraAI`,
      text: userText,
      html: userHtml,
    });
  } catch (err) {
    console.error('[rebuild-request] user confirmation send failed (non-fatal):', err);
  }

  return res.json({ success: true });
}
