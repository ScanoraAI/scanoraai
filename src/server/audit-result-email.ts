/**
 * audit-result-email.ts
 * HTML email template for post-audit report emails.
 * Reuses the same design as report/email/POST.ts but extracted
 * so it can be called from the audit runner without circular imports.
 */
import type { AuditReport } from '../lib/ai-engine.js';

function gradeColor(grade: string): string {
  if (grade === 'A') return '#10b981';
  if (grade === 'B') return '#22c55e';
  if (grade === 'C') return '#f59e0b';
  if (grade === 'D') return '#f97316';
  return '#ef4444';
}

export function buildAuditEmailHtml(report: AuditReport, shareUrl: string): string {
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
        <span style="display:inline-block;padding:2px 8px;border-radius:4px;font-size:10px;font-weight:700;background:${s.severity === 'Critical' ? 'rgba(239,68,68,0.15)' : 'rgba(245,158,11,0.15)'};color:${s.severity === 'Critical' ? '#ef4444' : '#f59e0b'};">${s.severity}</span>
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

  return `<!DOCTYPE html>
<html>
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"></head>
<body style="margin:0;padding:0;background:#0f172a;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif;">
  <div style="max-width:600px;margin:0 auto;padding:32px 16px;">
    <div style="text-align:center;margin-bottom:32px;">
      <h1 style="color:#6366f1;font-size:24px;font-weight:900;margin:0 0 4px;">ScanoraAI</h1>
      <p style="color:#64748b;font-size:13px;margin:0;">Your Website Audit Report is Ready</p>
    </div>
    <div style="background:#1e293b;border-radius:16px;padding:28px;text-align:center;margin-bottom:24px;border:1px solid rgba(99,102,241,0.2);">
      <p style="color:#94a3b8;font-size:13px;margin:0 0 8px;">${domain}</p>
      <div style="font-size:72px;font-weight:900;color:${gradeColor(grade)};line-height:1;">${overall}</div>
      <div style="font-size:32px;font-weight:900;color:${gradeColor(grade)};margin-top:4px;">Grade ${grade}</div>
      <p style="color:#64748b;font-size:12px;margin:12px 0 0;">Audited ${scannedAt}</p>
    </div>
    <div style="background:#1e293b;border-radius:12px;margin-bottom:24px;overflow:hidden;border:1px solid rgba(99,102,241,0.1);">
      <div style="padding:12px 16px;border-bottom:1px solid #0f172a;">
        <h2 style="color:#e2e8f0;font-size:14px;font-weight:700;margin:0;">Category Scores</h2>
      </div>
      <table style="width:100%;border-collapse:collapse;">${categoryRows}</table>
    </div>
    ${issueRows ? `
    <div style="background:#1e293b;border-radius:12px;margin-bottom:24px;overflow:hidden;border:1px solid rgba(99,102,241,0.1);">
      <div style="padding:12px 16px;border-bottom:1px solid #0f172a;">
        <h2 style="color:#e2e8f0;font-size:14px;font-weight:700;margin:0;">Top Issues to Fix</h2>
      </div>
      <table style="width:100%;border-collapse:collapse;">${issueRows}</table>
    </div>` : ''}
    <div style="text-align:center;margin-bottom:32px;">
      <a href="${shareUrl}" style="display:inline-block;background:#6366f1;color:#fff;font-weight:700;font-size:14px;padding:14px 32px;border-radius:10px;text-decoration:none;">View Full Report →</a>
    </div>
    <div style="text-align:center;color:#334155;font-size:11px;">
      <p>ScanoraAI — AI-powered website audit platform</p>
      <p><a href="https://scanoraai.com/dashboard" style="color:#475569;">View all your audits →</a></p>
    </div>
  </div>
</body>
</html>`;
}
