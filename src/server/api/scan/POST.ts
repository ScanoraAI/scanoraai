/**
 * POST /api/scan
 *
 * Public lead-gen scanner — Tier 1 of the two-tier architecture.
 *
 * Security model:
 *   - No authentication required (public endpoint)
 *   - Rate-limited by IP+URL combination (5 requests/hour per IP)
 *   - 10-minute in-memory cache keyed by normalised URL (shared across IPs)
 *   - GOOGLE_PSI_API_KEY read only in backend via getSecret() — never sent to client
 *   - Response is a teaser only — no patches, no deploys, no engine involvement
 *
 * Request body:
 *   { "url": "https://prospect-site.com" }
 *
 * Response 200:
 *   {
 *     url: string,
 *     scannedAt: string,           // ISO timestamp
 *     cached: boolean,
 *     overallScore: number,        // 0–100
 *     scores: { performance, seo, accessibility, bestPractices },
 *     topSignals: Signal[],        // 3–5 highest-impact issues
 *     disclaimer: string,          // always present
 *     cta: { label, href }         // "book a rebuild" CTA
 *   }
 *
 * Response 400: invalid URL
 * Response 429: rate limit exceeded
 * Response 502: PSI upstream error
 */

import type { Request, Response } from 'express';
import { getSecret } from '#airo/secrets';
import { isValidWebUrl } from '../../../lib/url-validation.js';

// ── Types ─────────────────────────────────────────────────────────────────────

interface Signal {
  id: string;
  title: string;
  severity: 'critical' | 'warning' | 'info';
  category: 'performance' | 'seo' | 'accessibility' | 'best-practices';
  description: string;
}

interface ScanResult {
  url: string;
  scannedAt: string;
  cached: boolean;
  overallScore: number;
  scores: {
    performance: number;
    seo: number;
    accessibility: number;
    bestPractices: number;
  };
  topSignals: Signal[];
  disclaimer: string;
  cta: { label: string; href: string };
}

// ── In-memory cache (10-min TTL, keyed by normalised URL) ────────────────────

interface CacheEntry {
  result: ScanResult;
  expiresAt: number;
}

const cache = new Map<string, CacheEntry>();
const CACHE_TTL_MS = 10 * 60 * 1000;

function getCached(url: string): ScanResult | null {
  const entry = cache.get(url);
  if (!entry) return null;
  if (Date.now() > entry.expiresAt) {
    cache.delete(url);
    return null;
  }
  return { ...entry.result, cached: true };
}

function setCache(url: string, result: ScanResult): void {
  cache.set(url, { result, expiresAt: Date.now() + CACHE_TTL_MS });
  // Evict stale entries lazily to prevent unbounded growth
  if (cache.size > 500) {
    const now = Date.now();
    for (const [k, v] of cache) {
      if (now > v.expiresAt) cache.delete(k);
    }
  }
}

// ── Rate limiter (5 req/hour per IP+URL combination) ─────────────────────────

interface RateBucket {
  count: number;
  resetAt: number;
}

const rateBuckets = new Map<string, RateBucket>();
const RATE_WINDOW_MS = 60 * 60 * 1000; // 1 hour
const RATE_MAX = 5;

function checkScanRateLimit(ip: string, url: string): { allowed: boolean; retryAfterSecs: number } {
  const key = `${ip}::${url}`;
  const now = Date.now();
  const bucket = rateBuckets.get(key);

  if (!bucket || now > bucket.resetAt) {
    rateBuckets.set(key, { count: 1, resetAt: now + RATE_WINDOW_MS });
    return { allowed: true, retryAfterSecs: 0 };
  }

  if (bucket.count >= RATE_MAX) {
    return { allowed: false, retryAfterSecs: Math.ceil((bucket.resetAt - now) / 1000) };
  }

  bucket.count++;
  return { allowed: true, retryAfterSecs: 0 };
}

// ── PSI score helper ──────────────────────────────────────────────────────────

function psiScore(raw: unknown, fallback = 0): number {
  const n = typeof raw === 'number' ? raw : parseFloat(String(raw ?? ''));
  if (!Number.isFinite(n)) return fallback;
  return Math.max(0, Math.min(100, Math.round(n * 100)));
}

// ── PSI audit → Signal mapper ─────────────────────────────────────────────────

const CATEGORY_MAP: Record<string, Signal['category']> = {
  'speed-index': 'performance',
  'first-contentful-paint': 'performance',
  'largest-contentful-paint': 'performance',
  'total-blocking-time': 'performance',
  'cumulative-layout-shift': 'performance',
  'render-blocking-resources': 'performance',
  'unused-javascript': 'performance',
  'unused-css-rules': 'performance',
  'uses-optimized-images': 'performance',
  'uses-responsive-images': 'performance',
  'document-title': 'seo',
  'meta-description': 'seo',
  'link-text': 'seo',
  'crawlable-anchors': 'seo',
  'is-crawlable': 'seo',
  'robots-txt': 'seo',
  'image-alt': 'accessibility',
  'label': 'accessibility',
  'color-contrast': 'accessibility',
  'heading-order': 'accessibility',
  'uses-https': 'best-practices',
  'no-vulnerable-libraries': 'best-practices',
  'csp-xss': 'best-practices',
};

function auditToSignal(id: string, audit: Record<string, unknown>): Signal | null {
  // Only surface failed/warning audits
  const score = typeof audit.score === 'number' ? audit.score : null;
  if (score === null || score >= 0.9) return null;

  const severity: Signal['severity'] = score === 0 ? 'critical' : score < 0.5 ? 'warning' : 'info';
  const category: Signal['category'] = CATEGORY_MAP[id] ?? 'best-practices';
  const title = typeof audit.title === 'string' ? audit.title : id;
  const description = typeof audit.description === 'string'
    ? audit.description.replace(/\[.*?\]\(.*?\)/g, '').trim().slice(0, 200)
    : 'Review this item to improve your site.';

  return { id, title, severity, category, description };
}

// ── Main handler ──────────────────────────────────────────────────────────────

export default async function handler(req: Request, res: Response): Promise<void> {
  // 1. Validate body shape
  const body = req.body;
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    res.status(400).json({ error: 'Request body must be a JSON object.' });
    return;
  }

  const rawUrl = typeof body.url === 'string' ? body.url : '';
  const validation = isValidWebUrl(rawUrl);
  if (!validation.valid) {
    res.status(400).json({ error: validation.reason ?? 'Invalid URL.' });
    return;
  }

  const url = validation.normalized;
  const ip = (req.headers['x-forwarded-for'] as string | undefined)?.split(',')[0]?.trim()
    ?? req.socket.remoteAddress
    ?? 'unknown';

  // 2. Check cache first (before rate limiting — cached hits don't count)
  const cached = getCached(url);
  if (cached) {
    res.status(200).json(cached);
    return;
  }

  // 3. Rate limit (IP + URL)
  const { allowed, retryAfterSecs } = checkScanRateLimit(ip, url);
  if (!allowed) {
    res.setHeader('Retry-After', String(retryAfterSecs));
    res.status(429).json({
      error: `Rate limit exceeded. You can scan this URL again in ${Math.ceil(retryAfterSecs / 60)} minute(s).`,
      retryAfterSecs,
    });
    return;
  }

  // 4. Call Google PageSpeed Insights
  const apiKey = String(getSecret('PAGESPEED_API_KEY') ?? '');
  if (!apiKey) {
    res.status(500).json({ error: 'Scanner not configured. Please contact support.' });
    return;
  }

  const psiUrl = new URL('https://www.googleapis.com/pagespeedonline/v5/runPagespeed');
  psiUrl.searchParams.set('url', url);
  psiUrl.searchParams.set('strategy', 'mobile');
  psiUrl.searchParams.set('key', apiKey);
  // Request only the categories we surface
  ['performance', 'seo', 'accessibility', 'best-practices'].forEach((c) =>
    psiUrl.searchParams.append('category', c)
  );

  let psiData: Record<string, unknown>;
  try {
    const psiRes = await fetch(psiUrl.toString(), {
      signal: AbortSignal.timeout(30_000),
    });
    if (!psiRes.ok) {
      const errText = await psiRes.text().catch(() => '');
      console.error(JSON.stringify({ event: 'scan.psi.error', status: psiRes.status, url, errText: errText.slice(0, 200) }));
      res.status(502).json({ error: 'Unable to scan this URL right now. Please try again shortly.' });
      return;
    }
    psiData = await psiRes.json() as Record<string, unknown>;
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    console.error(JSON.stringify({ event: 'scan.psi.fetch.error', url, error: message }));
    res.status(502).json({ error: 'Scanner timed out. Please try again.' });
    return;
  }

  // 5. Extract scores
  const cats = (psiData.lighthouseResult as Record<string, unknown> | undefined)?.categories as Record<string, unknown> | undefined;
  const scores = {
    performance:   psiScore((cats?.performance  as Record<string, unknown> | undefined)?.score),
    seo:           psiScore((cats?.seo          as Record<string, unknown> | undefined)?.score),
    accessibility: psiScore((cats?.accessibility as Record<string, unknown> | undefined)?.score),
    bestPractices: psiScore((cats?.['best-practices'] as Record<string, unknown> | undefined)?.score),
  };
  const overallScore = Math.round(
    (scores.performance + scores.seo + scores.accessibility + scores.bestPractices) / 4
  );

  // 6. Extract top 3–5 signals from Lighthouse audits
  const audits = ((psiData.lighthouseResult as Record<string, unknown> | undefined)?.audits ?? {}) as Record<string, Record<string, unknown>>;
  const signals: Signal[] = Object.entries(audits)
    .map(([id, audit]) => auditToSignal(id, audit))
    .filter((s): s is Signal => s !== null)
    .sort((a, b) => {
      const sev = { critical: 0, warning: 1, info: 2 };
      return sev[a.severity] - sev[b.severity];
    })
    .slice(0, 5);

  // 7. Build and cache result
  const result: ScanResult = {
    url,
    scannedAt: new Date().toISOString(),
    cached: false,
    overallScore,
    scores,
    topSignals: signals,
    disclaimer:
      'This is a free informational scan powered by Google PageSpeed Insights. ' +
      'It is not a managed rebuild and does not include any fixes, patches, or deployments. ' +
      'Scores are indicative only and may differ from a full ScanoraAI managed audit.',
    cta: {
      label: 'Book a Managed Rebuild',
      href: '/pricing',
    },
  };

  setCache(url, result);

  console.log(JSON.stringify({
    event: 'scan.complete',
    url,
    overallScore,
    signalCount: signals.length,
    ip,
  }));

  res.status(200).json(result);
}
