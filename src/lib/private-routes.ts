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

/** Path roots that carry report access tokens. */
export const PRIVATE_ROUTE_ROOTS = ['/report', '/api/report'] as const;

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
  return withSlash.length > 1 && withSlash.endsWith('/')
    ? withSlash.slice(0, -1)
    : withSlash;
}

/**
 * True for /report, /report/<token>, /api/report and /api/report/<id>, with or
 * without a query string. Deliberately not a prefix match: /reports,
 * /sample-report and /api/reports are public pages and stay public.
 */
export function isPrivatePath(pathname: string | null | undefined): boolean {
  const p = normalizePathname(pathname);
  if (!p) return false;
  return PRIVATE_ROUTE_ROOTS.some((root) => p === root || p.startsWith(`${root}/`));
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
  if (!isPrivatePath(raw)) return raw;
  const p = normalizePathname(raw);
  const root =
    PRIVATE_ROUTE_ROOTS.find((r) => p === r || p.startsWith(`${r}/`)) ?? PRIVATE_ROUTE_ROOTS[0];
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
const REPORT_PATH_IN_TEXT = /\/(api\/)?report\/[^\s"'<>?#]*/g;

export function maskReportPathsInText(text: string | null | undefined): string {
  if (!text) return '';
  return String(text).replace(REPORT_PATH_IN_TEXT, (_match, apiPrefix?: string) =>
    `/${apiPrefix ?? ''}report/${REDACTED_SEGMENT}`,
  );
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
 * Analytics: an event whose page is a report URL is dropped outright, never
 * rewritten to a masked variant. Dropping keeps the token out of the sink,
 * the outbound data layer and the server log in one move.
 */
export function shouldSuppressAnalytics(page: string | null | undefined): boolean {
  return isPrivatePath(page);
}
