/**
 * Centralized site-URL resolution + preview-domain detection.
 *
 * Why this exists:
 * - Canonical URLs and OG image URLs were hardcoded across pages, mixing
 *   `scanora.c37` and a typo'd `scanora.c37`. That broke social previews
 *   and split SEO signal between two domains.
 * - The preview deployment (*.airoapp.ai / *.preview.c37.airoapp.ai) is
 *   publicly reachable. Without a `noindex` it gets indexed before the
 *   real custom domain ships, creating duplicate-content liability.
 *
 * Resolution order (client + server safe):
 *   1. import.meta.env.VITE_SITE_URL (build-time override)
 *   2. window.location.origin (browser)
 *   3. https://scanoraai.com (SSR fallback)
 *
 * When a real custom domain is attached, set VITE_SITE_URL at build time
 * (or PUBLIC_URL on the server) and every canonical/OG URL updates.
 */

const FALLBACK_ORIGIN = 'https://scanoraai.com';

/** Build-time override injected by Vite. Stays undefined unless explicitly set. */
function envSiteUrl(): string | undefined {
  // import.meta.env is replaced at build time; safe in both client and SSR.
  const v = (import.meta as unknown as { env?: Record<string, string | undefined> }).env?.VITE_SITE_URL;
  return v && v.length > 0 ? v.replace(/\/+$/, '') : undefined;
}

/** Returns the absolute origin (no trailing slash) for the current site. */
export function getSiteUrl(): string {
  const env = envSiteUrl();
  if (env) return env;
  // Server-side: read PUBLIC_URL / SITE_URL from process.env (set by cPanel / Railway)
  if (typeof process !== 'undefined' && process.env) {
    const pub = process.env.PUBLIC_URL || process.env.SITE_URL;
    if (pub && pub.length > 0) return pub.replace(/\/+$/, '');
  }
  if (typeof window !== 'undefined' && window.location?.origin) {
    return window.location.origin;
  }
  return FALLBACK_ORIGIN;
}

/**
 * Build an absolute URL for a path on this site.
 * Pass `/about` and you get `https://example.com/about`.
 */
export function siteUrl(path: string = ''): string {
  const base = getSiteUrl();
  if (!path) return base;
  return `${base}${path.startsWith('/') ? path : `/${path}`}`;
}

/** Canonical OG image URL — single source of truth.
 *
 * Points to the dynamic /api/og endpoint which generates a branded SVG
 * image at request time. Accepts optional query params (title, description,
 * score, url) for per-page customisation — see src/server/api/og/GET.ts.
 *
 * Falls back gracefully: if /api/og is unreachable, social crawlers will
 * show no image rather than a broken one.
 */
export function ogImageUrl(params?: { title?: string; description?: string; score?: number; url?: string }): string {
  const base = siteUrl('/api/og');
  if (!params) return base;
  const qs = new URLSearchParams();
  if (params.title)       qs.set('title',       params.title);
  if (params.description) qs.set('description', params.description);
  if (params.score !== undefined) qs.set('score', String(params.score));
  if (params.url)         qs.set('url',          params.url);
  const q = qs.toString();
  return q ? `${base}?${q}` : base;
}

/**
 * True when the current host is a preview/staging deployment that should
 * NOT be indexed by search engines. Matches:
 *   - *.airoapp.ai (builder previews, draft deployments)
 *   - test.scanoraai.com / staging.scanoraai.com / *.staging.scanoraai.com
 *     (cPanel pre-prod test subdomains)
 *
 * The production host is exactly `scanoraai.com` or `www.scanoraai.com`.
 * Anything else under scanoraai.com is treated as non-prod and noindexed,
 * which prevents duplicate-content competition with the real domain.
 *
 * Returns false during SSR (no `window`) — server-side noindex is handled
 * via response headers when needed.
 */
export function isPreviewHost(): boolean {
  if (typeof window === 'undefined') return false;
  const host = window.location.hostname.toLowerCase();
  // 1) Builder/preview deployments
  if (host.endsWith('.airoapp.ai') || host === 'airoapp.ai') return true;
  // 2) Production hosts — explicitly indexable
  if (host === 'scanoraai.com' || host === 'www.scanoraai.com') return false;
  // 3) Any other *.scanoraai.com subdomain (test, staging, dev) → noindex
  if (host.endsWith('.scanoraai.com')) return true;
  // 4) localhost / 127.0.0.1 → noindex (defensive)
  if (host === 'localhost' || host === '127.0.0.1' || host.endsWith('.local')) return true;
  return false;
}
