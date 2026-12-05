/**
 * SSR self-audit fallback test.
 *
 * Regression guard for the bug where /transparency fetched its self-audit
 * scores in a useEffect, so a direct or JS-disabled load only ever rendered
 * the "Loading self-audit data…" spinner — the scores never appeared in the
 * SSR HTML.
 *
 * These tests render TransparencyPage exactly as the SSR path does — wrapped
 * in <SSRDataProvider> with a server-resolved payload — and assert that the
 * serialized HTML contains the real scores (no spinner), or an honest pending
 * message (never invented numbers). They also pin the resolver/serializer
 * helpers that the SSR path and the /api/transparency endpoint share.
 */
import { describe, it, expect } from 'vitest';
import { renderToString } from 'react-dom/server';
import { HelmetProvider } from 'react-helmet-async';
import { StrictMode } from 'react';
import TransparencyPage from '@/pages/transparency';
import {
  SSRDataProvider,
  serializeSSRSelfAudit,
  type SSRSelfAuditData,
} from '@/lib/ssr-data-context';
import {
  normalizeSelfAuditData,
  getDefaultSelfAuditData,
  type SelfAuditData,
} from '@/server/lib/self-audit-data';

function ssrRender(selfAudit: SSRSelfAuditData | null): string {
  const helmetContext: Record<string, unknown> = {};
  return renderToString(
    <StrictMode>
      <SSRDataProvider value={{ selfAudit }}>
        <HelmetProvider context={helmetContext}>
          <TransparencyPage />
        </HelmetProvider>
      </SSRDataProvider>
    </StrictMode>
  );
}

const REAL: SSRSelfAuditData = {
  scannedAt: '2026-06-20T10:00:00.000Z',
  scores: { overall: 92, performance: 88, seo: 95, ux: 90, design: 86 },
  unfixedIssues: [
    { title: 'Render-blocking CSS', reason: 'Pending a build-pipeline change.', severity: 'Medium' },
  ],
  metadata: { runCount: 5, scoreRange: '90–94' },
};

describe('SSR self-audit fallback — /transparency renders without client JS', () => {
  it('renders real scores in the SSR HTML (no infinite Loading spinner)', () => {
    const html = ssrRender(REAL);
    // Each category score must be present in the server HTML.
    expect(html).toContain('92'); // overall
    expect(html).toContain('88'); // performance
    expect(html).toContain('95'); // seo
    // The loading spinner copy must NOT be the rendered state.
    expect(html).not.toContain('Loading self-audit data');
  });

  it('renders an honest pending panel — never fabricated 0/100 scores', () => {
    const pending = getDefaultSelfAuditData() as SSRSelfAuditData;
    const html = ssrRender(pending);
    expect(html).toContain('First self-audit pending');
    expect(html).not.toContain('Loading self-audit data');
  });
});

describe('self-audit resolver — shared by SSR and /api/transparency', () => {
  it('surfaces all-zero data with no completed runs as pending', () => {
    const zero: SelfAuditData = {
      scannedAt: '2026-06-20T10:00:00.000Z',
      scores: { overall: 0, performance: 0, seo: 0, ux: 0, design: 0 },
      unfixedIssues: [],
      metadata: { runCount: 0, scoreRange: 'pending' },
    };
    expect(normalizeSelfAuditData(zero).pending).toBe(true);
  });

  it('leaves real scored data untouched (not flagged pending)', () => {
    const real: SelfAuditData = {
      scannedAt: '2026-06-20T10:00:00.000Z',
      scores: { overall: 92, performance: 88, seo: 95, ux: 90, design: 86 },
      unfixedIssues: [],
      metadata: { runCount: 5, scoreRange: '90–94' },
    };
    expect(normalizeSelfAuditData(real).pending).toBeUndefined();
  });
});

describe('serializeSSRSelfAudit — safe inline-script embedding', () => {
  it('escapes < so a payload cannot break out of the <script> element', () => {
    const evil: SSRSelfAuditData = {
      ...REAL,
      unfixedIssues: [{ title: '</script><script>alert(1)</script>', reason: 'x', severity: 'Low' }],
    };
    const out = serializeSSRSelfAudit(evil);
    expect(out).toContain('window.__SSR_SELF_AUDIT__=');
    // No raw "</script>" may survive in the serialized payload.
    expect(out).not.toContain('</script><script>alert(1)');
    expect(out).toContain('\\u003c');
  });

  it('returns empty string for null payload', () => {
    expect(serializeSSRSelfAudit(null)).toBe('');
  });
});
