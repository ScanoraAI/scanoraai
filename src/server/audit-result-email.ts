/**
 * audit-result-email.ts
 * HTML email template for post-audit report emails sent automatically
 * to logged-in users after their audit completes.
 */
import type { AuditReport } from '../lib/ai-engine.js';

function gradeColor(grade: string): string {
  if (grade === 'A') return '#10b981';
  if (grade === 'B') return '#22c55e';
  if (grade === 'C') return '#f59e0b';
  if (grade === 'D') return '#f97316';
  return '#ef4444';
}

export function buildAuditEmailHtml(
  report: AuditReport,
  shareUrl: string,
  unsubscribeUrl: string,
): string {
  const overall = report.scores.overall;
  const grade = report.grades.overall;
  const domain = report.domain;
  const scannedAt = new Date(report.scannedAt).toLocaleDateString('en-US', {
    month: 'long', day: 'numeric', year: 'numeric',
  });

  const criticals = report.signals.filter(s => s.severity === 'Critical').slice(0, 5);
  const mediums   = report.signals.filter(s => s.severity === 'Medium').slice(0, 3);

  const issueRows = [...criticals, ...mediums].map(s => `
    <tr>
      <td style="padding:8px 12px;border-bottom:1px solid #1e293b;">
        <span style="display:inline-block;padding:2px 8px;border-radius:4px;font-size:10px;font-weight:700;
          background:${s.severity === 'Critical' ? 'rgba(239,68,68,0.15)' : 'rgba(245,158,11,0.15)'};
          color:${s.severity === 'Critical' ? '#ef4444' : '#f59e0b'};">${s.severity}</span>
      </td>
      <td style="padding:8px 12px;border-bottom:1px solid #1e293b;color:#cbd5e1;font-size:13px;">${s.title}</td>
      <td style="padding:8px 12px;border-bottom:1px solid #1e293b;color:#64748b;font-size:12px;">−${s.scoreDeduction} pts</td>
    </tr>
  `).join('');

  const categoryRows = Object.entries(report.scores)
    .filter(([k]) => k !== 'overall')
    .map(([cat, score]) => {
      const g = report.grades[cat as keyof typeof report.grades] ?? 'F';
      const color = gradeColor(g);
      return `
        <tr>
          <td style="padding:6px 12px;color:#94a3b8;font-size:12px;text-transform:capitalize;">${cat}</td>
          <td style="padding:6px 12px;font-weight:700;color:${color};font-size:14px;">${score}</td>
          <td style="padding:6px 12px;font-weight:700;color:${color};font-size:14px;">${g}</td>
        </tr>
      `;
    }).join('');

  const scoreColor = gradeColor(grade);

  return `<!DOCTYPE html>
<html>
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"></head>
<body style="margin:0;padding:0;background:#0f172a;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif;">
  <div style="max-width:600px;margin:0 auto;padding:32px 16px;">

    <!-- Header -->
    <div style="text-align:center;margin-bottom:32px;">
      <h1 style="background:linear-gradient(135deg,#6366f1,#a763f1);-webkit-background-clip:text;-webkit-text-fill-color:transparent;font-size:26px;font-weight:900;margin:0 0 4px;">ScanoraAI</h1>
      <p style="color:#64748b;font-size:13px;margin:0;">Your Website Audit Report is Ready</p>
    </div>

    <!-- Score card -->
    <div style="background:#1e293b;border-radius:16px;padding:28px;text-align:center;margin-bottom:24px;border:1px solid rgba(99,102,241,0.2);">
      <p style="color:#94a3b8;font-size:14px;margin:0 0 8px;font-weight:600;">${domain}</p>
      <div style="font-size:80px;font-weight:900;color:${scoreColor};line-height:1;">${overall}</div>
      <div style="font-size:14px;color:#64748b;margin:2px 0 0;">out of 100</div>
      <div style="display:inline-block;margin-top:10px;padding:6px 18px;border-radius:999px;background:${scoreColor}22;border:1px solid ${scoreColor}44;">
        <span style="font-size:22px;font-weight:900;color:${scoreColor};">Grade ${grade}</span>
      </div>
      <p style="color:#475569;font-size:12px;margin:14px 0 0;">Audited ${scannedAt}</p>
    </div>

    <!-- Category scores -->
    <div style="background:#1e293b;border-radius:12px;margin-bottom:24px;overflow:hidden;border:1px solid rgba(99,102,241,0.1);">
      <div style="padding:12px 16px;border-bottom:1px solid #0f172a;background:rgba(99,102,241,0.05);">
        <h2 style="color:#e2e8f0;font-size:13px;font-weight:700;margin:0;text-transform:uppercase;letter-spacing:0.08em;">Category Scores</h2>
      </div>
      <table style="width:100%;border-collapse:collapse;">${categoryRows}</table>
    </div>

    <!-- Top issues -->
    ${issueRows ? `
    <div style="background:#1e293b;border-radius:12px;margin-bottom:24px;overflow:hidden;border:1px solid rgba(99,102,241,0.1);">
      <div style="padding:12px 16px;border-bottom:1px solid #0f172a;background:rgba(99,102,241,0.05);">
        <h2 style="color:#e2e8f0;font-size:13px;font-weight:700;margin:0;text-transform:uppercase;letter-spacing:0.08em;">Top Issues to Fix</h2>
      </div>
      <table style="width:100%;border-collapse:collapse;">${issueRows}</table>
    </div>` : ''}

    <!-- CTA -->
    <div style="text-align:center;margin-bottom:24px;">
      <a href="${shareUrl}" style="display:inline-block;background:linear-gradient(135deg,#6366f1,#a763f1);color:#fff;font-weight:700;font-size:15px;padding:16px 36px;border-radius:12px;text-decoration:none;letter-spacing:0.01em;">
        View Full Report →
      </a>
    </div>

    <!-- Secondary CTA -->
    <div style="text-align:center;margin-bottom:32px;">
      <a href="https://scanoraai.com/dashboard" style="color:#6366f1;font-size:13px;text-decoration:none;font-weight:600;">
        View all your audits in the dashboard →
      </a>
    </div>

    <!-- Footer -->
    <div style="text-align:center;border-top:1px solid #1e293b;padding-top:24px;">
      <p style="color:#334155;font-size:11px;margin:0 0 6px;">ScanoraAI — AI-powered website audit platform</p>
      <p style="color:#334155;font-size:11px;margin:0 0 6px;">You're receiving this because you ran an audit while signed in.</p>
      <p style="margin:0;">
        <a href="${unsubscribeUrl}" style="color:#475569;font-size:11px;text-decoration:underline;">
          Unsubscribe from audit emails
        </a>
      </p>
    </div>

  </div>
</body>
</html>`;
}
