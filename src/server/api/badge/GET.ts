/**
 * GET /api/badge?url=<encoded-url>
 *
 * Returns an SVG score badge for the most recent audit of the given URL.
 * Designed for embedding in README files, websites, or email signatures.
 *
 * Query params:
 *   url   (required) — the audited URL, URL-encoded
 *   style (optional) — "flat" (default) | "for-the-badge" | "plastic"
 *
 * Response: image/svg+xml with Cache-Control: public, max-age=3600
 *
 * If no audit exists for the URL, returns a "not audited" grey badge.
 * If the audit has expired, returns a "stale" amber badge.
 *
 * Security:
 *   - URL is validated before the DB query (must be http/https, ≤2048 chars)
 *   - All user-supplied strings are XML-escaped before insertion into SVG
 *   - No user content is reflected as HTML — SVG only
 */
import type { Request, Response } from 'express';
import { eq, desc } from 'drizzle-orm';
import { db } from '../../db/client.js';
import { auditResults } from '../../db/schema.js';

// ─── XML-escape helper ────────────────────────────────────────────────────────

function xe(s: string): string {
  return s
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

// ─── Score → colour ───────────────────────────────────────────────────────────

function scoreToColor(score: number): string {
  if (score >= 80) return '#22c55e'; // green
  if (score >= 60) return '#f59e0b'; // amber
  return '#ef4444';                  // red
}

function scoreToLabel(score: number): string {
  if (score >= 80) return 'great';
  if (score >= 60) return 'ok';
  return 'poor';
}

// ─── SVG builders ─────────────────────────────────────────────────────────────

function buildBadge(leftText: string, rightText: string, rightColor: string): string {
  const lw = Math.max(leftText.length * 6.5 + 16, 60);
  const rw = Math.max(rightText.length * 6.5 + 16, 44);
  const w  = lw + rw;
  const h  = 20;

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" role="img" aria-label="${xe(leftText)}: ${xe(rightText)}">
  <title>${xe(leftText)}: ${xe(rightText)}</title>
  <linearGradient id="s" x2="0" y2="100%">
    <stop offset="0" stop-color="#bbb" stop-opacity=".1"/>
    <stop offset="1" stop-opacity=".1"/>
  </linearGradient>
  <clipPath id="r">
    <rect width="${w}" height="${h}" rx="3" fill="#fff"/>
  </clipPath>
  <g clip-path="url(#r)">
    <rect width="${lw}" height="${h}" fill="#555"/>
    <rect x="${lw}" width="${rw}" height="${h}" fill="${xe(rightColor)}"/>
    <rect width="${w}" height="${h}" fill="url(#s)"/>
  </g>
  <g fill="#fff" text-anchor="middle" font-family="DejaVu Sans,Verdana,Geneva,sans-serif" font-size="11">
    <text x="${lw / 2 + 1}" y="15" fill="#010101" fill-opacity=".3">${xe(leftText)}</text>
    <text x="${lw / 2}" y="14">${xe(leftText)}</text>
    <text x="${lw + rw / 2 + 1}" y="15" fill="#010101" fill-opacity=".3">${xe(rightText)}</text>
    <text x="${lw + rw / 2}" y="14">${xe(rightText)}</text>
  </g>
</svg>`;
}

// ─── Handler ──────────────────────────────────────────────────────────────────

export default async function handler(req: Request, res: Response): Promise<void> {
  const rawUrl = typeof req.query.url === 'string' ? req.query.url.trim() : '';

  // Validate URL
  let parsedUrl: URL;
  try {
    parsedUrl = new URL(rawUrl);
    if (!['http:', 'https:'].includes(parsedUrl.protocol)) throw new Error('bad protocol');
    if (rawUrl.length > 2048) throw new Error('too long');
  } catch {
    res.setHeader('Content-Type', 'image/svg+xml');
    res.setHeader('Cache-Control', 'public, max-age=300');
    res.send(buildBadge('ScanoraAI', 'invalid url', '#94a3b8'));
    return;
  }

  const normalizedUrl = parsedUrl.origin + parsedUrl.pathname;

  try {
    const rows = await db
      .select({ overallScore: auditResults.overallScore, expiresAt: auditResults.expiresAt })
      .from(auditResults)
      .where(eq(auditResults.url, normalizedUrl))
      .orderBy(desc(auditResults.scannedAt))
      .limit(1);

    res.setHeader('Content-Type', 'image/svg+xml');
    res.setHeader('X-Content-Type-Options', 'nosniff');

    if (rows.length === 0) {
      res.setHeader('Cache-Control', 'public, max-age=300');
      res.send(buildBadge('ScanoraAI', 'not audited', '#94a3b8'));
      return;
    }

    const row = rows[0]!;
    const expired = row.expiresAt ? new Date(row.expiresAt) < new Date() : false;

    if (expired) {
      res.setHeader('Cache-Control', 'public, max-age=300');
      res.send(buildBadge('ScanoraAI', 'stale audit', '#f59e0b'));
      return;
    }

    // A row with no stored score is not a 0/100 site. Publish "not scored"
    // rather than a zero the badge never measured.
    if (row.overallScore == null) {
      res.setHeader('Cache-Control', 'public, max-age=300');
      res.send(buildBadge('ScanoraAI', 'not scored', '#94a3b8'));
      return;
    }

    const score = row.overallScore;
    const color = scoreToColor(score);
    const label = `${score}/100 · ${scoreToLabel(score)}`;

    res.setHeader('Cache-Control', 'public, max-age=3600');
    res.send(buildBadge('ScanoraAI score', label, color));
  } catch (err) {
    console.error(JSON.stringify({
      event: 'badge.error',
      error: err instanceof Error ? err.message : String(err),
    }));
    res.setHeader('Content-Type', 'image/svg+xml');
    res.setHeader('Cache-Control', 'public, max-age=60');
    res.send(buildBadge('ScanoraAI', 'error', '#94a3b8'));
  }
}
