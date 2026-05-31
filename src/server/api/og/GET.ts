/**
 * GET /api/og
 *
 * Dynamic Open Graph image generator. Returns a 1200×630 SVG (served as
 * image/svg+xml) so every social share card has a real preview image.
 *
 * Query params (all optional):
 *   title       — page/report title (max 80 chars, truncated with ellipsis)
 *   description — subtitle line (max 120 chars)
 *   score       — numeric score 0–100 (shows a score badge when present)
 *   url         — audited URL (shown in small text at bottom)
 *
 * Design: dark background (#0f0f1a), indigo primary (#6366f1), accent (#f1ee63).
 * No external fonts or images — uses system-safe font stack so it renders
 * correctly in all social crawlers without network requests.
 *
 * Alpine/musl safe: pure string concatenation, zero native addons.
 */
import type { Request, Response } from 'express';

function esc(s: string): string {
  return s
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function truncate(s: string, max: number): string {
  if (s.length <= max) return s;
  return s.slice(0, max - 1) + '…';
}

function scoreColor(score: number): string {
  if (score >= 90) return '#22c55e';
  if (score >= 70) return '#f1ee63';
  if (score >= 50) return '#f97316';
  return '#ef4444';
}

export default function handler(req: Request, res: Response): void {
  const rawTitle       = String(req.query.title       ?? 'AI-Powered Website Audit');
  const rawDescription = String(req.query.description ?? 'Lighthouse + 18 verified sources. AI-ranked fix list. Free, instant, no signup.');
  const rawScore       = req.query.score !== undefined ? Number(req.query.score) : null;
  const rawUrl         = req.query.url !== undefined ? String(req.query.url) : null;

  const title       = esc(truncate(rawTitle, 80));
  const description = esc(truncate(rawDescription, 120));
  const scoreVal    = rawScore !== null && !isNaN(rawScore) ? Math.max(0, Math.min(100, Math.round(rawScore))) : null;
  const auditedUrl  = rawUrl ? esc(truncate(rawUrl, 60)) : null;

  // Score badge — only rendered when ?score= is provided
  const scoreBadge = scoreVal !== null ? `
    <rect x="900" y="180" width="200" height="200" rx="24" fill="${scoreColor(scoreVal)}18" stroke="${scoreColor(scoreVal)}" stroke-width="2"/>
    <text x="1000" y="265" font-family="system-ui,-apple-system,sans-serif" font-size="72" font-weight="900" fill="${scoreColor(scoreVal)}" text-anchor="middle" dominant-baseline="middle">${scoreVal}</text>
    <text x="1000" y="325" font-family="system-ui,-apple-system,sans-serif" font-size="18" font-weight="600" fill="${scoreColor(scoreVal)}cc" text-anchor="middle">/100</text>
  ` : '';

  // Audited URL line — only rendered when ?url= is provided
  const urlLine = auditedUrl ? `
    <text x="60" y="570" font-family="system-ui,-apple-system,sans-serif" font-size="20" fill="#475569">${auditedUrl}</text>
  ` : '';

  // Title wrapping: split at ~42 chars for line 1, rest on line 2
  let titleLine1 = title;
  let titleLine2 = '';
  if (title.length > 42) {
    const breakAt = title.lastIndexOf(' ', 42);
    if (breakAt > 20) {
      titleLine1 = title.slice(0, breakAt);
      titleLine2 = title.slice(breakAt + 1);
    }
  }

  const titleY1 = titleLine2 ? 260 : 290;
  const titleY2 = titleY1 + 72;

  const svg = `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630" viewBox="0 0 1200 630">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%"   stop-color="#0a0a14"/>
      <stop offset="100%" stop-color="#0f0f1e"/>
    </linearGradient>
    <linearGradient id="glow" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0%"   stop-color="#6366f1" stop-opacity="0.25"/>
      <stop offset="100%" stop-color="#a763f1" stop-opacity="0.05"/>
    </linearGradient>
  </defs>

  <!-- Background -->
  <rect width="1200" height="630" fill="url(#bg)"/>

  <!-- Subtle top glow strip -->
  <rect x="0" y="0" width="1200" height="3" fill="#6366f1" opacity="0.9"/>

  <!-- Glow blob top-left -->
  <ellipse cx="200" cy="150" rx="300" ry="200" fill="url(#glow)" opacity="0.4"/>

  <!-- Grid dots pattern (decorative) -->
  <pattern id="dots" x="0" y="0" width="40" height="40" patternUnits="userSpaceOnUse">
    <circle cx="1" cy="1" r="1" fill="#6366f1" opacity="0.08"/>
  </pattern>
  <rect width="1200" height="630" fill="url(#dots)"/>

  <!-- Logo wordmark -->
  <text x="60" y="90" font-family="system-ui,-apple-system,sans-serif" font-size="28" font-weight="800" fill="#6366f1" letter-spacing="-0.5">Scanora</text>
  <text x="178" y="90" font-family="system-ui,-apple-system,sans-serif" font-size="28" font-weight="800" fill="#f1f5f9" letter-spacing="-0.5">AI</text>

  <!-- Engine badge -->
  <rect x="60" y="108" width="190" height="26" rx="6" fill="#6366f108" stroke="#6366f130" stroke-width="1"/>
  <text x="155" y="125" font-family="system-ui,-apple-system,sans-serif" font-size="12" font-weight="600" fill="#818cf8" text-anchor="middle">18 verified sources · free audit</text>

  <!-- Title line 1 -->
  <text x="60" y="${titleY1}" font-family="system-ui,-apple-system,sans-serif" font-size="60" font-weight="900" fill="#f1f5f9" letter-spacing="-1.5">${titleLine1}</text>
  ${titleLine2 ? `<text x="60" y="${titleY2}" font-family="system-ui,-apple-system,sans-serif" font-size="60" font-weight="900" fill="#f1f5f9" letter-spacing="-1.5">${titleLine2}</text>` : ''}

  <!-- Description -->
  <text x="60" y="${titleLine2 ? titleY2 + 60 : titleY1 + 60}" font-family="system-ui,-apple-system,sans-serif" font-size="26" font-weight="400" fill="#94a3b8">${description}</text>

  <!-- Score badge (conditional) -->
  ${scoreBadge}

  <!-- Bottom bar -->
  <rect x="0" y="590" width="1200" height="40" fill="#6366f108"/>
  <text x="60" y="616" font-family="system-ui,-apple-system,sans-serif" font-size="18" font-weight="600" fill="#6366f1">scanoraai.com</text>
  <text x="1140" y="616" font-family="system-ui,-apple-system,sans-serif" font-size="18" font-weight="500" fill="#475569" text-anchor="end">Free · Instant · No signup</text>

  <!-- Audited URL (conditional) -->
  ${urlLine}
</svg>`;

  res
    .set('Content-Type', 'image/svg+xml')
    .set('Cache-Control', 'public, max-age=3600, s-maxage=86400')
    .set('Vary', 'Accept')
    .send(svg);
}
