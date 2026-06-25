/**
 * scheduled-audit-email.ts
 * Generates the HTML email sent after a scheduled audit completes.
 */

interface ScoreChange {
  current: number;
  previous: number | null;
}

interface TopIssue {
  title: string;
  severity: 'Critical' | 'Medium' | 'Low';
  category: string;
}

interface ScheduledAuditEmailOptions {
  to: string;
  url: string;
  frequency: 'weekly' | 'monthly';
  score: ScoreChange;
  topIssues: TopIssue[];
  reportUrl: string;
  auditId: string;
}

function scoreDiff(current: number, previous: number | null): string {
  if (previous === null) return '';
  const diff = current - previous;
  if (diff === 0) return '<span style="color:#6b7280">No change</span>';
  const color = diff > 0 ? '#16a34a' : '#dc2626';
  const arrow = diff > 0 ? '&#8593;' : '&#8595;';
  return `<span style="color:${color};font-weight:700">${arrow} ${Math.abs(diff)} pts</span>`;
}

function scoreColor(n: number): string {
  if (n >= 80) return '#16a34a';
  if (n >= 60) return '#d97706';
  return '#dc2626';
}

function severityColor(s: string): string {
  if (s === 'Critical') return '#dc2626';
  if (s === 'Medium')   return '#d97706';
  return '#6366f1';
}

function severityBg(s: string): string {
  if (s === 'Critical') return '#fef2f2';
  if (s === 'Medium')   return '#fffbeb';
  return '#eef2ff';
}

export function buildScheduledAuditEmail(opts: ScheduledAuditEmailOptions): { html: string; text: string; subject: string } {
  const displayUrl = opts.url.replace(/^https?:\/\//, '').replace(/\/$/, '');
  const periodLabel = opts.frequency === 'weekly' ? 'Weekly' : 'Monthly';
  const diffHtml = scoreDiff(opts.score.current, opts.score.previous);
  const scoreCol = scoreColor(opts.score.current);

  const subject = `${periodLabel} audit: ${displayUrl} scored ${opts.score.current}/100`;

  const issueRows = opts.topIssues.slice(0, 3).map(issue => `
    <tr>
      <td style="padding:8px 12px;border-bottom:1px solid #f3f4f6;">
        <span style="font-size:11px;font-weight:600;color:#111827;">${issue.title}</span>
        <span style="display:inline-block;margin-left:6px;font-size:10px;padding:1px 6px;border-radius:99px;background:${severityBg(issue.severity)};color:${severityColor(issue.severity)};font-weight:700;">${issue.severity}</span>
      </td>
      <td style="padding:8px 12px;border-bottom:1px solid #f3f4f6;font-size:11px;color:#6b7280;text-transform:capitalize;">${issue.category}</td>
    </tr>
  `).join('');

  const html = `<!DOCTYPE html>
<html lang="en">
<head><meta charset="UTF-8"/><title>${subject}</title></head>
<body style="margin:0;padding:0;background:#f9fafb;font-family:'Helvetica Neue',Arial,sans-serif;">
  <table width="100%" cellpadding="0" cellspacing="0" style="background:#f9fafb;padding:32px 16px;">
  <tr><td align="center">
  <table width="600" cellpadding="0" cellspacing="0" style="max-width:600px;width:100%;">
    <tr><td style="background:linear-gradient(135deg,#6366f1,#a763f1);border-radius:12px 12px 0 0;padding:24px 32px;">
      <span style="color:#fff;font-size:16px;font-weight:700;">&#9889; ScanoraAI</span>
      <p style="color:rgba(255,255,255,0.8);font-size:12px;margin:4px 0 0 0;">${periodLabel} Audit Report &mdash; ${displayUrl}</p>
    </td></tr>
    <tr><td style="background:#fff;padding:32px;">
      <p style="margin:0 0 4px 0;font-size:11px;color:#6b7280;text-transform:uppercase;letter-spacing:0.08em;font-weight:700;">Overall Score</p>
      <div style="margin-bottom:8px;">
        <span style="font-size:48px;font-weight:800;color:${scoreCol};font-family:monospace;">${opts.score.current}</span>
        <span style="font-size:18px;color:#9ca3af;">/100</span>
        ${opts.score.previous !== null ? `<span style="margin-left:12px;font-size:14px;">${diffHtml} vs last audit</span>` : ''}
      </div>
      ${opts.score.previous !== null
        ? `<p style="margin:0 0 24px 0;font-size:12px;color:#9ca3af;">Previous score: ${opts.score.previous}/100</p>`
        : `<p style="margin:0 0 24px 0;font-size:12px;color:#9ca3af;">First scheduled audit &mdash; no previous score to compare.</p>`}
      <a href="${opts.reportUrl}" style="display:inline-block;background:linear-gradient(135deg,#6366f1,#a763f1);color:#fff;font-size:13px;font-weight:700;padding:12px 24px;border-radius:8px;text-decoration:none;margin-bottom:24px;">View Full Report &rarr;</a>
      ${opts.topIssues.length > 0 ? `
      <div style="height:1px;background:#f3f4f6;margin:0 0 20px 0;"></div>
      <p style="margin:0 0 12px 0;font-size:13px;font-weight:700;color:#111827;">Top Issues Found</p>
      <table width="100%" cellpadding="0" cellspacing="0" style="border:1px solid #e5e7eb;border-radius:8px;overflow:hidden;border-collapse:collapse;">
        <thead><tr style="background:#f9fafb;">
          <th style="padding:8px 12px;text-align:left;font-size:10px;font-weight:700;color:#9ca3af;text-transform:uppercase;">Issue</th>
          <th style="padding:8px 12px;text-align:left;font-size:10px;font-weight:700;color:#9ca3af;text-transform:uppercase;">Category</th>
        </tr></thead>
        <tbody>${issueRows}</tbody>
      </table>` : ''}
      <div style="height:1px;background:#f3f4f6;margin:24px 0;"></div>
      <table width="100%" cellpadding="0" cellspacing="0">
        <tr><td style="background:#f5f3ff;border-radius:8px;padding:16px 20px;border:1px solid #e0e7ff;">
          <p style="margin:0 0 6px 0;font-size:13px;font-weight:700;color:#4f46e5;">Want us to fix these issues?</p>
          <p style="margin:0 0 12px 0;font-size:12px;color:#6b7280;">Our managed rebuild service fixes all critical and medium issues &mdash; guaranteed.</p>
          <a href="https://scanoraai.com/pricing" style="display:inline-block;background:#6366f1;color:#fff;font-size:12px;font-weight:700;padding:8px 18px;border-radius:6px;text-decoration:none;">See Pricing &rarr;</a>
        </td></tr>
      </table>
    </td></tr>
    <tr><td style="background:#f9fafb;border-radius:0 0 12px 12px;padding:16px 32px;border-top:1px solid #e5e7eb;">
      <span style="font-size:11px;color:#9ca3af;">ScanoraAI &middot; <a href="https://scanoraai.com" style="color:#6366f1;text-decoration:none;">scanoraai.com</a> &middot; Audit ID: ${opts.auditId}</span>
    </td></tr>
  </table>
  </td></tr>
  </table>
</body>
</html>`;

  const text = `${periodLabel} Audit Report — ${displayUrl}

Score: ${opts.score.current}/100${opts.score.previous !== null ? ` (was ${opts.score.previous})` : ''}

Top Issues:
${opts.topIssues.slice(0, 3).map((i, n) => `${n + 1}. [${i.severity}] ${i.title}`).join('\n')}

View full report: ${opts.reportUrl}

---
ScanoraAI · scanoraai.com · Audit ID: ${opts.auditId}`;

  return { html, text, subject };
}
