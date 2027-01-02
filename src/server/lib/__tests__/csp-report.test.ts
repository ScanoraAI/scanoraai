/**
 * CSP report redaction.
 *
 * The rule: a violation report may put a fixed, small set of fields into the
 * log, and nothing else. In particular the document URI must never be written,
 * because on a report page it is the access token, and the blocked URI and
 * source file must be masked, because they can be any URL the page touched.
 */
import { describe, it, expect } from 'vitest';
import { CSP_FIELD_MAX, redactCspReport } from '../csp-report';

const TOKEN = 'yAFNgqf8RLJqbWDR';

const report = (overrides: Record<string, unknown> = {}) => ({
  'csp-report': {
    'document-uri': `https://scanoraai.com/report/${TOKEN}`,
    'violated-directive': 'img-src',
    'effective-directive': 'img-src',
    disposition: 'enforce',
    'blocked-uri': 'https://tracker.example/pixel.gif',
    'source-file': 'https://scanoraai.com/assets/app.js',
    'line-number': 42,
    'script-sample': 'some inline script',
    'user-agent': 'Mozilla/5.0 secret-ish',
    ...overrides,
  },
});

describe('redactCspReport', () => {
  it('keeps the bounded field set and never the document URI', () => {
    const out = redactCspReport(report());
    expect(out).not.toBeNull();
    expect(out?.violatedDirective).toBe('img-src');
    expect(out?.effectiveDirective).toBe('img-src');
    expect(out?.disposition).toBe('enforce');
    expect(out?.blockedUri).toBe('https://tracker.example/pixel.gif');
    expect(out?.sourceFile).toBe('https://scanoraai.com/assets/app.js');
    expect(out?.lineNumber).toBe(42);
    expect(JSON.stringify(out)).not.toContain(TOKEN);
    expect(JSON.stringify(out)).not.toContain('document-uri');
  });

  it('reduces a report page document URI to a masked path', () => {
    const out = redactCspReport(report());
    expect(out?.documentPath).toBe('/report/[redacted]');
  });

  it('drops fields outside the bounded set', () => {
    const serialized = JSON.stringify(redactCspReport(report()));
    expect(serialized).not.toContain('script-sample');
    expect(serialized).not.toContain('user-agent');
    expect(serialized).not.toContain('some inline script');
    expect(serialized).not.toContain('secret-ish');
  });

  it('masks a report token that appears in a blocked URI', () => {
    const out = redactCspReport(report({ 'blocked-uri': `https://scanoraai.com/report/${TOKEN}` }));
    expect(JSON.stringify(out)).not.toContain(TOKEN);
    expect(out?.blockedUri).toContain('/report/[redacted]');
  });

  it('caps every field so one report cannot flood the log', () => {
    const out = redactCspReport(report({ 'blocked-uri': 'x'.repeat(5000), 'source-file': 'y'.repeat(5000) }));
    expect((out?.blockedUri.length ?? 0)).toBeLessThanOrEqual(CSP_FIELD_MAX + 1);
    expect((out?.sourceFile.length ?? 0)).toBeLessThanOrEqual(CSP_FIELD_MAX + 1);
  });

  it('accepts the Reporting API wrapper as well as the legacy one', () => {
    const out = redactCspReport({ body: { 'violated-directive': 'script-src', 'documentURL': 'https://scanoraai.com/pricing' } });
    expect(out?.violatedDirective).toBe('script-src');
    expect(out?.documentPath).toBe('/pricing');
  });

  it('returns null when there is nothing usable', () => {
    expect(redactCspReport(null)).toBeNull();
    expect(redactCspReport('nope')).toBeNull();
    expect(redactCspReport({})).toBeNull();
    expect(redactCspReport({ 'csp-report': {} })).toBeNull();
  });
});
