/**
 * Private report routes — one source of truth.
 *
 * A /report/:token link IS the access token: anyone holding the URL can read
 * the audit behind it. That makes the whole URL private data, which means it
 * must not reach a link preview, a shared cache, a crawler index, a log line
 * or an analytics row.
 *
 * Everything that needs to answer "is this a report URL", "how may I write it
 * to a log" or "which headers does this response need" imports from here, so
 * the client, the HTTP layer and the analytics sink cannot drift apart.
 */

/**
 * Path roots that carry private data.
 *
 * /report and /api/report carry a report access token. /api/audit carries the
 * same audit body keyed by a job id: GET /api/audit/:id returns the full
 * AuditReport for a scanned domain, and /api/audit/:id/raw returns the raw
 * engine payload, so the id is the only thing guarding the response. It lives
 * in memory for the process lifetime and is then read from the persisted
 * store, which is exactly the report exposure under a different name.
 */
export const PRIVATE_ROUTE_ROOTS = ['/report', '/api/report', '/api/audit'] as const;

export type PrivateRouteRoot = (typeof PRIVATE_ROUTE_ROOTS)[number];

/**
 * Path portion only: no query, no fragment, no trailing slash, always leading
 * with "/". "/report/abc?x=1" and "report/abc/" both normalise to "/report/abc".
 */
export function normalizePathname(pathname: string | null | undefined): string {
  if (!pathname) return '';
  const raw = String(pathname).trim();
  if (!raw) return '';
  const cut = raw.search(/[?#]/);
  const pathPart = cut === -1 ? raw : raw.slice(0, cut);
  if (!pathPart) return '';
  const withSlash = pathPart.startsWith('/') ? pathPart : `/${pathPart}`;
  // Collapse repeated slashes: "//report//abc" reaches the router as a report
  // path and must not read as a different route to the privacy check.
  const collapsed = withSlash.replace(/\/{2,}/g, '/');
  // A trailing dot is not a different resource: "/report/tok." reaches the
  // same handler as "/report/tok", so it must not read as a different path to
  // the privacy check either.
  const dotTrimmed = collapsed.length > 1 && collapsed.endsWith('.') ? collapsed.slice(0, -1) : collapsed;
  return dotTrimmed.length > 1 && dotTrimmed.endsWith('/')
    ? dotTrimmed.slice(0, -1)
    : dotTrimmed;
}

/**
 * Percent-decodes up to twice, bounded, and only when it can be done without
 * throwing. Two rounds because a doubly-encoded root ("/%2572eport") decodes
 * once to a still-encoded "/%72eport" and only the second round reaches the
 * real "/report"; a client that encodes a report URL twice must not get a
 * public response for it.
 */
function decodePathBounded(value: string): string {
  let out = value;
  for (let round = 0; round < 2; round++) out = decodePathOnce(out);
  return out;
}

/** Percent-decodes once, and only when it can be done without throwing. */
function decodePathOnce(value: string): string {
  if (!value.includes('%')) return value;
  try {
    return decodeURIComponent(value);
  } catch {
    return value;
  }
}

/**
 * The form every privacy decision is made against: decoded once, slashes
 * collapsed, lower-cased.
 *
 * HTTP paths are case-sensitive, so /Report/<token>, /REPORT/<token> and
 * /Api/Report/<token> reach the router as different routes and 404 — but the
 * URL is still the access token, so those responses must be just as private as
 * the lower-case form. The same goes for a percent-encoded first segment
 * (/%72eport/<token>), which decodes to the real route. Matching is therefore
 * done on this canonical form, never on the raw path.
 *
 * This only widens what counts as private; it never narrows it. The roots stay
 * exact segments, so /reports, /sample-report and /api/reports stay public.
 */
export function canonicalPathname(pathname: string | null | undefined): string {
  const once = normalizePathname(pathname);
  if (!once) return '';
  return normalizePathname(decodePathBounded(once)).toLowerCase();
}

/**
 * The private root this path belongs to, in canonical form, or null.
 * One lookup for every consumer: headers, head policy, analytics, log masking.
 */
export function privateRouteRootFor(
  pathname: string | null | undefined,
): PrivateRouteRoot | null {
  const p = canonicalPathname(pathname);
  if (!p) return null;
  return (
    PRIVATE_ROUTE_ROOTS.find(
      (root) =>
        p === root ||
        p.startsWith(`${root}/`) ||
        // A dot immediately after the root is a boundary too: "/report.<token>"
        // is one segment that reaches no route, and it still carries a token.
        p.startsWith(`${root}.`),
    ) ?? null
  );
}

/**
 * True for /report, /report/<token>, /api/report and /api/report/<id>, with or
 * without a query string. Deliberately not a prefix match: /reports,
 * /sample-report and /api/reports are public pages and stay public.
 */
export function isPrivatePath(pathname: string | null | undefined): boolean {
  return privateRouteRootFor(pathname) !== null;
}

/** The only form a report path may take in a log line or an error message. */
export const REDACTED_SEGMENT = '[redacted]';

/**
 * Returns a log-safe form of a path. Non-report paths are returned unchanged;
 * a report path loses its token and any query string. Never returns the token,
 * so it is safe to call on every request URL before logging it.
 */
export function maskPathForLogs(value: string | null | undefined): string {
  if (!value) return '';
  const raw = String(value);
  const root = privateRouteRootFor(raw);
  if (!root) return raw;
  const hadQuery = /[?#]/.test(raw);
  return `${root}/${REDACTED_SEGMENT}${hadQuery ? '?[redacted]' : ''}`;
}

/**
 * Headers every response on a private report route must carry.
 *
 * `no-store` keeps the response out of the browser cache and out of shared
 * caches; CDN-Cache-Control and Surrogate-Control say the same thing to the
 * CDN layers directly, because they do not always honour the generic header.
 * X-Robots-Tag covers crawlers that never run the page's meta tags.
 * Referrer-Policy: no-referrer stops the token leaking onward to any third
 * party the page links to.
 */
export const PRIVATE_ROUTE_HEADERS: Readonly<Record<string, string>> = {
  'Cache-Control': 'private, no-store, max-age=0',
  'CDN-Cache-Control': 'no-store',
  'Surrogate-Control': 'no-store',
  Pragma: 'no-cache',
  'X-Robots-Tag': 'noindex, nofollow, noarchive',
  'Referrer-Policy': 'no-referrer',
};

/**
 * Report paths inside free text — a log line, an error message, a CSP
 * violation report. Browsers send `document-uri` in every CSP report, and on
 * a report page that URI carries the token, so any text on its way to a log
 * goes through here first.
 */
/**
 * A path in free text, optionally behind a scheme and host, so both
 * `/report/<token>` and `https://scanoraai.com/report/<token>` are caught.
 * Whether it is private is decided by isPrivatePath, not by the pattern, so a
 * percent-encoded or mixed-case variant follows the same rule.
 */
const PATH_IN_TEXT = /(?:[a-z][a-z0-9+.-]*:\/\/[^\s"'<>?#/]+)?\/[^\s"'<>?#]*/gi;
const SCHEME_HOST = /^([a-z][a-z0-9+.-]*:\/\/[^\s"'<>?#/]+)/i;

export function maskReportPathsInText(text: string | null | undefined): string {
  if (!text) return '';
  return String(text).replace(PATH_IN_TEXT, (match) => {
    const host = match.match(SCHEME_HOST)?.[1] ?? '';
    const path = match.slice(host.length);
    if (!isPrivatePath(path)) return match;
    return `${host}${maskPathForLogs(path)}`;
  });
}

/** Minimal shape of a response object that can take headers. */
export interface HeaderSink {
  setHeader(name: string, value: string): void;
}

/** Applies every private-route header. Safe to call more than once. */
export function applyPrivateRouteHeaders(res: HeaderSink): void {
  for (const [name, value] of Object.entries(PRIVATE_ROUTE_HEADERS)) {
    res.setHeader(name, value);
  }
}

/**
 * Head decisions for a route. On a report route the page carries no social
 * tags at all (no Open Graph, no Twitter card, no canonical URL, no
 * description), because any of them would put the token or the scanned domain
 * into somebody's link preview.
 */
export interface HeadPolicy {
  socialTags: boolean;
  robots: string;
  referrer: string;
}

export function headPolicyFor(pathname: string | null | undefined): HeadPolicy {
  return isPrivatePath(pathname)
    ? { socialTags: false, robots: 'noindex, nofollow, noarchive', referrer: 'no-referrer' }
    : { socialTags: true, robots: '', referrer: '' };
}

/**
 * Head policy for any response that is a 404, whatever its path.
 *
 * The classification above decides whether a path is private. This decides what
 * a not-found response may say, and it does not depend on classification at
 * all: an unknown path echoes whatever the request carried, so a canonical URL
 * or an hreflang alternate on a 404 publishes a URL nobody meant to publish.
 */
export const NOT_FOUND_HEAD_POLICY: HeadPolicy = {
  socialTags: false,
  robots: 'noindex, nofollow, noarchive',
  referrer: 'no-referrer',
};

/**
 * Analytics: an event whose page is a report URL is dropped outright, never
 * rewritten to a masked variant. Dropping keeps the token out of the sink,
 * the outbound data layer and the server log in one move.
 */
export function shouldSuppressAnalytics(page: string | null | undefined): boolean {
  return isPrivatePath(page);
}
