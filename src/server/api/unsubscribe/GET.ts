/**
 * GET /api/unsubscribe?token=...
 *
 * One-click unsubscribe from audit emails.
 * No login required — token is self-contained.
 * Renders a simple HTML confirmation page.
 */
import type { Request, Response } from 'express';
import { optOutByToken } from '../../audit-email-prefs.js';

export default async function handler(req: Request, res: Response): Promise<void> {
  const token = typeof req.query.token === 'string' ? req.query.token.trim() : '';

  const html = (title: string, message: string, color: string) => `<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width,initial-scale=1">
  <title>${title} — ScanoraAI</title>
</head>
<body style="margin:0;padding:0;background:#0f172a;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif;display:flex;align-items:center;justify-content:center;min-height:100vh;">
  <div style="max-width:480px;padding:40px 24px;text-align:center;">
    <h1 style="background:linear-gradient(135deg,#6366f1,#a763f1);-webkit-background-clip:text;-webkit-text-fill-color:transparent;font-size:22px;font-weight:900;margin:0 0 16px;">ScanoraAI</h1>
    <div style="background:#1e293b;border-radius:16px;padding:32px;border:1px solid ${color}44;">
      <p style="font-size:28px;margin:0 0 12px;">✓</p>
      <h2 style="color:${color};font-size:18px;font-weight:700;margin:0 0 12px;">${title}</h2>
      <p style="color:#94a3b8;font-size:14px;line-height:1.6;margin:0 0 24px;">${message}</p>
      <a href="https://scanoraai.com" style="display:inline-block;background:#6366f1;color:#fff;font-weight:600;font-size:13px;padding:10px 24px;border-radius:8px;text-decoration:none;">
        Back to ScanoraAI
      </a>
    </div>
  </div>
</body>
</html>`;

  if (!token) {
    res.status(400).send(html('Invalid Link', 'This unsubscribe link is invalid or has expired.', '#ef4444'));
    return;
  }

  try {
    const result = await optOutByToken(token);
    if (!result.ok) {
      res.status(400).send(html('Invalid Link', 'This unsubscribe link is invalid or has already been used.', '#ef4444'));
      return;
    }
    if (result.alreadyOptedOut) {
      res.send(html('Already Unsubscribed', "You've already been removed from audit emails. You won't receive any more.", '#10b981'));
      return;
    }
    res.send(html('Unsubscribed', "You've been removed from audit report emails. You won't receive any more automatic audit emails from ScanoraAI.", '#10b981'));
  } catch {
    res.status(500).send(html('Something went wrong', 'Please try again or contact support@scanoraai.com.', '#ef4444'));
  }
}
