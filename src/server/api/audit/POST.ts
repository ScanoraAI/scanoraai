import type { Request, Response as ExpressResponse } from 'express';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { generateAuditReport } from '../../../lib/ai-engine.js';
import type { RealProbeData } from '../../../lib/ai-engine.js';
import type { LighthouseMetrics } from '../../../lib/pagespeed.js';
import { computeDelta, saveHistory } from '../../../lib/audit-history.js';
import { isValidWebUrl } from '../../../lib/url-validation.js';
import { evaluatePreScanGate } from '../../../lib/pre-scan-gate.js';
import { generateAuditId, saveAudit } from '../../audit-store.js';
import { getServerLocation } from '../../lib/server-location.js';
import { checkRateLimit } from '../../lib/rate-limiter.js';
import { safeFetch, SsrfError } from '../../lib/ssrf-guard.js';
import { PinnedRequestError } from '../../lib/pinned-request.js';

// ─── Types ────────────────────────────────────────────────────────────────────

interface RealProbeResult extends RealProbeData {
  parked: boolean;
  blockedByRobots: boolean;
  h1Count: number;
  imageCount: number;
  contentLength: number;
  hasCanonical: boolean;
  hasOgTags: boolean;
  hasSchema: boolean;
  hasViewportMeta: boolean;
  robotsNoindex: boolean;
  // robots.txt signals
  hasRobotsTxt: boolean;
  robotsDisallowsAll: boolean;
  robotsDisallowsCrawlers: boolean;
  // sitemap signals
  hasSitemap: boolean;
  sitemapFoundViaRobots: boolean;
  sitemapUrlCount: number;
  // security / header signals
  hasXFrameOptions: boolean;
  hasContentSecurityPolicy: boolean;
  hasStrictTransportSecurity: boolean;
  hasReferrerPolicy: boolean;
  hasPermissionsPolicy: boolean;
  hasXContentTypeOptions: boolean;
  hasCrossOriginOpenerPolicy: boolean;
  // redirect chain
  redirectChainLength: number;
  // link signals
  internalLinkCount: number;
  externalLinkCount: number;
  /** Top internal paths by inbound-link frequency — used by site-crawler. */
  topInternalPaths?: Array<{ path: string; count: number }>;
  /** Raw sitemap.xml text — passed to site-crawler for SPA fallback. */
  sitemapXml?: string | null;
  hasAltTextOnAllImages: boolean;
  imagesWithoutAlt: number;
  // ── Liveness pre-flight signals (Wave 5 — engine enhancement) ─────────────
  /** True when the engine had to fall back to www.<host> to get a response. */
  wwwFallbackUsed: boolean;
  /** True when the engine had to fall back to http:// after https:// failed. */
  httpFallbackUsed: boolean;
  /** Specific failure mode when reachable=false. Helps the UI explain *why*. */
  failureReason: 'dns' | 'timeout' | 'refused' | 'tls' | 'reset' | 'http_error' | 'decode' | 'unknown' | null;
  /**
   * Raw HTML body captured during the probe. Used ONLY by the pre-scan gate
   * to detect for-sale/placeholder/soft-404/empty-shell pages — never sent
   * to clients. Optional because the unreachable-host code paths skip it.
   */
  rawHtml?: string;
  /**
   * True when the raw HTML probe detected a JS-framework shell (React, Next.js,
   * Nuxt, etc.). When true, PSI-derived `renderedMeta` overrides raw-HTML signals.
   * Added in engine v8.3.
   */
  jsRendered?: boolean;
  /**
   * Full response headers as a lowercase-keyed plain object.
   * Used by the tech-detector provider for stack fingerprinting.
   * Never sent to clients.
   */
  responseHeaders?: Record<string, string>;
}

// ─── URL Validation ───────────────────────────────────────────────────────────
// The validator (and its FAKE_TLDS / SINGLE_WORD_BLOCKLIST constants) lives in
// src/lib/url-validation.ts so it can be unit-tested without booting Express.

// ─── Parking / placeholder detection ─────────────────────────────────────────

// Title patterns that ONLY appear on genuine parked/placeholder pages.
// Must be highly specific — never match real site titles.
const PARKING_TITLE_PATTERNS = [
  /^domain\s*(is\s*)?(for\s*sale|parking|parked)$/i,
  /^buy\s+this\s+domain$/i,
  /^this\s+domain\s+is\s+for\s+sale$/i,
  /^under\s+construction$/i,
  /^website\s+coming\s+soon$/i,
  /^coming\s+soon$/i,
  /^this\s+site\s+is\s+under\s+construction$/i,
  /^default\s+web\s+site\s+page$/i,
  /^welcome\s+to\s+nginx[!.]?$/i,
  /^apache\s+http\s+server\s+test\s+page$/i,
  /^it\s+works!$/i,
  /^test\s+page\s+for\s+the\s+nginx/i,
  /^iis\s+windows\s+server$/i,
  // Hosting-default / registrar-default page titles
  /^future\s+home\s+of\s+something\s+(quite\s+)?cool$/i,    // cPanel default
  /^web\s+hosting\s*[-—|]\s*courtesy\s+of/i,                // Plesk default
  /^plesk\s+default\s+page$/i,
  /^hostinger\s*-\s*coming\s+soon$/i,
  /^godaddy\s*[-—|]\s*coming\s+soon$/i,
  /^this\s+website\s+is\s+(parked|under\s+construction)/i,
  /^domain\s+default\s+page$/i,
  /^account\s+suspended$/i,                                  // shared-hosting suspended account
  /^bandwidth\s+limit\s+exceeded$/i,
  /^example\s+domain$/i,                                     // example.com itself (RFC-reserved)
];

// Body patterns — only match content that is EXCLUSIVELY found on parking pages.
// Never include patterns that could appear as links/ads on real sites (e.g. registrar promo links).
const PARKING_BODY_PATTERNS = [
  // Parking service scripts/iframes embedded in the page body
  /src=["'][^"']*parkingcrew\.net/i,
  /src=["'][^"']*bodis\.com\/park/i,
  /src=["'][^"']*sedo\.com\/search/i,
  /src=["'][^"']*above\.com/i,                              // Above.com / Trellian parking
  /src=["'][^"']*dnsrsearch\.com/i,                         // Trafficclub parking
  /src=["'][^"']*voodoo\.rentals/i,                         // Uniregistry/Voodoo Market
  /sedoparking|parkingcrew|bodisparking/i,                  // any reference (script/link/text)
  // Explicit for-sale landing page phrases (full sentences, not fragments)
  />\s*this\s+domain\s+is\s+for\s+sale\s*</i,
  />\s*buy\s+this\s+domain\s+name\s*</i,
  />\s*this\s+domain\s+may\s+be\s+for\s+sale\s*</i,
  />\s*this\s+domain\s+has\s+expired\s*</i,
  />\s*the\s+domain\s+name\s+\S+\s+is\s+for\s+sale\s*</i,
  />\s*make\s+(an\s+)?offer\s+on\s+this\s+domain\s*</i,
  />\s*inquire\s+about\s+this\s+domain\s*</i,
  // Registrar parking redirect pages (full-page, not sidebar ads)
  /underconstruction\.page/i,
  // Server default test pages — these have very distinctive full-page content
  /welcome\s+to\s+nginx[!.]\s*<\/h1>/i,
  /apache\s+http\s+server\s+test\s+page.*<\/h1>/i,
  // cPanel / Plesk / shared-hosting default
  />\s*future\s+home\s+of\s+something\s+(quite\s+)?cool\s*</i,
  />\s*web\s+server('?s)?\s+default\s+page\s*</i,
  // Account suspended / bandwidth exceeded pages
  />\s*this\s+account\s+has\s+been\s+suspended\s*</i,
  />\s*bandwidth\s+limit\s+exceeded\s*</i,
];

// Single-word vocabulary that, in *high density*, indicates a parking page
// even when individual phrases don't match. We count occurrences and require
// the page body to be small enough that the words dominate (signal density).
const PARKING_VOCAB_TOKENS = [
  'this domain', 'buy this', 'for sale', 'make an offer', 'domain inquiry',
  'related links', 'sponsored listings', 'related searches',
  'coming soon', 'under construction', 'parked',
];

/** Strip HTML tags and collapse whitespace for vocabulary scoring. */
function htmlToText(html: string): string {
  return html
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function isParkedPage(title: string | null, html: string, contentLength: number): boolean {
  // 1. Title-only test — if the title itself is a known parking title, it's parked
  //    regardless of how much body content the page has. (A real site never has
  //    a `<title>This Domain is For Sale</title>`.)
  if (title && PARKING_TITLE_PATTERNS.some(p => p.test(title.trim()))) return true;

  // 2. Body-pattern test — these patterns are deliberately specific enough that
  //    matching ONE is conclusive (e.g. an embedded parkingcrew.net iframe, a
  //    "this domain is for sale" full-sentence span). No content-length cap
  //    needed — modern parking pages are 5–20 KB and we still want to catch them.
  if (PARKING_BODY_PATTERNS.some(p => p.test(html))) return true;

  // 3. Vocabulary-density test — for borderline pages where no single phrase
  //    is conclusive, count parking-vocabulary hits. A real site might mention
  //    "coming soon" once for a feature; a parking page mentions it 4+ times
  //    among "buy this domain", "make an offer", "related searches", etc.
  //    Only run when body is small (< 8 KB rendered text) so density is
  //    meaningful and we don't false-positive on a long blog post.
  const text = htmlToText(html).toLowerCase();
  if (text.length < 8000) {
    let hits = 0;
    for (const token of PARKING_VOCAB_TOKENS) {
      if (text.includes(token)) hits++;
    }
    // 3+ distinct parking phrases on a small page = parked, with high confidence.
    if (hits >= 3) return true;
  }

  // 4. Empty-page test — truly blank/default server pages
  if (contentLength < 50 && html.length < 800) return true;

  return false;
}

// ─── Registrar / parking redirect-target detection ────────────────────────────

/**
 * Hostnames that registrars redirect un-configured / parked domains TO.
 * If the user enters `theirdomain.com` and the response final URL is on one
 * of these hosts, the domain isn't actually serving a real site — it's a
 * default landing page from the registrar / DNS provider / hosting control
 * panel. We treat these as "no live site" instead of running a useless audit.
 *
 * Each pattern matches against the final response URL's hostname (post-redirect).
 * Patterns are conservative: real customer sites on these platforms use their
 * OWN custom domain, never the registrar's parking host directly.
 */
const REGISTRAR_PARKING_HOSTS: RegExp[] = [
  // GoDaddy
  /\.godaddysites\.com$/i,
  /\.parkingcrew\.net$/i,
  /godaddy\.com\/parking/i,
  /\.mcc\.godaddy\.com$/i,
  // Namecheap / Bodis
  /^parkingpage\.namecheap\.com$/i,
  /\.parkingpage\.com$/i,
  /\.bodis\.com$/i,
  // Sedo / DAN
  /\.sedoparking\.com$/i,
  /\.sedo\.com$/i,
  /\.dan\.com$/i,
  /\.undeveloped\.com$/i,
  // Afternic / HugeDomains
  /\.afternic\.com$/i,
  /\.hugedomains\.com$/i,
  // Google domains parking
  /domains\.google\.com\/(?:registrar|parking)/i,
  // Network Solutions / Web.com
  /\.networksolutions\.com$/i,
  /\.web\.com$/i,
  // Hover / Tucows
  /\.hover\.com$/i,
  // 1&1 IONOS default
  /\.ionos\.com\/parking/i,
  // Generic "for-sale" landing pages
  /^buydomains\./i,
  /\.uniregistry\.com$/i,
  // Above.com / Trellian / DNSrsearch parking networks
  /\.above\.com$/i,
  /\.trellian\.com$/i,
  /\.dnsrsearch\.com$/i,
  // BigRock / Resellerclub / PublicDomainRegistry
  /\.bigrock\.in$/i,
  /\.resellerclub\.com$/i,
  /\.publicdomainregistry\.com$/i,
  // Hostinger default park
  /\.hostingercom\.com$/i,
  // Bluehost / HostGator default
  /\.bluehost\.com\/cgi/i,
  /\.hostgator\.com\/cgi/i,
  // Squarespace / Wix / Weebly default (un-published placeholder)
  /\.squarespace-cdn\.com\/.*\/parking/i,
  /^www\.wix\.com$/i,
  /^_assets\.wix\.com$/i,
];

/**
 * Returns true when `finalUrl` is on a registrar/parking host that's clearly
 * not the user's real site. We compare hostnames (not full URLs) and also
 * verify the final hostname doesn't match the originally requested domain
 * (so a parked domain hosted *on* parkingcrew that we redirect *to* triggers,
 * but a real customer site on `*.godaddysites.com` typed directly does not).
 */
export function isRegistrarRedirectTarget(originalHost: string, finalUrl: string): boolean {
  let finalHost: string;
  try {
    finalHost = new URL(finalUrl).hostname.toLowerCase();
  } catch {
    return false;
  }
  const orig = originalHost.toLowerCase().replace(/^www\./, '');
  const fin = finalHost.replace(/^www\./, '');

  // If the final host is the same as (or a subdomain of) the original, it's
  // not a parking redirect — it's just the site's normal redirect to www.
  if (fin === orig || fin.endsWith('.' + orig) || orig.endsWith('.' + fin)) {
    return false;
  }

  return REGISTRAR_PARKING_HOSTS.some(p => p.test(finalHost));
}

// ─── JS-framework shell detector (engine v8.3) ───────────────────────────────
//
// Many modern sites (React, Next.js, Nuxt, Vue, Gatsby, Remix, SvelteKit, etc.)
// serve a near-empty HTML shell on the first HTTP response. The actual content —
// including <title>, <meta name="description">, OG tags, schema, h1, images —
// is injected by JavaScript after the browser executes the bundle.
//
// A raw fetch() sees only the shell. Lighthouse/PSI runs a full Chromium render
// and sees the post-JS DOM. When we detect a JS shell, we flag `jsRendered=true`
// so the engine knows to prefer PSI-derived signals over raw-HTML-derived ones.
//
// Detection heuristics (any one match = JS shell):
//   1. Next.js: <div id="__next"> or /_next/static/ script src
//   2. Nuxt: <div id="__nuxt"> or /_nuxt/ script src
//   3. Gatsby: <div id="gatsby-focus-wrapper"> or /gatsby-chunk
//   4. Create React App / Vite SPA: <div id="root"> with no meaningful body text
//      AND a /static/js/ or /assets/ script bundle
//   5. Remix: __remixContext in inline script
//   6. SvelteKit: __sveltekit in inline script
//   7. Angular: <app-root> with ng-version attribute
//   8. Generic SPA: body has < 200 chars of visible text but > 1 script bundle
//
// We deliberately avoid false-positives: WordPress, Shopify, and other SSR/SSG
// platforms serve real HTML and should NOT be flagged.

export function detectJsShell(html: string): boolean {
  if (!html || html.length < 50) return false;

  // Next.js
  if (/<div[^>]+id=["']__next["']/i.test(html)) return true;
  if (/src=["'][^"']*\/_next\/static\//i.test(html)) return true;

  // Nuxt
  if (/<div[^>]+id=["']__nuxt["']/i.test(html)) return true;
  if (/src=["'][^"']*\/_nuxt\//i.test(html)) return true;

  // Gatsby
  if (/<div[^>]+id=["']gatsby-focus-wrapper["']/i.test(html)) return true;
  if (/src=["'][^"']*\/gatsby-chunk/i.test(html)) return true;

  // Remix
  if (/__remixContext\s*=/i.test(html)) return true;

  // SvelteKit
  if (/__sveltekit/i.test(html)) return true;

  // Angular universal / client-only
  if (/<app-root[^>]*ng-version/i.test(html)) return true;

  // Generic SPA: <div id="root"> or <div id="app"> with very little visible text
  // and at least one JS bundle reference
  const hasSpaRoot = /<div[^>]+id=["'](root|app)["']/i.test(html);
  const hasBundleScript = /src=["'][^"']*\/(static\/js|assets)\/[^"']*\.js/i.test(html);
  if (hasSpaRoot && hasBundleScript) {
    // Check visible text density — strip tags and measure
    const visibleText = html
      .replace(/<script[\s\S]*?<\/script>/gi, '')
      .replace(/<style[\s\S]*?<\/style>/gi, '')
      .replace(/<[^>]+>/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();
    if (visibleText.length < 300) return true;
  }

  return false;
}

// ─── Real HTTP probe ──────────────────────────────────────────────────────────

// ─── Probe tuning constants ──────────────────────────────────────────────────
//
// These were tuned after observing real-world failures on slow government
// (.gov.in / .nic.in) and education (.edu.in) hosts that respond fine in a
// browser but exceeded our previous 12s budget on first hit.
//
// PROBE_USER_AGENT — We previously sent
//   "ScanoraAI-Audit/3.0 (site-audit-bot; +https://scanoraai.com/bot)"
// as the GET User-Agent. Many Cloudflare and WAF default rule sets block any
// UA that self-identifies as a bot, even when the bot respects robots.txt
// (which we always do). Using a real Chrome UA matches what an end user would
// see in their browser. We are NOT pretending to be Chrome maliciously: we
// make a single GET, honour robots.txt, and the audit is initiated by the
// site's own owner via our UI. This is the same pattern Lighthouse, Screaming
// Frog, and Sitebulb use by default. Owners who explicitly want to block us
// can still add a robots.txt rule for our path-based crawler if we add one
// in the future.
//
// PROBE_GET_TIMEOUT_MS — 25s gives slow-but-real sites a chance instead of
// rejecting them at the gate. Sites that genuinely take >25s to first byte
// have a Core Web Vitals problem we'd flag anyway — but at least they get
// audited.
//
// PROBE_LIVENESS_TIMEOUT_MS — 6s for the HEAD pre-flight. We keep this short
// because most live sites respond to HEAD in <1s; long HEAD waits usually
// mean the site is genuinely dead or hard-blocking.
//
// PROBE_RETRY_EXTRA_MS — Extra budget on the retry attempt for sites that
// warmed up after the first hit (common on under-provisioned shared hosting
// with cold caches and DB connections).
const PROBE_USER_AGENT =
  'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36';
const PROBE_GET_TIMEOUT_MS = 25_000;
const PROBE_LIVENESS_TIMEOUT_MS = 6_000;
const PROBE_RETRY_EXTRA_MS = 8_000;

/**
 * Liveness pre-flight: a fast HEAD request before the heavy GET.
 *
 * Why: for clearly dead domains (DNS-only registrations, refused connections,
 * etc.) we want to fail in 3-4 seconds, not 12. We also use this to discover
 * the right entry-point URL — many legacy hosts only respond on `www.` or
 * only on `http://`, and the user typed the bare domain.
 *
 * Returns the URL we should proceed with, OR a failure reason if the host
 * is unreachable on every variant we tried. We never throw — the caller
 * inspects the result and short-circuits the audit when nothing responded.
 */
async function discoverLiveUrl(rawUrl: string): Promise<{
  liveUrl: string | null;
  wwwFallbackUsed: boolean;
  httpFallbackUsed: boolean;
  failureReason: RealProbeResult['failureReason'];
  statusCode: number | null;
}> {
  let parsed: URL;
  try { parsed = new URL(rawUrl); } catch {
    return { liveUrl: null, wwwFallbackUsed: false, httpFallbackUsed: false, failureReason: 'unknown', statusCode: null };
  }

  // Build the candidate list: original → www. variant → http:// variant → http+www
  const host = parsed.hostname;
  const hasWww = host.startsWith('www.');
  const protoCandidates = parsed.protocol === 'https:' ? ['https:', 'http:'] : ['http:'];
  const hostCandidates = hasWww ? [host] : [host, `www.${host}`];

  const candidates: Array<{ url: string; wwwFallback: boolean; httpFallback: boolean }> = [];
  for (const proto of protoCandidates) {
    for (const h of hostCandidates) {
      const u = new URL(rawUrl);
      u.protocol = proto;
      u.hostname = h;
      candidates.push({
        url: u.toString(),
        wwwFallback: !hasWww && h !== host,
        httpFallback: proto === 'http:' && parsed.protocol === 'https:',
      });
    }
  }

  let lastFailure: RealProbeResult['failureReason'] = 'unknown';
  let lastStatus: number | null = null;

  for (const candidate of candidates) {
    const ctrl = new AbortController();
    const t = setTimeout(() => ctrl.abort(), PROBE_LIVENESS_TIMEOUT_MS);
    try {
      // HEAD first — many CDNs short-circuit and return headers in <500ms.
      // If HEAD is rejected (some servers return 405), we accept any 2xx/3xx/4xx
      // as proof of life and let the main GET handle the real fetch.
      // Liveness UA stays branded — most WAFs don't bot-block HEAD, and if a
      // site genuinely refuses our liveness probe we'd rather know early than
      // have the GET attempt mask it.
      const res = await safeFetch(candidate.url, {
        method: 'HEAD',
        signal: ctrl.signal,
        headers: { 'User-Agent': 'ScanoraAI-Audit/3.0 (liveness-probe; +https://scanoraai.com/bot)' },
      });
      clearTimeout(t);
      lastStatus = res.status;

      // 2xx/3xx → definitely alive. Accept and proceed.
      // 4xx (incl. 405 Method Not Allowed for HEAD) → server is responding,
      //   it just doesn't like HEAD. Still alive — proceed with GET.
      // 5xx → server is alive but broken; we still try GET in case it was a fluke.
      if (res.status < 600) {
        return {
          liveUrl: candidate.url,
          wwwFallbackUsed: candidate.wwwFallback,
          httpFallbackUsed: candidate.httpFallback,
          failureReason: null,
          statusCode: res.status,
        };
      }
    } catch (err: unknown) {
      clearTimeout(t);
      const msg = err instanceof Error ? err.message : String(err);
      const name = err instanceof Error ? err.name : '';
      if (err instanceof SsrfError) {
        lastFailure = 'dns';
        break;
      }
      if (err instanceof PinnedRequestError) {
        // Typed failures from the pinned connector: a resolver failure is a
        // DNS failure, a certificate or pin failure is a TLS failure, and an
        // abort is the caller's own timeout.
        if (err.code === 'dns') {
          lastFailure = 'dns';
          break;
        }
        lastFailure =
          err.code === 'tls' || err.code === 'pin-mismatch'
            ? 'tls'
            : err.code === 'aborted'
              ? 'timeout'
              : err.code === 'connect'
                ? 'refused'
                : 'unknown';
        continue;
      }
      if (name === 'AbortError') lastFailure = 'timeout';
      else if (msg.includes('ENOTFOUND') || msg.includes('EAI_AGAIN') || msg.includes('getaddrinfo')) lastFailure = 'dns';
      else if (msg.includes('ECONNREFUSED')) lastFailure = 'refused';
      else if (msg.includes('ECONNRESET')) lastFailure = 'reset';
      else if (
        msg.includes('CERT_HAS_EXPIRED') ||
        msg.includes('UNABLE_TO_VERIFY_LEAF_SIGNATURE') ||
        msg.includes('SELF_SIGNED_CERT') ||
        msg.includes('ERR_TLS') ||
        msg.includes('certificate')
      ) {
        // TLS issue on https → continue trying http variant
        lastFailure = 'tls';
      } else {
        lastFailure = 'unknown';
      }
      // Continue to next candidate
    }
  }

  return { liveUrl: null, wwwFallbackUsed: false, httpFallbackUsed: false, failureReason: lastFailure, statusCode: lastStatus };
}

// Exported so runner.ts can reuse the probe pipeline without circular imports.
export async function probeUrl(url: string): Promise<RealProbeResult> {
  const start = Date.now();
  const hasHttps = url.startsWith('https://');

  const defaultResult: RealProbeResult = {
    reachable: false,
    parked: false,
    blockedByRobots: false,
    responseTimeMs: 0,
    statusCode: null,
    pageTitle: null,
    metaDescription: null,
    hasHttps,
    redirected: false,
    finalUrl: url,
    h1Count: 0,
    imageCount: 0,
    contentLength: 0,
    hasCanonical: false,
    hasOgTags: false,
    hasSchema: false,
    hasViewportMeta: false,
    robotsNoindex: false,
    hasRobotsTxt: false,
    robotsDisallowsAll: false,
    robotsDisallowsCrawlers: false,
    hasSitemap: false,
    sitemapFoundViaRobots: false,
    sitemapUrlCount: 0,
    hasXFrameOptions: false,
    hasContentSecurityPolicy: false,
    hasStrictTransportSecurity: false,
    hasReferrerPolicy: false,
    hasPermissionsPolicy: false,
    hasXContentTypeOptions: false,
    hasCrossOriginOpenerPolicy: false,
    redirectChainLength: 0,
    internalLinkCount: 0,
    externalLinkCount: 0,
    hasAltTextOnAllImages: true,
    imagesWithoutAlt: 0,
    wwwFallbackUsed: false,
    httpFallbackUsed: false,
    failureReason: null,
  };

  // ── Step 1: Liveness pre-flight ──
  // Fast-fails dead domains in ~5s instead of waiting 12s for the full GET timeout.
  // Also discovers `www.` or `http://` fallbacks the user didn't type.
  const liveness = await discoverLiveUrl(url);
  if (!liveness.liveUrl) {
    return {
      ...defaultResult,
      responseTimeMs: Date.now() - start,
      statusCode: liveness.statusCode,
      failureReason: liveness.failureReason,
    };
  }

  const targetUrl = liveness.liveUrl;

  try {
    // Use the URL the liveness probe confirmed responds (may be www-fallback / http-fallback).
    const origin = (() => { try { const u = new URL(targetUrl); return `${u.protocol}//${u.hostname}${u.port ? ':' + u.port : ''}`; } catch { return targetUrl; } })();

    // ── Probe-with-retry helper ─────────────────────────────────────────────
    // Slow government and edu sites in India often time out on the first hit
    // and respond fine on the second (cold caches, lazy DB connections, the
    // usual under-provisioned-host suspects). We give the main page fetch
    // ONE extra attempt with a bigger budget. Robots/sitemap don't retry —
    // they're best-effort and not worth doubling the wall time for.
    //
    // We only retry the AbortError (timeout) case. Network errors like
    // ECONNREFUSED / ECONNRESET / ENOTFOUND are reported truthfully without
    // retry — the user needs to know their site is misbehaving, not have us
    // paper over it.
    const fetchMainPageWithRetry = async (): Promise<Response> => {
      const attempt = async (timeoutMs: number): Promise<Response> => {
        const controller = new AbortController();
        const timeout = setTimeout(() => controller.abort(), timeoutMs);
        try {
          const r = await safeFetch(targetUrl, {
            signal: controller.signal,
            headers: {
              'User-Agent': PROBE_USER_AGENT,
              'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
              'Accept-Language': 'en-US,en;q=0.9',
              'Accept-Encoding': 'gzip, deflate, br',
              'Cache-Control': 'no-cache',
              // Identify ourselves via a custom header so site owners who
              // inspect logs can still see this is ScanoraAI without our
              // UA tripping default WAF bot rules.
              'X-Audit-Source': 'scanoraai',
            },
          });
          clearTimeout(timeout);
          return r;
        } catch (err) {
          clearTimeout(timeout);
          throw err;
        }
      };
      try {
        return await attempt(PROBE_GET_TIMEOUT_MS);
      } catch (err) {
        const isTimeout = err instanceof Error && err.name === 'AbortError';
        if (!isTimeout) throw err;
         
        console.warn('[audit.probe.retry]', JSON.stringify({
          url: targetUrl,
          reason: 'first-attempt-timeout',
          retryTimeoutMs: PROBE_GET_TIMEOUT_MS + PROBE_RETRY_EXTRA_MS,
        }));
        return await attempt(PROBE_GET_TIMEOUT_MS + PROBE_RETRY_EXTRA_MS);
      }
    };

    // robots.txt and sitemap.xml use a simpler one-shot fetch — they're
    // optional context, not blocking. Same long timeout so we don't fail
    // them when the main page barely fit; same Chrome UA for the same
    // WAF-friendliness reason.
    const auxController = new AbortController();
    const auxTimeout = setTimeout(() => auxController.abort(), PROBE_GET_TIMEOUT_MS);
    const auxOpts = {
      signal: auxController.signal,
      headers: {
        'User-Agent': PROBE_USER_AGENT,
        'Accept': 'text/plain, text/xml, application/xml;q=0.9, */*;q=0.8',
        'Accept-Encoding': 'gzip, deflate, br',
        'X-Audit-Source': 'scanoraai',
      },
      redirect: 'follow' as const,
    };

    // ── Parallel fetches: main page (with retry) + robots.txt + sitemap.xml ──
    const [res, robotsRes, sitemapRes] = await Promise.all([
      fetchMainPageWithRetry(),
      safeFetch(`${origin}/robots.txt`, auxOpts).catch(() => null),
      safeFetch(`${origin}/sitemap.xml`, auxOpts).catch(() => null),
    ]);

    clearTimeout(auxTimeout);
    const responseTimeMs = Date.now() - start;

    // 5xx → server error, treat as unreachable
    if (res.status >= 500) {
      return {
        ...defaultResult,
        responseTimeMs,
        statusCode: res.status,
        reachable: false,
        wwwFallbackUsed: liveness.wwwFallbackUsed,
        httpFallbackUsed: liveness.httpFallbackUsed,
        failureReason: 'http_error',
      };
    }

    // 4xx → page exists but blocked/not found — still reachable domain
    if (res.status === 403 || res.status === 401) {
      return {
        ...defaultResult,
        responseTimeMs,
        statusCode: res.status,
        reachable: true,
        blockedByRobots: true,
        hasHttps,
        wwwFallbackUsed: liveness.wwwFallbackUsed,
        httpFallbackUsed: liveness.httpFallbackUsed,
      };
    }

    // 404 / 410 on the entry point → host is alive but the URL the user gave
    // points to a non-existent page. Surfaced separately so the UI can suggest
    // "try the homepage instead" rather than running a useless audit.
    if (res.status === 404 || res.status === 410) {
      return {
        ...defaultResult,
        responseTimeMs,
        statusCode: res.status,
        reachable: false,
        wwwFallbackUsed: liveness.wwwFallbackUsed,
        httpFallbackUsed: liveness.httpFallbackUsed,
        failureReason: 'http_error',
      };
    }

    const html = await res.text().catch(() => '');

    // ── Extract <title> ──
    const titleMatch = html.match(/<title[^>]*>([^<]{1,300})<\/title>/i);
    const pageTitle = titleMatch?.[1]?.trim().replace(/\s+/g, ' ') ?? null;

    // ── Meta description ──
    const descMatch =
      html.match(/<meta[^>]+name=["']description["'][^>]+content=["']([^"']{1,400})["']/i) ??
      html.match(/<meta[^>]+content=["']([^"']{1,400})["'][^>]+name=["']description["']/i);
    const metaDescription = descMatch?.[1]?.trim() ?? null;

    // ── Canonical ──
    const hasCanonical = /<link[^>]+rel=["']canonical["']/i.test(html);

    // ── Open Graph ──
    const hasOgTags = /<meta[^>]+property=["']og:/i.test(html);

    // ── Schema.org / JSON-LD ──
    const hasSchema =
      /<script[^>]+type=["']application\/ld\+json["']/i.test(html) ||
      /itemscope|itemtype=["']https?:\/\/schema\.org/i.test(html);

    // ── Viewport meta ──
    const hasViewportMeta = /<meta[^>]+name=["']viewport["']/i.test(html);

    // ── Robots noindex ──
    const robotsNoindex =
      /<meta[^>]+name=["']robots["'][^>]+content=["'][^"']*noindex/i.test(html) ||
      /<meta[^>]+content=["'][^"']*noindex[^"']*["'][^>]+name=["']robots["']/i.test(html);

    // ── H1 count ──
    const h1Matches = html.match(/<h1[\s>]/gi);
    const h1Count = h1Matches ? h1Matches.length : 0;

    // ── Image count + alt text audit ──
    const imgMatches = html.match(/<img[^>]*>/gi) ?? [];
    const imageCount = imgMatches.length;
    // Count images missing alt entirely (no alt attribute at all)
    const imagesWithoutAlt = imgMatches.filter(tag => !/\balt\s*=/i.test(tag)).length;
    const hasAltTextOnAllImages = imageCount === 0 || imagesWithoutAlt === 0;

    // ── Content length (text only) ──
    const contentLength = html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim().length;

    // ── Internal / external link counts + ranked path discovery ──
    // We count every internal href AND build a frequency map of unique
    // internal paths. The frequency map is used by the site-crawler to
    // pick the most-linked pages for multi-page audits — most-linked
    // pages are the ones the site itself considers most important.
    const allHrefs = [...html.matchAll(/href=["']([^"']+)["']/gi)].map(m => m[1] ?? '');
    let internalLinkCount = 0;
    let externalLinkCount = 0;
    const _internalPathFreq = new Map<string, number>();
    for (const href of allHrefs) {
      if (!href || href.startsWith('#') || href.startsWith('mailto:') || href.startsWith('tel:')) continue;
      try {
        const abs = new URL(href, origin);
        if (abs.hostname === new URL(origin).hostname) {
          internalLinkCount++;
          // Normalise: strip query + hash, keep path only.
          // Skip the root path — we already audited it.
          const path = abs.pathname.replace(/\/$/, '') || '/';
          if (path !== '/' && path !== '') {
            _internalPathFreq.set(path, (_internalPathFreq.get(path) ?? 0) + 1);
          }
        } else {
          externalLinkCount++;
        }
      } catch { /* skip malformed */ }
    }
    // Top 10 internal paths by inbound link count, descending.
    // Capped at 10 so the site-crawler never gets an unbounded list.
    const topInternalPaths: Array<{ path: string; count: number }> = [..._internalPathFreq.entries()]
      .sort((a, b) => b[1] - a[1])
      .slice(0, 10)
      .map(([path, count]) => ({ path, count }));

    // ── Engine v10: Broken link sampling ──
    // HEAD-request the top internal paths to detect 404s, redirects, and
    // timeouts. Capped at 10 paths, 4s timeout each, run in parallel.
    const brokenLinks: Array<{ path: string; status: number; label: string }> = [];
    const redirectedLinks: Array<{ path: string; status: number }> = [];
    try {
      const linkChecks = await Promise.allSettled(
        topInternalPaths.slice(0, 10).map(({ path }) =>
          fetch(`${origin}${path}`, {
            method: 'HEAD',
            signal: AbortSignal.timeout(4000),
            redirect: 'manual',
            headers: { 'User-Agent': 'ScanoraAI-LinkChecker/1.0' },
          }).then(r => ({ path, status: r.status }))
        )
      );
      for (const result of linkChecks) {
        if (result.status === 'fulfilled') {
          const { path, status } = result.value;
          if (status === 404 || status === 410) {
            brokenLinks.push({ path, status, label: status === 410 ? 'Gone' : 'Not Found' });
          } else if (status === 301 || status === 302 || status === 307 || status === 308) {
            redirectedLinks.push({ path, status });
          }
        }
      }
    } catch { /* network failure — skip silently */ }
    const hasBrokenLinks = brokenLinks.length > 0;
    const brokenLinkCount = brokenLinks.length;
    const hasRedirectChains = redirectedLinks.length > 2;

    // ── Security headers ──
    const hasXFrameOptions = res.headers.has('x-frame-options');
    const hasContentSecurityPolicy = res.headers.has('content-security-policy');
    const hasStrictTransportSecurity = res.headers.has('strict-transport-security');
    // Extended security signals — used to compute a security grade
    const hasReferrerPolicy = res.headers.has('referrer-policy');
    const hasPermissionsPolicy = res.headers.has('permissions-policy') || res.headers.has('feature-policy');
    const hasXContentTypeOptions = res.headers.has('x-content-type-options');
    const hasCrossOriginOpenerPolicy = res.headers.has('cross-origin-opener-policy');

    // ── Redirect chain length ──
    // fetch follows redirects automatically; we can only detect if a redirect happened
    const redirectChainLength = res.redirected ? 1 : 0;

    // ── robots.txt analysis ──
    let hasRobotsTxt = false;
    let robotsDisallowsAll = false;
    let robotsDisallowsCrawlers = false;
    let sitemapFoundViaRobots = false;

    if (robotsRes && robotsRes.ok) {
      const robotsTxt = await robotsRes.text().catch(() => '');
      if (robotsTxt.trim().length > 0) {
        hasRobotsTxt = true;
        const lines = robotsTxt.split('\n').map(l => l.trim());
        let currentAgents: string[] = [];
        let inNamedCrawlerBlock = false;
        let prevLineWasUserAgent = false;

        for (const rawLine of lines) {
          const line = rawLine.toLowerCase();
          if (line.startsWith('user-agent:')) {
            const agent = line.replace('user-agent:', '').trim();
            // If previous line was NOT a user-agent line, this starts a new block
            if (!prevLineWasUserAgent) {
              currentAgents = [];
              inNamedCrawlerBlock = false;
            }
            currentAgents.push(agent);
            if (agent === 'googlebot' || agent === 'bingbot' || agent === 'slurp') {
              inNamedCrawlerBlock = true;
            }
            prevLineWasUserAgent = true;
          } else if (line.startsWith('disallow:')) {
            prevLineWasUserAgent = false;
            const path = line.replace('disallow:', '').trim();
            if (currentAgents.includes('*') && path === '/') {
              robotsDisallowsAll = true;
            }
            if (inNamedCrawlerBlock && path === '/') {
              robotsDisallowsCrawlers = true;
            }
          } else if (line.startsWith('sitemap:')) {
            prevLineWasUserAgent = false;
            sitemapFoundViaRobots = true;
          } else if (line === '' || line.startsWith('#')) {
            // Blank line or comment — end of block
            if (line === '') {
              currentAgents = [];
              inNamedCrawlerBlock = false;
            }
            prevLineWasUserAgent = false;
          } else {
            prevLineWasUserAgent = false;
          }
        }
      }
    }

    // ── sitemap.xml analysis ──
    let hasSitemap = sitemapFoundViaRobots;
    let sitemapUrlCount = 0;
    let _sitemapXmlRaw: string | null = null;

    if (sitemapRes && sitemapRes.ok) {
      const sitemapXml = await sitemapRes.text().catch(() => '');
      if (sitemapXml.trim().length > 0 && /<urlset|<sitemapindex/i.test(sitemapXml)) {
        hasSitemap = true;
        _sitemapXmlRaw = sitemapXml;
        const urlMatches = sitemapXml.match(/<url>/gi);
        sitemapUrlCount = urlMatches ? urlMatches.length : 0;
      }
    }

    const parked = isParkedPage(pageTitle, html, contentLength)
      || isRegistrarRedirectTarget(new URL(targetUrl).hostname, res.url);

    // ── Engine v5: rich response-header & HTML signal extraction ──────────────
    // All additive, all optional. None of this changes scoring; it makes the
    // result feel premium by surfacing hard facts about the page.
    const serverSignature = res.headers.get('server');
    const poweredBy = res.headers.get('x-powered-by');
    const contentEncoding = res.headers.get('content-encoding');
    const isCompressed = !!contentEncoding && /\b(gzip|br|deflate|zstd)\b/i.test(contentEncoding);
    const cacheControl = res.headers.get('cache-control');
    const hasCacheValidator = res.headers.has('etag') || res.headers.has('last-modified');
    const htmlBytes = (() => { try { return new TextEncoder().encode(html).length; } catch { return html.length; } })();

    // Capture full response headers as a plain object for tech detection + provider use
    const responseHeaders: Record<string, string> = {};
    res.headers.forEach((value, key) => { responseHeaders[key.toLowerCase()] = value; });

    // <html lang="...">
    const htmlLangMatch = html.match(/<html[^>]+lang=["']([^"']{1,20})["']/i);
    const htmlLang = htmlLangMatch?.[1]?.trim() ?? null;

    // PWA / theming signals
    const hasThemeColor = /<meta[^>]+name=["']theme-color["']/i.test(html);
    const hasManifest = /<link[^>]+rel=["']manifest["']/i.test(html);
    const hasFavicon =
      /<link[^>]+rel=["'](?:shortcut\s+)?icon["']/i.test(html) ||
      /<link[^>]+rel=["']apple-touch-icon["']/i.test(html);

    // Resource hints — preconnect / dns-prefetch / preload
    const preconnectCount = (html.match(/<link[^>]+rel=["'](?:preconnect|dns-prefetch)["']/gi) ?? []).length;
    const preloadHintCount = (html.match(/<link[^>]+rel=["']preload["']/gi) ?? []).length;
    const resourceHintCount = preconnectCount;

    // Render-blocking heuristic — count <link rel="stylesheet"> inside <head>
    // (stylesheets in body don't block rendering the same way).
    const headMatch = html.match(/<head[^>]*>([\s\S]*?)<\/head>/i);
    const headHtml = headMatch?.[1] ?? '';
    const renderBlockingStylesheets = (headHtml.match(/<link[^>]+rel=["']stylesheet["'][^>]*>/gi) ?? [])
      .filter(t => !/\bmedia=["'](?:print|\(prefers-)/i.test(t))
      .length;
    const blockingScriptsInHead = (headHtml.match(/<script\b[^>]*>/gi) ?? [])
      .filter(t => /\bsrc=/i.test(t) && !/\b(?:async|defer|type=["']module["'])/i.test(t))
      .length;

    // Inline scripts — count + approximate byte size
    const inlineScriptMatches = [...html.matchAll(/<script\b(?![^>]*\bsrc=)[^>]*>([\s\S]*?)<\/script>/gi)];
    const inlineScriptCount = inlineScriptMatches.length;
    const inlineScriptBytes = inlineScriptMatches.reduce((acc, m) => acc + (m[1]?.length ?? 0), 0);

    // External stylesheets / scripts (whole document)
    const externalStylesheetCount = (html.match(/<link[^>]+rel=["']stylesheet["'][^>]+href=["'][^"']+["']/gi) ?? []).length;
    const externalScriptCount = (html.match(/<script[^>]+\bsrc=["'][^"']+["']/gi) ?? []).length;

    // Image format breakdown — heuristic from <img src="..."> extensions.
    // Helpful as a quick "modernization opportunity" signal even before LH runs.
    const imageFormats = { webp: 0, avif: 0, jpg: 0, png: 0, gif: 0, svg: 0, other: 0 };
    for (const tag of imgMatches) {
      const srcM = tag.match(/\bsrc=["']([^"']+)["']/i);
      const src = srcM?.[1]?.toLowerCase() ?? '';
      if (!src) { imageFormats.other++; continue; }
      if (src.includes('.avif')) imageFormats.avif++;
      else if (src.includes('.webp')) imageFormats.webp++;
      else if (src.includes('.jpg') || src.includes('.jpeg')) imageFormats.jpg++;
      else if (src.includes('.png')) imageFormats.png++;
      else if (src.includes('.gif')) imageFormats.gif++;
      else if (src.includes('.svg') || src.startsWith('data:image/svg')) imageFormats.svg++;
      else imageFormats.other++;
    }

    // ── Engine v9: Mixed content detection ──
    // Checks for HTTP resources on an HTTPS page — a security and trust issue.
    const mixedContentUrls: string[] = [];
    if (hasHttps) {
      const srcMatches = [...html.matchAll(/\s(src|href|action)=["'](http:\/\/[^"']+)["']/gi)];
      for (const m of srcMatches) {
        const u = m[1] ?? '';
        // Skip internal anchors and mailto/tel
        if (u && !u.startsWith('mailto:') && !u.startsWith('tel:')) {
          mixedContentUrls.push(u);
        }
      }
    }
    const hasMixedContent = mixedContentUrls.length > 0;
    const mixedContentCount = mixedContentUrls.length;

    // ── Engine v9: Third-party script domain count ──
    // Counts unique external script domains — too many = performance risk.
    const thirdPartyScriptDomains = new Set<string>();
    const scriptSrcMatches = [...html.matchAll(/<script[^>]+\bsrc=["']([^"']+)["']/gi)];
    for (const m of scriptSrcMatches) {
      try {
        const scriptUrl = new URL(m[1] ?? '', targetUrl);
        const pageHost = new URL(targetUrl).hostname.replace(/^www\./, '');
        const scriptHost = scriptUrl.hostname.replace(/^www\./, '');
        if (scriptHost && scriptHost !== pageHost) {
          // Group by root domain (e.g. cdn.google.com → google.com)
          const parts = scriptHost.split('.');
          const rootDomain = parts.slice(-2).join('.');
          thirdPartyScriptDomains.add(rootDomain);
        }
      } catch { /* skip malformed */ }
    }
    const thirdPartyScriptCount = thirdPartyScriptDomains.size;

    // ── Engine v9: CDN detection ──
    const cdnHeaders = [
      'cf-ray',          // Cloudflare
      'x-cache',         // Generic CDN / CloudFront
      'x-served-by',     // Fastly
      'x-cdn',           // Generic
      'x-amz-cf-id',     // AWS CloudFront
      'x-azure-ref',     // Azure CDN
      'x-varnish',       // Varnish
      'x-cache-hits',    // Varnish/Fastly
      'x-fastly-request-id', // Fastly
      'x-sucuri-id',     // Sucuri
    ];
    const hasCdn = cdnHeaders.some(h => res.headers.has(h));
    const cdnProvider = (() => {
      if (res.headers.has('cf-ray')) return 'Cloudflare';
      if (res.headers.has('x-amz-cf-id')) return 'AWS CloudFront';
      if (res.headers.has('x-azure-ref')) return 'Azure CDN';
      if (res.headers.has('x-fastly-request-id')) return 'Fastly';
      if (res.headers.has('x-sucuri-id')) return 'Sucuri';
      if (res.headers.has('x-served-by')) return 'Fastly';
      if (res.headers.has('x-varnish')) return 'Varnish';
      if (res.headers.has('x-cache')) return 'CDN';
      return null;
    })();

    // ── Engine v9: Image lazy loading ──
    const imagesWithoutLazyLoad = imgMatches.filter(tag =>
      !/\bloading=["']lazy["']/i.test(tag) &&
      !/\bdata-src=/i.test(tag) // JS lazy loaders use data-src
    ).length;
    const hasLazyLoadedImages = imageCount > 0 && imagesWithoutLazyLoad < imageCount;

    // ── Engine v9: WebP/AVIF adoption ratio ──
    const modernImageCount = (imageFormats.webp ?? 0) + (imageFormats.avif ?? 0);
    // const legacyImageCount = (imageFormats.jpg ?? 0) + (imageFormats.png ?? 0) + (imageFormats.gif ?? 0);
    const hasModernImageFormats = modernImageCount > 0;
    const modernImageRatio = imageCount > 0 ? modernImageCount / imageCount : 0;

    // ── Engine v9: Cookie security flags ──
    const setCookieHeader = res.headers.get('set-cookie') ?? '';
    const hasCookies = setCookieHeader.length > 0;
    const cookieMissingSecure = hasCookies && !/\bSecure\b/i.test(setCookieHeader);
    const cookieMissingHttpOnly = hasCookies && !/\bHttpOnly\b/i.test(setCookieHeader);
    const cookieMissingSameSite = hasCookies && !/\bSameSite\b/i.test(setCookieHeader);
    const hasInsecureCookies = hasCookies && (cookieMissingSecure || cookieMissingHttpOnly || cookieMissingSameSite);

    // ── Engine v9: Server version disclosure ──
    const serverVersionDisclosed = (() => {
      const sig = (serverSignature ?? '').toLowerCase();
      const powered = (poweredBy ?? '').toLowerCase();
      // Version numbers in server header = information disclosure
      return /[0-9]+\.[0-9]+/.test(sig) || /[0-9]+\.[0-9]+/.test(powered) ||
        /apache|nginx|iis|lighttpd|php|asp\.net/i.test(powered);
    })();

    // ── Engine v9: Contact info presence ──
    const hasContactInfo = /mailto:|tel:|phone|contact|address/i.test(html);

    // ── Engine v9: Privacy policy link ──
    const hasPrivacyPolicy = /privacy[-_]?policy|privacy|datenschutz|gdpr/i.test(html);

    // ── Engine v9: Font-display check ──
    // Detects @font-face without font-display — causes invisible text during load (FOIT)
    const fontFaceBlocks = [...html.matchAll(/@font-face\s*\{([^}]+)\}/gi)].map(m => m[1] ?? '');
    const hasFontDisplayIssue = fontFaceBlocks.length > 0 && 
      fontFaceBlocks.some(block => !/font-display\s*:/i.test(block));

    // ── Engine v9: Print stylesheet ──
    const hasPrintStylesheet = /<link[^>]+media=["']print["']/i.test(html);

    // ── Engine v9: Lang attribute ──
    const hasLangAttribute = !!htmlLang && htmlLang.length >= 2;

    // ── Engine v9: Exposed sensitive files ──
    // Sends 4 HEAD requests to check for accidentally public files.
    // These are silent — a 200 response means a critical exposure.
    const sensitivePathsToCheck = [
      { path: '/.env',               label: '.env environment file' },
      { path: '/.git/config',        label: '.git/config repository file' },
      { path: '/wp-config.php.bak',  label: 'wp-config.php backup' },
      { path: '/phpinfo.php',        label: 'phpinfo.php diagnostic file' },
    ];
    const exposedFiles: string[] = [];
    try {
      const origin = new URL(targetUrl).origin;
      const sensitiveChecks = await Promise.allSettled(
        sensitivePathsToCheck.map(({ path, label }) =>
          fetch(`${origin}${path}`, {
            method: 'HEAD',
            signal: AbortSignal.timeout(4000),
            headers: { 'User-Agent': 'ScanoraAI-SecurityAudit/1.0' },
          }).then(r => ({ status: r.status, label }))
        )
      );
      for (const result of sensitiveChecks) {
        if (result.status === 'fulfilled' && result.value.status === 200) {
          exposedFiles.push(result.value.label);
        }
      }
    } catch { /* network failure — skip silently */ }
    const hasExposedFiles = exposedFiles.length > 0;

    return {
      reachable: res.ok,  // reachable = server responded successfully, regardless of content
      parked,
      blockedByRobots: false,
      responseTimeMs,
      statusCode: res.status,
      pageTitle,
      metaDescription,
      hasHttps,
      redirected: res.redirected,
      finalUrl: res.url,
      rawHtml: html, // captured for the pre-scan gate; not persisted to clients
      jsRendered: detectJsShell(html), // engine v8.3: flag JS-framework shells
      h1Count,
      imageCount,
      contentLength,
      hasCanonical,
      hasOgTags,
      hasSchema,
      hasViewportMeta,
      robotsNoindex,
      hasRobotsTxt,
      robotsDisallowsAll,
      robotsDisallowsCrawlers,
      hasSitemap,
      sitemapFoundViaRobots,
      sitemapUrlCount,
      hasXFrameOptions,
      hasContentSecurityPolicy,
      hasStrictTransportSecurity,
      hasReferrerPolicy,
      hasPermissionsPolicy,
      hasXContentTypeOptions,
      hasCrossOriginOpenerPolicy,
      redirectChainLength,
      internalLinkCount,
      externalLinkCount,
      topInternalPaths,
      sitemapXml: _sitemapXmlRaw,
      hasAltTextOnAllImages,
      imagesWithoutAlt,
      // Engine v5 — additive premium signals
      wwwFallbackUsed: liveness.wwwFallbackUsed,
      httpFallbackUsed: liveness.httpFallbackUsed,
      failureReason: null,
      serverSignature,
      poweredBy,
      contentEncoding,
      isCompressed,
      cacheControl,
      hasCacheValidator,
      htmlBytes,
      htmlLang,
      hasThemeColor,
      hasManifest,
      hasFavicon,
      resourceHintCount,
      preloadHintCount,
      renderBlockingStylesheets,
      blockingScriptsInHead,
      inlineScriptCount,
      inlineScriptBytes,
      externalStylesheetCount,
      externalScriptCount,
      imageFormats,
      responseHeaders,
      // Engine v9 fields
      hasMixedContent,
      mixedContentCount,
      thirdPartyScriptCount,
      hasCdn,
      cdnProvider: cdnProvider ?? null,
      imagesWithoutLazyLoad,
      hasLazyLoadedImages,
      modernImageRatio,
      hasModernImageFormats,
      hasInsecureCookies,
      cookieMissingSecure,
      cookieMissingHttpOnly,
      cookieMissingSameSite,
      serverVersionDisclosed,
      hasContactInfo,
      hasPrivacyPolicy,
      hasFontDisplayIssue,
      hasPrintStylesheet,
      hasLangAttribute,
      // Part 4 fields
      hasExposedFiles,
      exposedFiles,
      hasBrokenLinks,
      brokenLinkCount,
      brokenLinks,
      hasRedirectChains,
      redirectedLinkCount: redirectedLinks.length,
    };
  } catch (err: unknown) {
    const responseTimeMs = Date.now() - start;
    const msg = err instanceof Error ? err.message : String(err);
    const isTimeout = err instanceof Error && err.name === 'AbortError';
    const isDns = err instanceof Error && (
      msg.includes('ENOTFOUND') ||
      msg.includes('EAI_AGAIN') ||
      msg.includes('getaddrinfo')
    );
    const isRefused = msg.includes('ECONNREFUSED');
    const isReset = msg.includes('ECONNRESET');
    const isTls = /CERT_HAS_EXPIRED|UNABLE_TO_VERIFY_LEAF_SIGNATURE|SELF_SIGNED_CERT|ERR_TLS|certificate/i.test(msg);

    let failureReason: RealProbeResult['failureReason'] = 'unknown';
    // A response we could not decode is its own failure reason, so the pre-scan
    // gate rejects the scan instead of scoring bytes it never read.
    if (err instanceof PinnedRequestError && err.code === 'decode') failureReason = 'decode';
    else if (isTimeout) failureReason = 'timeout';
    else if (isDns) failureReason = 'dns';
    else if (isRefused) failureReason = 'refused';
    else if (isReset) failureReason = 'reset';
    else if (isTls) failureReason = 'tls';

    return {
      ...defaultResult,
      responseTimeMs,
      // Encode failure reason in statusCode for the handler to use
      statusCode: isTimeout ? -1 : isDns ? -2 : -3,
      wwwFallbackUsed: liveness.wwwFallbackUsed,
      httpFallbackUsed: liveness.httpFallbackUsed,
      failureReason,
    };
  }
}

// ─── Async Job Store ──────────────────────────────────────────────────────────

type JobStatus = 'pending' | 'done' | 'error';

interface AuditJob {
  id: string;
  status: JobStatus;
  /**
   * The fully-rendered audit report. Typed as a partial AuditReport so callers
   * that consume the job (e.g. the chat endpoint's server-side context
   * verification) can read fields without coercing through `unknown`.
   */
  result?: import('../../../lib/ai-engine.js').AuditReport;
  error?: string;
  createdAt: number;
  /** ISO timestamp of when the scan completed */
  scannedAt?: string;
  /** Server datacenter location label */
  serverLocation?: string;
  /** Raw PSI/Lighthouse JSON response — served via GET /api/audit/:id/raw */
  rawLighthouseJson?: unknown;
  /**
   * Session context captured at request time. When the audit completes we
   * use this to mark the persisted report as paid (no expiry) for users
   * with a fulfilled paid order, so customers who upgraded retain their
   * audit history. Free/anonymous audits expire after 90 days.
   */
  session?: {
    userId: string | null;
    userEmail?: string | null;
    isPaid: boolean;
  };
}

// In-memory job store. Parked on globalThis so it survives Vite SSR module
// reloads in dev (and bundle hot-swaps in prod): without this, every code
// change wipes the map and any in-flight scan returns 404 mid-poll, which
// the user experiences as "Your scan was interrupted (likely a brief
// server restart)." For true cross-restart persistence we'd need a DB
// table, but a sticky globalThis map covers the common case — module
// re-evaluation without a process restart — at zero cost.
declare global {
   
  var __scanoraAuditJobs: Map<string, AuditJob> | undefined;
   
  var __scanoraAuditJobsCleaner: NodeJS.Timeout | undefined;
}
const _jobs: Map<string, AuditJob> = globalThis.__scanoraAuditJobs ?? new Map<string, AuditJob>();
globalThis.__scanoraAuditJobs = _jobs;

// Clean up jobs older than 10 minutes to prevent memory leaks. Clear any
// previously-installed cleaner from a prior module evaluation so we don't
// stack up duplicate intervals across reloads.
if (globalThis.__scanoraAuditJobsCleaner) clearInterval(globalThis.__scanoraAuditJobsCleaner);
globalThis.__scanoraAuditJobsCleaner = setInterval(() => {
  const cutoff = Date.now() - 10 * 60 * 1000;
  for (const [id, job] of _jobs) {
    if (job.createdAt < cutoff) _jobs.delete(id);
  }
}, 60_000);

const JOB_DISK_DIR = join(tmpdir(), 'scanora-audit-jobs');

function persistJobToDisk(job: AuditJob): void {
  try {
    if (!existsSync(JOB_DISK_DIR)) mkdirSync(JOB_DISK_DIR, { recursive: true });
    const safeId = job.id.replace(/[^a-zA-Z0-9_-]/g, '');
    if (!safeId) return;
    // Omit rawLighthouseJson from disk snapshot to keep files lightweight
    const { rawLighthouseJson: _raw, ...lite } = job;
    writeFileSync(join(JOB_DISK_DIR, `${safeId}.json`), JSON.stringify(lite), 'utf8');
  } catch {
    // non-fatal
  }
}

function readJobFromDisk(id: string): AuditJob | undefined {
  try {
    const safeId = id.replace(/[^a-zA-Z0-9_-]/g, '');
    if (!safeId) return undefined;
    const file = join(JOB_DISK_DIR, `${safeId}.json`);
    if (!existsSync(file)) return undefined;
    const parsed = JSON.parse(readFileSync(file, 'utf8')) as AuditJob;
    if (Date.now() - (parsed.createdAt ?? 0) > 60 * 60 * 1000) return undefined;
    return parsed;
  } catch {
    return undefined;
  }
}

export type { AuditJob };
export function getJob(id: string): AuditJob | undefined {
  return _jobs.get(id) ?? readJobFromDisk(id);
}

// ─── PSI with retry — tries twice before giving up ────────────────────────────

import { fetchLighthouseWithRetry } from './lighthouse-retry.js';
import { fetchLighthouse } from '../../../lib/pagespeed.js';

// ─── Core audit runner (no timeout — runs until PSI responds) ─────────────────

async function runAuditJob(job: AuditJob, normalizedUrl: string, psiApiKey?: string): Promise<void> {
  try {
    const startTime = Date.now();

    // Run probe + Lighthouse (with retry) in parallel
    // Lighthouse has its own 120s timeout per attempt; with retry that's up to ~245s total
    let probe: RealProbeResult;
    let lh: LighthouseMetrics | null;

    try {
      // Desktop and mobile PSI run in parallel but mobile is staggered by 3s.
      // This halves the simultaneous key-pool pressure: the 5 desktop runs fire
      // immediately; the 5 mobile runs start after a short delay so they don't
      // all compete for the same keys at the same instant.
      const mobileDelayedRun = new Promise<Awaited<ReturnType<typeof fetchLighthouse>> | null>(
        resolve => setTimeout(
          () => fetchLighthouse(normalizedUrl, 'mobile', psiApiKey ?? undefined).catch(() => null).then(resolve),
          3_000,
        )
      );

      const results = await Promise.all([
        probeUrl(normalizedUrl),
        // Desktop: 5-run median — used for all category scores (SEO, a11y, best-practices, perf)
        fetchLighthouseWithRetry(normalizedUrl, psiApiKey),
        // Mobile: 5-run median — staggered 3s to reduce simultaneous key pressure
        mobileDelayedRun,
        new Promise<void>(resolve => setTimeout(resolve, 900)),
      ] as const);
      probe = results[0];
      lh = results[1];
      const lhMobile = results[2];
      // Attach mobile result to probe so the engine can use it for mobileScore
      if (lhMobile) {
        (probe as typeof probe & { lighthouseMobile?: unknown }).lighthouseMobile = {
          performanceScore: lhMobile.performanceScore,
          runCount: lhMobile.runCount,
          allPerformanceScores: lhMobile.allPerformanceScores,
          scoreMedian: lhMobile.scoreMedian,
          scoreMin: lhMobile.scoreMin,
          scoreMax: lhMobile.scoreMax,
          scoreVariance: lhMobile.scoreVariance,
          highVariance: lhMobile.highVariance,
          lcpMs: lhMobile.lcpMs,
          fcpMs: lhMobile.fcpMs,
          tbtMs: lhMobile.tbtMs,
          clsScore: lhMobile.clsScore,
        };
      }
    } catch (parallelErr) {
      console.error('audit.parallel.error', { error: parallelErr instanceof Error ? parallelErr.message : String(parallelErr) });
      job.status = 'error';
      job.error = 'Audit failed while scanning the site. Please try again.';
      return;
    }

    // ── Pre-scan quality gate (single source of truth) ──
    // The gate runs every reject reason in deterministic order — DNS,
    // TCP, TLS, HTTP, registrar redirect, for-sale, placeholder, soft-404,
    // empty shell — and returns the first one that fires. Each rejection
    // carries a specific user-facing message so the user always knows
    // exactly why the scan stopped and what to fix before retrying.
    // See src/lib/pre-scan-gate.ts for the full pipeline + tests.
    const host = (() => { try { return new URL(normalizedUrl).hostname; } catch { return normalizedUrl; } })();
    const gate = evaluatePreScanGate({
      originalHost: host,
      finalUrl: probe.finalUrl,
      statusCode: probe.statusCode,
      failureReason: probe.failureReason,
      pageTitle: probe.pageTitle,
      html: probe.rawHtml ?? '',
      contentLength: probe.contentLength,
    });

    if (!gate.go) {
      console.info('audit.gate.reject', { host, gate: gate.gate });
      job.status = 'error';
      job.error = gate.message;
      return;
    }

    // ── PSI unavailable — continue with structural-only data ──────────────────
    // When all desktop PSI runs fail (rate-limit, key exhaustion, Google 5xx),
    // we no longer abort the entire audit. Instead we continue with the probe
    // data we have and set psiUnavailable=true on the report so the UI can
    // show an honest banner. The user gets a partial result rather than a
    // hard error — they can re-run later for Lighthouse scores.
    if (!lh) {
      console.warn('[audit] PSI unavailable for', normalizedUrl, '— continuing with structural-only data');
    }

    // Diagnostic checkpoint: PSI is done, gate passed. If we never see the
    // matching "engine.done" log for this jobId in the logs, then something
    // between this point and job.status='done' is hanging silently.
    // eslint-disable-next-line no-console
    console.log('[audit.engine.start]', JSON.stringify({ jobId: job.id, ts: new Date().toISOString() }));

    const processingTimeMs = Date.now() - startTime;

    // ── Engine v8.3: JS-rendered override ────────────────────────────────────
    // When the raw probe detected a JS-framework shell AND Lighthouse returned
    // rendered meta signals, override the raw-HTML-derived values with the
    // post-JS-execution values. This ensures React/Next.js/Nuxt/Vue sites get
    // accurate SEO signal extraction instead of reading an empty shell.
    const rm = lh?.renderedMeta;
    const jsRendered = probe.jsRendered ?? false;
    const useRendered = jsRendered && rm != null;

    if (useRendered) {
      console.log('[audit.jsRendered] Overriding raw-HTML signals with Lighthouse rendered meta', {
        url: normalizedUrl,
        rawTitle: probe.pageTitle,
        renderedTitle: rm?.pageTitle,
      });
    }

    const extendedProbe: RealProbeData = {
      reachable: probe.reachable,
      responseTimeMs: probe.responseTimeMs,
      statusCode: probe.statusCode,
      // Prefer rendered title/description for JS-framework sites
      pageTitle: useRendered && rm?.pageTitle !== undefined ? rm.pageTitle : probe.pageTitle,
      metaDescription: useRendered && rm?.metaDescription !== undefined ? rm.metaDescription : probe.metaDescription,
      hasHttps: probe.hasHttps,
      redirected: probe.redirected,
      finalUrl: probe.finalUrl,
      h1Count: probe.h1Count,
      imageCount: probe.imageCount,
      contentLength: probe.contentLength,
      // Prefer rendered signals for JS-framework sites
      hasCanonical: useRendered && rm?.hasCanonical !== undefined ? rm.hasCanonical : probe.hasCanonical,
      hasOgTags: useRendered && rm?.hasOgTags !== undefined ? rm.hasOgTags : probe.hasOgTags,
      hasSchema: useRendered && rm?.hasSchema !== undefined ? rm.hasSchema : probe.hasSchema,
      hasViewportMeta: useRendered && rm?.hasViewportMeta !== undefined ? rm.hasViewportMeta : probe.hasViewportMeta,
      robotsNoindex: useRendered && rm?.robotsNoindex !== undefined ? rm.robotsNoindex : probe.robotsNoindex,
      blockedByRobots: probe.blockedByRobots,
      hasRobotsTxt: probe.hasRobotsTxt,
      robotsDisallowsAll: probe.robotsDisallowsAll,
      robotsDisallowsCrawlers: probe.robotsDisallowsCrawlers,
      hasSitemap: probe.hasSitemap,
      sitemapFoundViaRobots: probe.sitemapFoundViaRobots,
      sitemapUrlCount: probe.sitemapUrlCount,
      hasXFrameOptions: probe.hasXFrameOptions,
      hasContentSecurityPolicy: probe.hasContentSecurityPolicy,
      hasStrictTransportSecurity: probe.hasStrictTransportSecurity,
      hasReferrerPolicy: probe.hasReferrerPolicy,
      hasPermissionsPolicy: probe.hasPermissionsPolicy,
      hasXContentTypeOptions: probe.hasXContentTypeOptions,
      hasCrossOriginOpenerPolicy: probe.hasCrossOriginOpenerPolicy,
      redirectChainLength: probe.redirectChainLength,
      internalLinkCount: probe.internalLinkCount,
      externalLinkCount: probe.externalLinkCount,
      hasAltTextOnAllImages: useRendered && rm?.hasImagesWithoutAlt !== undefined
        ? !rm.hasImagesWithoutAlt
        : probe.hasAltTextOnAllImages,
      imagesWithoutAlt: probe.imagesWithoutAlt,
      // Engine v8.3: JS-rendered flags
      jsRendered,
      ...(useRendered ? { renderedMeta: rm } : {}),
      // ── Engine v5 — additive premium signals ────────────────────────────
      ...(probe.wwwFallbackUsed !== undefined ? { wwwFallbackUsed: probe.wwwFallbackUsed } : {}),
      ...(probe.httpFallbackUsed !== undefined ? { httpFallbackUsed: probe.httpFallbackUsed } : {}),
      ...(probe.serverSignature !== undefined ? { serverSignature: probe.serverSignature } : {}),
      ...(probe.poweredBy !== undefined ? { poweredBy: probe.poweredBy } : {}),
      ...(probe.contentEncoding !== undefined ? { contentEncoding: probe.contentEncoding } : {}),
      ...(probe.isCompressed !== undefined ? { isCompressed: probe.isCompressed } : {}),
      ...(probe.cacheControl !== undefined ? { cacheControl: probe.cacheControl } : {}),
      ...(probe.hasCacheValidator !== undefined ? { hasCacheValidator: probe.hasCacheValidator } : {}),
      ...(probe.htmlBytes !== undefined ? { htmlBytes: probe.htmlBytes } : {}),
      ...(probe.htmlLang !== undefined ? { htmlLang: probe.htmlLang } : {}),
      ...(probe.hasThemeColor !== undefined ? { hasThemeColor: probe.hasThemeColor } : {}),
      ...(probe.hasManifest !== undefined ? { hasManifest: probe.hasManifest } : {}),
      ...(probe.hasFavicon !== undefined ? { hasFavicon: probe.hasFavicon } : {}),
      ...(probe.resourceHintCount !== undefined ? { resourceHintCount: probe.resourceHintCount } : {}),
      ...(probe.preloadHintCount !== undefined ? { preloadHintCount: probe.preloadHintCount } : {}),
      ...(probe.renderBlockingStylesheets !== undefined ? { renderBlockingStylesheets: probe.renderBlockingStylesheets } : {}),
      ...(probe.blockingScriptsInHead !== undefined ? { blockingScriptsInHead: probe.blockingScriptsInHead } : {}),
      ...(probe.inlineScriptCount !== undefined ? { inlineScriptCount: probe.inlineScriptCount } : {}),
      ...(probe.inlineScriptBytes !== undefined ? { inlineScriptBytes: probe.inlineScriptBytes } : {}),
      ...(probe.externalStylesheetCount !== undefined ? { externalStylesheetCount: probe.externalStylesheetCount } : {}),
      ...(probe.externalScriptCount !== undefined ? { externalScriptCount: probe.externalScriptCount } : {}),
      ...(probe.imageFormats !== undefined ? { imageFormats: probe.imageFormats } : {}),
      // Engine v9 fields
      ...(probe.hasMixedContent !== undefined ? { hasMixedContent: probe.hasMixedContent } : {}),
      ...(probe.mixedContentCount !== undefined ? { mixedContentCount: probe.mixedContentCount } : {}),
      ...(probe.thirdPartyScriptCount !== undefined ? { thirdPartyScriptCount: probe.thirdPartyScriptCount } : {}),
      ...(probe.hasCdn !== undefined ? { hasCdn: probe.hasCdn } : {}),
      ...(probe.cdnProvider !== undefined ? { cdnProvider: probe.cdnProvider } : {}),
      ...(probe.imagesWithoutLazyLoad !== undefined ? { imagesWithoutLazyLoad: probe.imagesWithoutLazyLoad } : {}),
      ...(probe.hasLazyLoadedImages !== undefined ? { hasLazyLoadedImages: probe.hasLazyLoadedImages } : {}),
      ...(probe.modernImageRatio !== undefined ? { modernImageRatio: probe.modernImageRatio } : {}),
      ...(probe.hasModernImageFormats !== undefined ? { hasModernImageFormats: probe.hasModernImageFormats } : {}),
      ...(probe.hasInsecureCookies !== undefined ? { hasInsecureCookies: probe.hasInsecureCookies } : {}),
      ...(probe.cookieMissingSecure !== undefined ? { cookieMissingSecure: probe.cookieMissingSecure } : {}),
      ...(probe.cookieMissingHttpOnly !== undefined ? { cookieMissingHttpOnly: probe.cookieMissingHttpOnly } : {}),
      ...(probe.cookieMissingSameSite !== undefined ? { cookieMissingSameSite: probe.cookieMissingSameSite } : {}),
      ...(probe.serverVersionDisclosed !== undefined ? { serverVersionDisclosed: probe.serverVersionDisclosed } : {}),
      ...(probe.hasContactInfo !== undefined ? { hasContactInfo: probe.hasContactInfo } : {}),
      ...(probe.hasPrivacyPolicy !== undefined ? { hasPrivacyPolicy: probe.hasPrivacyPolicy } : {}),
      ...(probe.hasFontDisplayIssue !== undefined ? { hasFontDisplayIssue: probe.hasFontDisplayIssue } : {}),
      ...(probe.hasPrintStylesheet !== undefined ? { hasPrintStylesheet: probe.hasPrintStylesheet } : {}),
      ...(probe.hasLangAttribute !== undefined ? { hasLangAttribute: probe.hasLangAttribute } : {}),
      // Engine v9 sensitive files fields
      ...(probe.hasExposedFiles !== undefined ? { hasExposedFiles: probe.hasExposedFiles } : {}),
      ...(probe.exposedFiles !== undefined ? { exposedFiles: probe.exposedFiles } : {}),
      ...(lh ? {
        lighthouse: {
          performanceScore: lh.performanceScore,
          accessibilityScore: lh.accessibilityScore,
          seoScore: lh.seoScore,
          bestPracticesScore: lh.bestPracticesScore,
          lcpMs: lh.lcpMs,
          fcpMs: lh.fcpMs,
          tbtMs: lh.tbtMs,
          clsScore: lh.clsScore,
          speedIndex: lh.speedIndex,
          strategy: lh.strategy,
          // Multi-run stability
          runCount: lh.runCount,
          allPerformanceScores: lh.allPerformanceScores,
          scoreMedian: lh.scoreMedian,
          scoreMin: lh.scoreMin,
          scoreMax: lh.scoreMax,
          scoreVariance: lh.scoreVariance,
          highVariance: lh.highVariance,
          // CrUX field data
          crux: lh.crux,
          // Element identification
          ...(lh.lcpElement ? { lcpElement: lh.lcpElement } : {}),
          ...(lh.clsElements ? { clsElements: lh.clsElements } : {}),
          ...(lh.thirdParties ? { thirdParties: lh.thirdParties } : {}),
          ...(lh.opportunities !== undefined ? { opportunities: lh.opportunities } : {}),
        },
      } : {}),
      // Engine 7.0: pass raw HTML and headers to providers
      ...(probe.rawHtml !== undefined ? { rawHtml: probe.rawHtml } : {}),
      ...(probe.responseHeaders !== undefined ? { responseHeaders: probe.responseHeaders } : {}),
      // Engine v8.2: mobile Lighthouse run
      ...((probe as typeof probe & { lighthouseMobile?: unknown }).lighthouseMobile !== undefined
        ? { lighthouseMobile: (probe as typeof probe & { lighthouseMobile?: unknown }).lighthouseMobile }
        : {}),
    } as RealProbeData & { rawHtml?: string; responseHeaders?: Record<string, string> };

    const report = generateAuditReport(normalizedUrl, processingTimeMs, extendedProbe);

    // ── Engine 7.0: Third-party providers + device weighting ──────────────
    try {
      const { runProviders } = await import('../../../lib/providers/orchestrator.js');
      await runProviders(normalizedUrl, extendedProbe, report);
    } catch { /* non-fatal */ }

    // ── Security grade — counts presence of 7 protective headers ──
    {
      const headers: Array<{ key: string; label: string }> = [
        { key: 'hasStrictTransportSecurity', label: 'Strict-Transport-Security' },
        { key: 'hasContentSecurityPolicy',   label: 'Content-Security-Policy' },
        { key: 'hasXFrameOptions',           label: 'X-Frame-Options' },
        { key: 'hasXContentTypeOptions',     label: 'X-Content-Type-Options' },
        { key: 'hasReferrerPolicy',          label: 'Referrer-Policy' },
        { key: 'hasPermissionsPolicy',       label: 'Permissions-Policy' },
        { key: 'hasCrossOriginOpenerPolicy', label: 'Cross-Origin-Opener-Policy' },
      ];
      const detected: string[] = [];
      const missing: string[] = [];
      for (const h of headers) {
        const present = (probe as unknown as Record<string, boolean | undefined>)[h.key] === true;
        if (present) detected.push(h.label); else missing.push(h.label);
      }
      const score = Math.round((detected.length / headers.length) * 100);
      const grade: 'A'|'B'|'C'|'D'|'F' =
        score >= 90 ? 'A' : score >= 75 ? 'B' : score >= 55 ? 'C' : score >= 30 ? 'D' : 'F';
      report.securityGrade = { grade, score, detected, missing };
    }

    // ── Tamper-evident audit fingerprint (SHA-256 prefix) ──
    try {
      const { createHash } = await import('node:crypto');
      const payload = JSON.stringify({
        url: normalizedUrl,
        scannedAt: report.scannedAt,
        scores: report.scores,
        signalCount: report.signals.length,
      });
      report.auditFingerprint = createHash('sha256').update(payload).digest('hex').slice(0, 16);
    } catch { /* non-fatal */ }

    // Layer 4: Compute history delta before saving this run
    try {
      const historyDelta = computeDelta(normalizedUrl, report.scores.overall);
      if (historyDelta) {
        report.history = historyDelta;
      }
      // Collect CWV from fieldData (CrUX) or mobilePerfScore (Lighthouse mobile).
      // The source tag travels with the numbers so the trend chart can never
      // present a lab point as a field point or vice versa.
      const cwv = report.fieldData?.available
        ? {
            lcpMs: report.fieldData.lcpMs ?? null,
            fcpMs: report.fieldData.fcpMs ?? null,
            clsScore: report.fieldData.clsScore ?? null,
            inpMs: report.fieldData.inpMs ?? null,
            source: 'field' as const,
          }
        : report.mobilePerfScore
        ? {
            lcpMs: report.mobilePerfScore.lcpMs ?? null,
            fcpMs: report.mobilePerfScore.fcpMs ?? null,
            clsScore: report.mobilePerfScore.clsScore ?? null,
            inpMs: null,
            source: 'lab' as const,
          }
        : undefined;
      saveHistory(
        normalizedUrl,
        report.scores.overall,
        report.scannedAt,
        cwv,
        report.signals.map(s => s.id),
      );
    } catch (histErr) {
      // History is non-critical — log and continue
      console.warn('audit.history.error', { error: histErr instanceof Error ? histErr.message : String(histErr) });
    }

    job.result = report;
    job.scannedAt = new Date().toISOString();
    // Use the real, detected server location. Falls back to "Unknown
    // location" if geolocation can't reach the upstream API. We never
    // fabricate "Mumbai, India" here anymore — that was a leftover from
    // an earlier deployment region that hadn't been valid for a long
    // time.
    job.serverLocation = await getServerLocation();
    report.scanLocation = job.serverLocation;
    job.rawLighthouseJson = lh?.rawPsiResponse ?? null;

    // ─── Persist audit for shareable /report/:id links ─────────────────────
    // We stamp the auditId on the report BEFORE the job is marked done, so
    // the first poll response that returns the result already includes the
    // persistent ID. The DB write happens fire-and-forget — if it fails the
    // user still gets their in-memory report; only the share link is lost.
    //
    // Retention: paid customers (job.session.isPaid === true) get
    // indefinite retention so their report history persists across
    // billing cycles. Free/anonymous audits get the standard 90-day
    // expiry from FREE_SCAN_RETENTION_MS.
    try {
      const auditId = generateAuditId();
      report.auditId = auditId;
      const sess = job.session;
      void saveAudit({
        id: auditId,
        url: normalizedUrl,
        userId: sess?.userId ?? null,
        report,
        rawPsiResponse: lh?.rawPsiResponse ?? null,
        overallScore: report.scores.overall,
        scannedAt: job.scannedAt,
        isPaid: sess?.isPaid === true,
      }).then(async (saved) => {
        if (!saved || !sess?.userId || !sess.userEmail) return;
        try {
          const [
            { sendEmail },
            { buildAuditEmailHtml },
            { isOptedOut, getOrCreateToken },
          ] = await Promise.all([
            import('../../../server/email.js'),
            import('../../../server/audit-result-email.js'),
            import('../../../server/audit-email-prefs.js'),
          ]);
          if (await isOptedOut(sess.userId)) return;
          const token = await getOrCreateToken(sess.userId);
          const shareUrl = `https://scanoraai.com/report/${auditId}`;
          const unsubscribeUrl = `https://scanoraai.com/api/unsubscribe?token=${token}`;
          const html = buildAuditEmailHtml(
            report as import('../../../lib/ai-engine.js').AuditReport,
            shareUrl,
            unsubscribeUrl,
          );
          await sendEmail({
            to: sess.userEmail,
            subject: `Your ScanoraAI report for ${report.domain} — Score: ${report.scores.overall}/100`,
            html,
            text: `Your audit for ${report.domain} is ready.\n\nScore: ${report.scores.overall}/100 (Grade ${(report as import('../../../lib/ai-engine.js').AuditReport).grades.overall})\n\nView full report: ${shareUrl}\n\nUnsubscribe: ${unsubscribeUrl}`,
          });
          console.log(JSON.stringify({ event: 'audit.email.sent', userId: sess.userId, domain: report.domain }));
        } catch (emailErr) {
          console.warn('[audit.email.error]', emailErr instanceof Error ? emailErr.message : emailErr);
        }
      }).catch((err) => {
        console.warn('[audit.persist.error]', err instanceof Error ? err.message : err);
      });
    } catch (persistErr) {
      console.warn('[audit.persist.error]', persistErr instanceof Error ? persistErr.message : persistErr);
    }

    job.status = 'done';
    persistJobToDisk(job);
    // Cache completed report for 5 minutes to eliminate redundant PSI quota burn on repeat scans
    if (job.result) {
      if (_recentReportCache.size >= 100) {
        const oldestKey = _recentReportCache.keys().next().value;
        if (oldestKey) _recentReportCache.delete(oldestKey);
      }
      _recentReportCache.set(normalizedUrl, {
        report: job.result,
        rawLighthouseJson: job.rawLighthouseJson,
        cachedAt: Date.now(),
      });
    }
    // eslint-disable-next-line no-console
    console.log('[audit.engine.done]', JSON.stringify({ jobId: job.id, ts: new Date().toISOString() }));
  } catch (error) {
    console.error('audit.job.error', { error: error instanceof Error ? error.message : String(error) });
    // Always mark the job terminal — never leave it stuck in 'pending'
    if (job.status === 'pending') {
      job.status = 'error';
      job.error = 'Audit failed unexpectedly. Please try again.';
      persistJobToDisk(job);
    }
  }
}

// ─── Handler ──────────────────────────────────────────────────────────────────

// Deduplication guard: track in-flight requests by normalized URL. Also
// parked on globalThis so module reloads don't drop the dedup window
// (would briefly let through duplicate concurrent submissions of the
// same URL — minor, but free to fix while we're here).
declare global {
   
  var __scanoraInFlight: Map<string, number> | undefined;
  var __scanoraInFlightJobs: Map<string, string> | undefined;
  var __scanoraRecentReports: Map<string, { report: AuditReport; rawLighthouseJson?: unknown; cachedAt: number }> | undefined;
}
const _inFlight: Map<string, number> = globalThis.__scanoraInFlight ?? new Map<string, number>();
globalThis.__scanoraInFlight = _inFlight;
const _inFlightJobs: Map<string, string> = globalThis.__scanoraInFlightJobs ?? new Map<string, string>();
globalThis.__scanoraInFlightJobs = _inFlightJobs;
const _recentReportCache: Map<string, { report: AuditReport; rawLighthouseJson?: unknown; cachedAt: number }> =
  globalThis.__scanoraRecentReports ?? new Map();
globalThis.__scanoraRecentReports = _recentReportCache;
const DEDUP_WINDOW_MS = 2_000;
const REPORT_CACHE_TTL_MS = 5 * 60_000;

export default async function handler(req: Request, res: ExpressResponse): Promise<void> {
  // ─── <noscript> form-fallback detection ──────────────────────────────────
  // The hero CTA is a real <form action="/api/audit" method="POST"> so it
  // works during the 4-8s React hydration window on slow connections AND
  // for users with JavaScript fully disabled. We detect those submissions
  // by checking the Accept header — a real browser form POST sends
  // `Accept: text/html,...` while our hydrated React fetch() call sends
  // `Accept: application/json`. When form-encoded, we 303-redirect to
  // /audit-results?url=... so the SSR page can pick up the URL and start
  // its own job poll. Errors get bounced back to / with ?audit_error=...
  // as a query param. This keeps the JSON API contract identical for the
  // hydrated app while giving the no-JS path a fully functional fallback.
  const accept = String(req.headers.accept ?? '');
  const isFormFallback =
    !accept.includes('application/json') &&
    accept.includes('text/html') &&
    String(req.headers['content-type'] ?? '').includes('application/x-www-form-urlencoded');
  const respondError = (status: number, message: string): void => {
    if (isFormFallback) {
      const target = `/?audit_error=${encodeURIComponent(message)}#hero-input`;
      res.redirect(303, target);
      return;
    }
    void res.status(status).json({ error: message });
  };

  // Rate limit: 10 audits per IP per 10 minutes (each audit = up to 5 PSI runs
  // + multiple external probe calls). Limit is higher than site-audit's 2/10min
  // since a single-page audit is far cheaper than a multi-page crawl.
  const ip = (req.headers['x-forwarded-for'] as string | undefined)?.split(',')[0]?.trim()
    ?? req.socket?.remoteAddress
    ?? 'unknown';
  const rl = checkRateLimit(ip, 10, 10 * 60 * 1000, 'audit-post');
  if (!rl.allowed) {
    respondError(429, `Rate limit reached. Please wait ${rl.retryAfterSecs} seconds before running another audit.`);
    return;
  }

  try {
    const { url, psiApiKey, fresh } = req.body as { url?: string; psiApiKey?: string; fresh?: boolean };
    const bypassCache = fresh === true || req.query?.fresh === '1';

    if (!url || typeof url !== 'string') {
      respondError(400, 'Enter a website URL to analyze (e.g. example.com).');
      return;
    }

    const validation = isValidWebUrl(url);
    if (!validation.valid) {
      respondError(400, validation.reason ?? 'That URL is not valid.');
      return;
    }

    const normalizedUrl = validation.normalized;
    const now = Date.now();

    // 1. Short-TTL cache hit (instant result, zero PSI quota burn)
    if (!bypassCache) {
      const cached = _recentReportCache.get(normalizedUrl);
      if (cached && now - cached.cachedAt < REPORT_CACHE_TTL_MS) {
        const cachedJobId = `job_${now.toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
        _jobs.set(cachedJobId, {
          id: cachedJobId,
          status: 'done',
          createdAt: now,
          result: cached.report,
          rawLighthouseJson: cached.rawLighthouseJson,
        });
        if (isFormFallback) {
          res.redirect(303, `/audit-results?id=${encodeURIComponent(cachedJobId)}&url=${encodeURIComponent(normalizedUrl)}`);
          return;
        }
        void res.status(202).json({ jobId: cachedJobId, cached: true });
        return;
      }
    }

    // 2. Coalesce concurrent in-flight audit for the same normalized URL
    const existingJobId = _inFlightJobs.get(normalizedUrl);
    if (existingJobId) {
      const existingJob = _jobs.get(existingJobId);
      if (existingJob && existingJob.status === 'pending') {
        if (isFormFallback) {
          res.redirect(303, `/audit-results?id=${encodeURIComponent(existingJobId)}&url=${encodeURIComponent(normalizedUrl)}`);
          return;
        }
        void res.status(202).json({ jobId: existingJobId, coalesced: true });
        return;
      }
    }

    const lastSeen = _inFlight.get(normalizedUrl);
    if (lastSeen !== undefined && now - lastSeen < DEDUP_WINDOW_MS) {
      respondError(429, 'An audit for this URL is already in progress. Please wait a moment.');
      return;
    }
    _inFlight.set(normalizedUrl, now);

    // ─── Best-effort session capture ─────────────────────────────────────
    // Audits don't require login — anyone can run one anonymously. But if
    // the request DOES carry a valid session, we capture the user's ID and
    // look up whether they have any fulfilled paid order. Persisted audits
    // for paid users get indefinite retention; everyone else gets the
    // 90-day default. Failure here is non-fatal — we degrade silently to
    // an anonymous free audit.
    //
    // Auth + DB modules are imported dynamically so that pure-function
    // tests (e.g. parked-detection.test.ts which imports isParkedPage from
    // this file) don't have to mock the auth + db chain. Top-level imports
    // would force every consumer of this module to set up vi.mock for
    // BetterAuth, db/client, and db/schema even when the test only needs
    // an exported helper.
    let sessionContext: { userId: string | null; userEmail?: string | null; isPaid: boolean } = { userId: null, isPaid: false };
    try {
      const [{ getCurrentUser }, { db }, { orders }, { eq }] = await Promise.all([
        import('../../user-session.js'),
        import('../../db/client.js'),
        import('../../db/schema.js'),
        import('drizzle-orm'),
      ]);
      const sessionUser = await getCurrentUser(req);
      if (sessionUser?.userId) {
        let isPaid = false;
        try {
          // We treat ANY past order tied to this user as "paid customer"
          // for retention purposes. We don't gate on order status (e.g.
          // 'fulfilled') because a customer who paid and is mid-fulfilment
          // should still keep their audit history.
          const orderRows = await db!
            .select({ id: orders.id })
            .from(orders)
            .where(eq(orders.userId, sessionUser.userId))
            .limit(1);
          isPaid = orderRows.length > 0;
        } catch (lookupErr) {
          // DB unavailable / query failed — log and fall through as free.
          // We do NOT 500 the audit just because we couldn't look up paid status.
          console.warn('[audit.session.paid.lookup.error]',
            lookupErr instanceof Error ? lookupErr.message : String(lookupErr));
        }
        sessionContext = { userId: sessionUser.userId, userEmail: sessionUser.email, isPaid };
      }
    } catch (sessErr) {
      // Session lookup itself failed — proceed anonymously.
      console.warn('[audit.session.lookup.error]',
        sessErr instanceof Error ? sessErr.message : String(sessErr));
    }

    // Create job immediately
    const jobId = `job_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
    const job: AuditJob = { id: jobId, status: 'pending', createdAt: now, session: sessionContext };
    _jobs.set(jobId, job);
    _inFlightJobs.set(normalizedUrl, jobId);

    // Fire-and-forget — but with a hard watchdog. Without this, any
    // unawaited hang inside runAuditJob (a stuck network call in a probe,
    // an unbounded sync loop in scoring, an unresolved promise) leaves
    // the job in 'pending' forever and the client only gives up after
    // its 5-minute poll cap. 4 minutes is generous: PSI itself caps at
    // 120s × 2 retries (~245s) plus engine work; anything past 4 min
    // is genuinely stuck and the user is better off retrying.
    const WATCHDOG_MS = 4 * 60_000;
    const work = runAuditJob(job, normalizedUrl, psiApiKey);
    const watchdog = new Promise<void>(resolve => setTimeout(() => {
      if (job.status === 'pending') {
         
        console.warn('[audit.watchdog.timeout]', JSON.stringify({
          jobId: job.id, url: normalizedUrl, ts: new Date().toISOString(),
        }));
        job.status = 'error';
        job.error = 'The audit took too long to complete. Please try again — most sites finish within 90 seconds.';
      }
      resolve();
    }, WATCHDOG_MS));
    void Promise.race([work, watchdog]).finally(() => {
      _inFlight.delete(normalizedUrl);
      if (_inFlightJobs.get(normalizedUrl) === jobId) {
        _inFlightJobs.delete(normalizedUrl);
      }
    });

    // Respond immediately with job ID — client will poll GET /api/audit/:id.
    // For <noscript> form fallback, redirect the user to /audit-results with
    // the jobId+url as query params; the page can then poll itself just like
    // the hydrated client does.
    if (isFormFallback) {
      const target = `/audit-results?id=${encodeURIComponent(jobId)}&url=${encodeURIComponent(normalizedUrl)}`;
      res.redirect(303, target);
      return;
    }
    void res.status(202).json({ jobId });
  } catch (error) {
    console.error('audit.handler.error', { error: error instanceof Error ? error.message : String(error) });
    respondError(500, 'Audit failed unexpectedly. Please try again.');
  }
}
