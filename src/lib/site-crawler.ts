/**
 * site-crawler.ts — Bounded internal-page discovery for multi-page audits.
 *
 * WHAT THIS IS:
 *   A single-depth URL discoverer. Given a homepage URL it returns up to
 *   MAX_PAGES candidate URLs to audit, sourced from:
 *     1. Top internal links from the homepage probe (most-linked = most important)
 *     2. /sitemap.xml fallback (for SPAs and link-sparse homepages)
 *
 * WHAT THIS IS NOT:
 *   - Not a recursive crawler. Depth = 1. We never follow links from
 *     discovered pages to further pages.
 *   - Not unbounded. Hard cap at MAX_PAGES = 10, enforced server-side.
 *   - Not a Screaming Frog replacement. Screaming Frog does 100,000+ pages.
 *     We do up to 10. We say so in the UI.
 *
 * HONESTY CONTRACT:
 *   - We report exactly how many pages we discovered and how many we audited.
 *   - If discovery fails (SPA, no sitemap, blocked), we return only the
 *     homepage and explain why in the result metadata.
 *   - We never claim to have "audited the whole site".
 */

export const MAX_PAGES = 10;

/** Non-page / transactional paths never scored as content pages. */
export function isAuditablePage(url: string): boolean {
  try {
    const path = new URL(url).pathname.toLowerCase();
    if (/\.(json|xml|txt|css|js|mjs|map|png|jpe?g|gif|svg|webp|ico|woff2?|ttf|pdf|zip)$/.test(path)) return false;
    if (/(^|\/)(manifest\.json|cart|checkout|admin|api|login|signin|sign-in|signup|register|account|dashboard|wp-admin|wp-json)(\/|$)/.test(path)) return false;
    return true;
  } catch { return false; }
}

export interface DiscoveredUrl {
  url: string;
  /** How this URL was found — affects confidence labeling in the UI. */
  source: 'internal-link' | 'sitemap';
  /** Inbound link count from homepage (0 for sitemap-sourced). */
  linkCount: number;
}

export interface CrawlResult {
  /** The root URL that was probed. Always the first entry. */
  rootUrl: string;
  /** All discovered candidate URLs, including root. Capped at MAX_PAGES. */
  urls: DiscoveredUrl[];
  /** Total internal links found on homepage (before dedup + cap). */
  totalInternalLinks: number;
  /** Total URLs in sitemap (0 if sitemap not used or not found). */
  sitemapUrlCount: number;
  /** True if we fell back to sitemap because homepage had <3 internal links. */
  usedSitemapFallback: boolean;
  /** Human-readable note for the UI — explains discovery method. */
  discoveryNote: string;
}

/**
 * Discover candidate pages for a multi-page audit.
 *
 * @param rootUrl       The homepage URL (already normalised, https://).
 * @param probeLinks    topInternalPaths from the homepage probe result.
 * @param sitemapXml    Raw sitemap.xml text (or null if not fetched).
 */
export function discoverPages(
  rootUrl: string,
  probeLinks: Array<{ path: string; count: number }> | undefined,
  sitemapXml: string | null,
): CrawlResult {
  let origin: string;
  try {
    const u = new URL(rootUrl);
    origin = `${u.protocol}//${u.hostname}${u.port ? ':' + u.port : ''}`;
  } catch {
    origin = rootUrl;
  }

  const seen = new Set<string>();
  const candidates: DiscoveredUrl[] = [];

  // ── Source 1: internal links from homepage probe ──────────────────────────
  // These are the most reliable signal — the site itself is telling us which
  // pages it considers important enough to link from the homepage.
  const linkPaths = probeLinks ?? [];
  const totalInternalLinks = linkPaths.reduce((s, l) => s + l.count, 0);

  // Pre-seed the seen set with both forms of the root URL so we never add
  // it as a candidate (with or without trailing slash).
  seen.add(rootUrl);
  seen.add(rootUrl.endsWith('/') ? rootUrl.slice(0, -1) : rootUrl + '/');

  for (const { path, count } of linkPaths) {
    if (candidates.length >= MAX_PAGES - 1) break; // -1 to leave room for root
    try {
      const abs = new URL(path, origin).href;
      if (!seen.has(abs) && isAuditablePage(abs)) {
        seen.add(abs);
        candidates.push({ url: abs, source: 'internal-link', linkCount: count });
      }
    } catch { /* skip malformed */ }
  }

  // ── Source 2: sitemap.xml fallback ────────────────────────────────────────
  // Used when the homepage is link-sparse (SPA shell, hero-only landing page,
  // or a site that uses JS navigation without real <a href> tags).
  // We only activate this if we found fewer than 3 pages from internal links.
  let sitemapUrlCount = 0;
  let usedSitemapFallback = false;

  if (candidates.length < 3 && sitemapXml) {
    const sitemapUrls = parseSitemapUrls(sitemapXml, origin);
    sitemapUrlCount = sitemapUrls.length;

    if (sitemapUrls.length > 0) {
      usedSitemapFallback = true;
      for (const url of sitemapUrls) {
        if (candidates.length >= MAX_PAGES - 1) break;
        if (!seen.has(url) && isAuditablePage(url)) {
          seen.add(url);
          candidates.push({ url, source: 'sitemap', linkCount: 0 });
        }
      }
    }
  }

  // ── Build final list: root always first ───────────────────────────────────
  const rootEntry: DiscoveredUrl = { url: rootUrl, source: 'internal-link', linkCount: 0 };
  const urls = [rootEntry, ...candidates];

  // ── Discovery note ────────────────────────────────────────────────────────
  const pageCount = urls.length;
  let discoveryNote: string;
  if (pageCount === 1) {
    discoveryNote = usedSitemapFallback
      ? 'Sitemap found but contained no additional pages to audit.'
      : 'No internal links found on homepage — only the homepage was audited. This is common for single-page apps or link-sparse landing pages.';
  } else if (usedSitemapFallback) {
    discoveryNote = `Discovered ${pageCount - 1} additional page${pageCount - 1 === 1 ? '' : 's'} from sitemap.xml (homepage had fewer than 3 internal links).`;
  } else {
    discoveryNote = `Discovered ${pageCount - 1} additional page${pageCount - 1 === 1 ? '' : 's'} from homepage internal links.`;
  }

  return {
    rootUrl,
    urls,
    totalInternalLinks,
    sitemapUrlCount,
    usedSitemapFallback,
    discoveryNote,
  };
}

/**
 * Parse a sitemap.xml (or sitemap index) and return up to MAX_PAGES
 * absolute URLs that belong to the same origin.
 *
 * Handles:
 *   - Standard <urlset><url><loc> sitemaps
 *   - <sitemapindex> (we read the first-level <loc> entries as URLs,
 *     not as nested sitemaps — we don't recurse into sub-sitemaps)
 *
 * We deliberately do NOT fetch sub-sitemaps. That would require additional
 * network calls and could be unbounded. Depth = 1.
 */
function parseSitemapUrls(xml: string, origin: string): string[] {
  const urls: string[] = [];
  // Match both <loc>...</loc> and <loc> ... </loc> (whitespace-tolerant).
  const locRe = /<loc>\s*([^<\s]+)\s*<\/loc>/gi;
  let m: RegExpExecArray | null;
  while ((m = locRe.exec(xml)) !== null) {
    const raw = m[1]?.trim();
    if (!raw) continue;
    try {
      const u = new URL(raw);
      // Only include URLs on the same origin.
      const uOrigin = `${u.protocol}//${u.hostname}${u.port ? ':' + u.port : ''}`;
      if (uOrigin !== origin) continue;
      // Skip the root path — we already have it.
      if (u.pathname === '/' || u.pathname === '') continue;
      urls.push(u.href);
      if (urls.length >= MAX_PAGES) break;
    } catch { /* skip malformed */ }
  }
  return urls;
}
