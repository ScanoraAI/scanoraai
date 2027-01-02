/**
 * Report-route privacy rules.
 *
 * A /report/:token URL is the access token for the audit behind it, so the
 * path is private data. These tests pin the four rules everything else relies
 * on: which paths are private, how a private path may be written to a log,
 * which headers a private response carries, and that report pages emit no
 * social tags.
 */
import { describe, it, expect } from 'vitest';
import {
  PRIVATE_ROUTE_HEADERS,
  applyPrivateRouteHeaders,
  headPolicyFor,
  isPrivatePath,
  canonicalPathname,
  maskPathForLogs,
  maskReportPathsInText,
  normalizePathname,
  shouldSuppressAnalytics,
} from '../private-routes';

const TOKEN = 'yAFNgqf8RLJqbWDR';

describe('isPrivatePath', () => {
  it('matches report routes with and without a token, query or trailing slash', () => {
    expect(isPrivatePath(`/report/${TOKEN}`)).toBe(true);
    expect(isPrivatePath('/report')).toBe(true);
    expect(isPrivatePath('/report/')).toBe(true);
    expect(isPrivatePath(`/report/${TOKEN}/`)).toBe(true);
    expect(isPrivatePath(`/report/${TOKEN}?utm_source=telegram`)).toBe(true);
    expect(isPrivatePath(`/report/${TOKEN}#top`)).toBe(true);
    expect(isPrivatePath(`/api/report/${TOKEN}`)).toBe(true);
    expect(isPrivatePath('/api/report')).toBe(true);
    expect(isPrivatePath(`report/${TOKEN}`)).toBe(true);
  });

  it('leaves lookalike public paths alone', () => {
    for (const path of [
      '/',
      '/reports',
      '/sample-report',
      '/api/reports',
      '/api/audits',
      '/api/reporting',
      '/blog/report-writing',
      '/pricing',
      '',
    ]) {
      expect(isPrivatePath(path)).toBe(false);
    }
  });

  it('treats the audit API as private, because the id is the only guard', () => {
    for (const path of [
      '/api/audit',
      '/api/audit/abc123',
      '/api/audit/abc123/raw',
      '/API/AUDIT/abc123',
      '/api/audit/abc123?x=1',
    ]) {
      expect(isPrivatePath(path)).toBe(true);
    }
    // A lookalike stays public: the root is an exact segment.
    expect(isPrivatePath('/api/audits')).toBe(false);
  });

  it('treats a dot after a private root as a boundary', () => {
    for (const path of ['/report.TOKEN', '/Report.TOKEN', '/api/report.TOKEN', '/api/audit.TOKEN']) {
      expect(isPrivatePath(path)).toBe(true);
    }
    // Still not a prefix match on ordinary words.
    expect(isPrivatePath('/reports')).toBe(false);
    expect(isPrivatePath('/reporting')).toBe(false);
  });

  it('decodes a doubly-encoded root before deciding', () => {
    expect(canonicalPathname('/%2572eport/ABC')).toBe('/report/abc');
    expect(canonicalPathname('/%252572eport/ABC')).toBe('/%72eport/abc');
    expect(isPrivatePath('/%2572eport/ABC')).toBe(true);
    expect(isPrivatePath('/%252572eport/ABC')).toBe(false);
  });

  it('treats a trailing dot as the same path', () => {
    expect(canonicalPathname('/report/ABC.')).toBe('/report/abc');
    expect(isPrivatePath('/report/ABC.')).toBe(true);
  });

  it('treats missing values as not private', () => {
    expect(isPrivatePath(null)).toBe(false);
    expect(isPrivatePath(undefined)).toBe(false);
  });
});

describe('normalizePathname', () => {
  it('drops query, fragment and trailing slash', () => {
    expect(normalizePathname(`/report/${TOKEN}?a=1`)).toBe(`/report/${TOKEN}`);
    expect(normalizePathname(`/report/${TOKEN}#x`)).toBe(`/report/${TOKEN}`);
    expect(normalizePathname('/report/')).toBe('/report');
    expect(normalizePathname('report')).toBe('/report');
    expect(normalizePathname('')).toBe('');
  });
});

describe('maskPathForLogs', () => {
  it('never returns the token', () => {
    const masked = maskPathForLogs(`/report/${TOKEN}`);
    expect(masked).not.toContain(TOKEN);
    expect(masked).toBe('/report/[redacted]');
  });

  it('masks the API path and any query string', () => {
    expect(maskPathForLogs(`/api/report/${TOKEN}`)).toBe('/api/report/[redacted]');
    expect(maskPathForLogs(`/report/${TOKEN}?utm_source=telegram`)).toBe('/report/[redacted]?[redacted]');
  });

  it('leaves non-report paths untouched, query included', () => {
    expect(maskPathForLogs('/pricing?plan=pro')).toBe('/pricing?plan=pro');
    expect(maskPathForLogs('/api/audit/abc')).toBe('/api/audit/[redacted]');
    expect(maskPathForLogs('')).toBe('');
  });
});

describe('maskReportPathsInText', () => {
  it('strips a report token out of a CSP report or any other log text', () => {
    const report = JSON.stringify({
      'csp-report': {
        'document-uri': `https://scanoraai.com/report/${TOKEN}?utm=1`,
        documentURL: `https://scanoraai.com/api/report/${TOKEN}`,
        'violated-directive': 'img-src',
      },
    });
    const masked = maskReportPathsInText(report);
    expect(masked).not.toContain(TOKEN);
    expect(masked).toContain('/report/[redacted]');
    expect(masked).toContain('/api/report/[redacted]');
    expect(masked).toContain('img-src');
  });

  it('leaves ordinary text and public paths alone', () => {
    const text = 'GET /pricing 200 and /sample-report 200 and /reports 404';
    expect(maskReportPathsInText(text)).toBe(text);
    expect(maskReportPathsInText('')).toBe('');
  });
});

describe('private route headers', () => {
  it('is uncacheable everywhere and never indexed', () => {
    expect(PRIVATE_ROUTE_HEADERS['Cache-Control']).toContain('private');
    expect(PRIVATE_ROUTE_HEADERS['Cache-Control']).toContain('no-store');
    expect(PRIVATE_ROUTE_HEADERS['CDN-Cache-Control']).toBe('no-store');
    expect(PRIVATE_ROUTE_HEADERS['Surrogate-Control']).toBe('no-store');
    expect(PRIVATE_ROUTE_HEADERS.Pragma).toBe('no-cache');
  });

  it('carries noindex, nofollow and noarchive for crawlers', () => {
    const robots = PRIVATE_ROUTE_HEADERS['X-Robots-Tag'];
    expect(robots).toContain('noindex');
    expect(robots).toContain('nofollow');
    expect(robots).toContain('noarchive');
  });

  it('sends no referrer onward', () => {
    expect(PRIVATE_ROUTE_HEADERS['Referrer-Policy']).toBe('no-referrer');
  });

  it('writes every header onto the response', () => {
    const written: Record<string, string> = {};
    applyPrivateRouteHeaders({ setHeader: (name, value) => { written[name] = value; } });
    expect(written).toEqual({ ...PRIVATE_ROUTE_HEADERS });
  });
});

describe('headPolicyFor', () => {
  it('emits no social tags on a report route', () => {
    const policy = headPolicyFor(`/report/${TOKEN}`);
    expect(policy.socialTags).toBe(false);
    expect(policy.robots).toBe('noindex, nofollow, noarchive');
    expect(policy.referrer).toBe('no-referrer');
  });

  it('keeps social tags on public pages', () => {
    expect(headPolicyFor('/pricing').socialTags).toBe(true);
    expect(headPolicyFor('/').socialTags).toBe(true);
  });
});

describe('shouldSuppressAnalytics', () => {
  it('drops events fired on report routes', () => {
    expect(shouldSuppressAnalytics(`/report/${TOKEN}`)).toBe(true);
    expect(shouldSuppressAnalytics(`/api/report/${TOKEN}`)).toBe(true);
  });

  it('keeps ordinary page events', () => {
    expect(shouldSuppressAnalytics('/pricing')).toBe(false);
    expect(shouldSuppressAnalytics('/audit-results')).toBe(false);
    expect(shouldSuppressAnalytics(undefined)).toBe(false);
  });
});

describe('case, encoding and slash variants', () => {
  const variants = [
    `/report/${TOKEN}`,
    `/Report/${TOKEN}`,
    `/REPORT/${TOKEN}`,
    `/Report/${TOKEN}/`,
    `/Report/${TOKEN}?utm_source=telegram`,
    `/%72eport/${TOKEN}`,
    `//report//${TOKEN}`,
  ];

  it('treats every casing of a report path as private', () => {
    for (const path of variants) {
      expect(isPrivatePath(path)).toBe(true);
    }
  });

  it('treats every casing of the report API as private', () => {
    for (const path of [`/api/report/${TOKEN}`, `/Api/Report/${TOKEN}`, `/API/REPORT/${TOKEN}`]) {
      expect(isPrivatePath(path)).toBe(true);
    }
  });

  it('emits no social tags or canonical in any casing', () => {
    for (const path of variants) {
      expect(headPolicyFor(path).socialTags).toBe(false);
    }
    for (const path of [`/Api/Report/${TOKEN}`, `/API/REPORT/${TOKEN}`]) {
      expect(headPolicyFor(path).socialTags).toBe(false);
    }
  });

  it('drops analytics in any casing', () => {
    for (const path of variants) {
      expect(shouldSuppressAnalytics(path)).toBe(true);
    }
    expect(shouldSuppressAnalytics(`/Api/Report/${TOKEN}`)).toBe(true);
  });

  it('masks every casing in a log line, and never leaves the token', () => {
    for (const path of [...variants, `/Api/Report/${TOKEN}`, `/API/REPORT/${TOKEN}`]) {
      const masked = maskPathForLogs(path);
      expect(masked).not.toContain(TOKEN);
      expect(masked).toMatch(/\[redacted\]/);
    }
    expect(maskPathForLogs(`/Report/${TOKEN}?a=1`)).toBe('/report/[redacted]?[redacted]');
  });

  it('masks every casing inside free text', () => {
    for (const path of [`/Report/${TOKEN}`, `/REPORT/${TOKEN}`, `/Api/Report/${TOKEN}`]) {
      const masked = maskReportPathsInText(`GET ${path} 404`);
      expect(masked).not.toContain(TOKEN);
      expect(masked).toContain('[redacted]');
    }
  });

  it('does not widen privacy to public pages that only look similar', () => {
    for (const path of ['/reports', '/Reports', '/api/reports', '/Api/Reports', '/sample-report', '/Sample-Report', '/audit-results']) {
      expect(isPrivatePath(path)).toBe(false);
      expect(shouldSuppressAnalytics(path)).toBe(false);
    }
  });

  it('canonicalises a path for every consumer', () => {
    expect(canonicalPathname('/Report/ABC?x=1')).toBe('/report/abc');
    expect(canonicalPathname('//REPORT//ABC//')).toBe('/report/abc');
    expect(canonicalPathname('/%72eport/ABC')).toBe('/report/abc');
    expect(canonicalPathname('')).toBe('');
    expect(canonicalPathname(null)).toBe('');
    expect(canonicalPathname('/%zz')).toBe('/%zz');
  });
});
