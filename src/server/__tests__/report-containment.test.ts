/**
 * Containment guard for report links.
 *
 * A /report/:token URL is the access token. Before this change the site leaked
 * it in four places at once: a bot-facing preview middleware that put the
 * scanned domain and the overall score into <title>/og:title/og:description/
 * og:image and the report id into og:url under "public, max-age=300"; the
 * client report page, which built the same Open Graph tags itself; the root
 * layout, whose site-wide canonical/og:url carried the token; and analytics,
 * which recorded the page path.
 *
 * These are source-level guards. They fail if any of those paths comes back,
 * because each one is a silent exposure that a unit test of behaviour would
 * not necessarily catch.
 */
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { headPolicyFor, isPrivatePath, shouldSuppressAnalytics } from '../../lib/private-routes';

const read = (relative: string) => readFileSync(new URL(relative, import.meta.url), 'utf8');

const entry = read('../../server/entry.ts');
const reportPage = read('../../pages/report.tsx');
const rootLayout = read('../../layouts/RootLayout.tsx');
const clientAnalytics = read('../../lib/analytics.ts');
const analyticsPost = read('../api/analytics/POST.ts');
const reportApi = read('../api/report/[id]/GET.ts');

describe('no bot preview surface', () => {
  it('has no social-crawler middleware left', () => {
    expect(entry).not.toMatch(/SOCIAL_BOT_RE/);
    expect(entry).not.toMatch(/Twitterbot|facebookexternalhit|LinkedInBot/);
  });

  it('builds no Open Graph or Twitter tags on the server', () => {
    expect(entry).not.toMatch(/og:title/);
    expect(entry).not.toMatch(/og:description/);
    expect(entry).not.toMatch(/og:image/);
    expect(entry).not.toMatch(/og:url/);
    expect(entry).not.toMatch(/twitter:card/);
    expect(entry).not.toMatch(/api\/og\?score=/);
  });
});

describe('private headers on every report response', () => {
  it('applies the shared private header set from a path-guarded middleware', () => {
    expect(entry).toMatch(/import \{[^}]*applyPrivateRouteHeaders[^}]*\} from "\.\.\/lib\/private-routes"/);
    expect(entry).toMatch(/if \(!isPrivatePath\(req\.path\)\) return next\(\);/);
    expect(entry).toMatch(/applyPrivateRouteHeaders\(res\);/);
  });

  it('does not let a later Cache-Control overwrite the private directive', () => {
    const occurrences = entry.match(/isPrivatePath\(req\.path\) \? "private, no-store, max-age=0"/g) ?? [];
    // one in the generic page middleware, one on the SSR html send
    expect(occurrences).toHaveLength(2);
  });

  it('masks the report path in every log line that records a URL', () => {
    expect(entry).not.toMatch(/url: req\.url/);
    const masked = entry.match(/url: maskPathForLogs\(req\.url\)/g) ?? [];
    expect(masked.length).toBeGreaterThanOrEqual(3);
  });

  it('redacts CSP violation reports to a bounded field set', () => {
    const csp = entry.slice(entry.indexOf('app.post("/api/csp-report"'));
    const handler = csp.slice(0, csp.indexOf('res.status(204).end();'));
    // The body is reduced to a fixed field set before it can be logged.
    expect(csp).toMatch(/redactCspReport\(req\.body\)/);
    // The raw body is never stringified into the log.
    expect(handler).not.toMatch(/JSON\.stringify\(req\.body/);
    expect(csp).toMatch(/status\(204\)\.end\(\)/);
  });
});

describe('the client report page carries a generic head only', () => {
  it('emits no report title, domain or social tags', () => {
    expect(reportPage).not.toMatch(/og:/);
    expect(reportPage).not.toMatch(/twitter:/);
    expect(reportPage).not.toMatch(/api\/og/);
    expect(reportPage).not.toMatch(/ogUrl/);
    expect(reportPage).not.toMatch(/Audit Report for \{domain\}/);
    expect(reportPage).not.toMatch(/Loading audit report/);
    expect(reportPage).not.toMatch(/Report not found —/);
    expect(reportPage).not.toMatch(/Shared Audit Report/);
  });

  it('marks every branch noindex, nofollow, noarchive with no referrer', () => {
    const robots = reportPage.match(/noindex, nofollow, noarchive/g) ?? [];
    const referrer = reportPage.match(/name="referrer" content="no-referrer"/g) ?? [];
    expect(robots).toHaveLength(4); // ready, loading, error, legacy
    expect(referrer).toHaveLength(4);
  });

  it('still loads the report through the client contract', () => {
    expect(reportPage).toMatch(/\/api\/report\//);
    expect(reportPage).toMatch(/scannedAt/);
    expect(reportPage).toMatch(/expiresAt/);
  });
});

describe('root layout keeps the token out of the head', () => {
  it('gates social tags and the canonical URL behind the head policy', () => {
    expect(rootLayout).toMatch(/headPolicyFor\(pathname\)/);
    const gates = rootLayout.match(/\{headPolicy\.socialTags && \(/g) ?? [];
    expect(gates).toHaveLength(2); // og/twitter block + canonical/og:url block
    expect(rootLayout).toMatch(/headPolicy\.robots/);
    expect(rootLayout).toMatch(/headPolicy\.referrer/);
  });
});

describe('analytics drops report paths', () => {
  it('client refuses before the data layer or the beacon', () => {
    const guard = clientAnalytics.indexOf('shouldSuppressAnalytics(page)');
    const dataLayer = clientAnalytics.indexOf('_signalsDataLayer');
    const beacon = clientAnalytics.indexOf('navigator.sendBeacon');
    expect(guard).toBeGreaterThan(-1);
    expect(guard).toBeLessThan(dataLayer);
    expect(guard).toBeLessThan(beacon);
  });

  it('server refuses before logging or persisting', () => {
    const guard = analyticsPost.indexOf('shouldSuppressAnalytics(');
    const log = analyticsPost.indexOf("console.log('[analytics]'");
    const persist = analyticsPost.indexOf('recordAnalyticsEvent(safe)');
    expect(guard).toBeGreaterThan(-1);
    expect(guard).toBeLessThan(log);
    expect(guard).toBeLessThan(persist);
  });
});

describe('the report API contract is retained', () => {
  it('still returns the report, its timestamps and its expiry', () => {
    expect(reportApi).toMatch(/report: record\.report/);
    expect(reportApi).toMatch(/scannedAt: record\.scannedAt/);
    expect(reportApi).toMatch(/expiresAt: record\.expiresAt/);
    expect(reportApi).toMatch(/createdAt: record\.createdAt/);
  });

  it('still strips the owning user id', () => {
    expect(reportApi).not.toMatch(/userId: record\.userId/);
  });

  it('still enforces expiry through a 404', () => {
    expect(reportApi).toMatch(/status\(404\)/);
  });
});

describe('every casing of a report URL is treated as a report URL', () => {
  const casings = [`/Report/TOKEN`, `/REPORT/TOKEN`, `/Report/TOKEN/`, `/Api/Report/TOKEN`, `/API/REPORT/TOKEN`];

  it('classifies them as private, head-stripped and analytics-free', () => {
    for (const path of casings) {
      expect(isPrivatePath(path)).toBe(true);
      expect(headPolicyFor(path).socialTags).toBe(false);
      expect(headPolicyFor(path).robots).toContain('noindex');
      expect(shouldSuppressAnalytics(path)).toBe(true);
    }
  });

  it('normalises the path before the root layout decides', () => {
    expect(rootLayout).toMatch(/canonicalPathname/);
    expect(rootLayout).toMatch(/privatePrefixes\.some\(prefix => canonicalPath === prefix/);
  });

  it('keeps the guard the first thing that sees a report path', () => {
    expect(entry).toMatch(/if \(!isPrivatePath\(req\.path\)\) return next\(\);/);
  });
});
