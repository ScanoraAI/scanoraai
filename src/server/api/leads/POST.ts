import type { Request, Response } from 'express';
import { sendEmail } from '../../email.js';
import { getSecret } from '../../../lib/secrets.js';

function escapeHtml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export default async function POST(req: Request, res: Response) {
  try {
    const { email, url, optInTips, source, jobId } = (req.body ?? {}) as {
      email?: string;
      url?: string;
      optInTips?: boolean;
      source?: string;
      jobId?: string;
    };

    const cleanEmail = typeof email === 'string' ? email.trim().toLowerCase() : '';
    if (!cleanEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      return res.status(400).json({ error: 'Valid email required' });
    }

    const cleanUrl = typeof url === 'string' && url.trim() ? url.trim() : 'https://scanoraai.com';
    const cleanSource = typeof source === 'string' && source.trim() ? source.trim() : 'website';
    const domain = (() => {
      try {
        return new URL(cleanUrl.startsWith('http') ? cleanUrl : `https://${cleanUrl}`).hostname;
      } catch {
        return cleanUrl;
      }
    })();

    const reportLink = jobId
      ? `https://scanoraai.com/audit-results?id=${encodeURIComponent(jobId)}&url=${encodeURIComponent(cleanUrl)}`
      : `https://scanoraai.com/audit-results?url=${encodeURIComponent(cleanUrl)}`;

    console.log(`[Lead Capture] New lead from ${cleanSource}: ${cleanEmail} (${domain})`);

    // Fire-and-forget automated lead follow-up + operator notification
    const safeDomain = escapeHtml(domain);
    const safeReportLink = escapeHtml(reportLink);

    void sendEmail({
      to: cleanEmail,
      replyTo: 'admin@scanoraai.com',
      subject: `Your ScanoraAI Report & Fix Plan for ${domain}`,
      html: `
        <div style="font-family:system-ui,-apple-system,sans-serif;background:#080B11;color:#f1f5f9;padding:32px 24px;border-radius:12px;max-width:560px;margin:0 auto;">
          <h2 style="margin:0 0 12px;font-size:20px;color:#ffffff;">Your domain snapshot for ${safeDomain}</h2>
          <p style="margin:0 0 18px;font-size:14px;line-height:1.6;color:#94a3b8;">
            Thanks for using ScanoraAI (${escapeHtml(cleanSource)}). You can inspect your live 18-signal SEO, Core Web Vitals (INP, LCP, CLS), accessibility, and security results anytime below.
          </p>
          <div style="margin:24px 0;">
            <a href="${safeReportLink}" style="display:inline-block;padding:12px 22px;border-radius:10px;background:linear-gradient(135deg,#00F2FE,#6366F1,#A855F7);color:#ffffff;font-weight:700;font-size:14px;text-decoration:none;">
              View Report &amp; Unlock Full Fix Plan ($9) →
            </a>
          </div>
          <p style="margin:0 0 12px;font-size:13px;color:#94a3b8;">
            Want weekly automated monitoring &amp; client-ready PDF reports? <a href="https://scanoraai.com/pricing" style="color:#00F2FE;">See Weekly Score Shield ($29/mo)</a>.
          </p>
          <p style="margin:24px 0 0;font-size:11px;color:#64748b;">
            ScanoraAI · <a href="https://scanoraai.com" style="color:#818cf8;text-decoration:none;">scanoraai.com</a>
          </p>
        </div>
      `,
      text: `Your ScanoraAI report for ${domain} is ready:\n${reportLink}\n\nUnlock all fixes + PDF ($9) or start Weekly Score Shield ($29/mo): https://scanoraai.com/pricing`,
    }).catch((err) => {
      console.warn('[Lead Follow-up Email Error]', err instanceof Error ? err.message : err);
    });

    const operatorEmail = String(getSecret('OPERATOR_EMAIL') ?? 'admin@scanoraai.com');
    void sendEmail({
      to: operatorEmail,
      subject: `[New Lead] ${cleanEmail} — ${domain} (${cleanSource})`,
      html: `<p><strong>Email:</strong> ${escapeHtml(cleanEmail)}<br/><strong>Domain:</strong> ${safeDomain}<br/><strong>Source:</strong> ${escapeHtml(cleanSource)}<br/><strong>Weekly tips opt-in:</strong> ${optInTips ? 'Yes' : 'No'}</p>`,
      text: `New Lead\nEmail: ${cleanEmail}\nDomain: ${domain}\nSource: ${cleanSource}\nOpt-in: ${optInTips ? 'Yes' : 'No'}`,
    }).catch(() => {});

    return res.status(200).json({ success: true });
  } catch (err) {
    console.error('[Lead Capture Error]', err);
    return res.status(500).json({ error: 'Internal server error' });
  }
}
