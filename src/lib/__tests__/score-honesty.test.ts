/**
 * Score honesty contract — four invariants, proven without the network.
 *
 *   1. An unknown or invalid lab value is never a measured zero.
 *   2. A genuine zero stays a valid measured zero.
 *   3. A fatal or unrelated PSI/Lighthouse failure never produces a score.
 *   4. Field (CrUX) and lab (Lighthouse) evidence stay distinguishable.
 *
 * Every test stubs global.fetch with a recorded PSI payload and asserts the
 * exact call count, so a real request cannot slip through and no PSI quota is
 * spent. Run-level tests go through fetchLighthouse; report-level tests go
 * through generateAuditReport with a crafted probe.
 */

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { LighthouseMetrics } from '@/lib/pagespeed';
import { fetchLighthouse } from '@/lib/pagespeed';
import { generateAuditReport, type RealProbeData } from '@/lib/ai-engine';
import { _resetBreakerForTests } from '@/lib/psi-circuit-breaker';

const API_KEY = 'test-key-not-real-0123456789';
const TEST_URL = 'https://example.test/';

// ─── PSI payload fixtures ─────────────────────────────────────────────────────

interface PayloadOptions {
  perf?: number | null;
  a11y?: number | null;
  seo?: number | null;
  bp?: number | null;
  tbt?: number | null;
  runtimeError?: { code: string; message: string };
}

/** A minimal but structurally valid PSI response. */
function psiPayload(opts: PayloadOptions = {}) {
  const category = (score: number | null | undefined) =>
    score === undefined ? undefined : { score, auditRefs: [] };

  return {
    lighthouseResult: {
      categories: {
        performance: category(opts.perf),
        accessibility: category(opts.a11y),
        seo: category(opts.seo),
        'best-practices': category(opts.bp),
      },
      audits: {
        'largest-contentful-paint': { id: 'largest-contentful-paint', score: 0.9, numericValue: 1200 },
        'first-contentful-paint': { id: 'first-contentful-paint', score: 0.9, numericValue: 900 },
        ...(opts.tbt === undefined
          ? {}
          : { 'total-blocking-time': { id: 'total-blocking-time', score: 1, numericValue: opts.tbt } }),
        'cumulative-layout-shift': { id: 'cumulative-layout-shift', score: 1, numericValue: 0 },
      },
      configSettings: { formFactor: 'desktop' },
      ...(opts.runtimeError ? { runtimeError: opts.runtimeError } : {}),
    },
    // No loadingExperience: CrUX unavailable, which is the common case.
  };
}

function okResponse(payload: unknown) {
  return {
    ok: true,
    status: 200,
    headers: { get: () => null },
    json: async () => payload,
  } as unknown as Response;
}

/**
 * Stub fetch to replay the given payloads in order, one per call.
 * Returns the mock so tests can assert the call count.
 */
function stubPsi(payloads: unknown[]) {
  let i = 0;
  const mock = vi.fn(async () => {
    const payload = payloads[Math.min(i, payloads.length - 1)];
    i += 1;
    return okResponse(payload);
  });
  vi.stubGlobal('fetch', mock);
  return mock;
}

function repeat(payload: unknown, times = 5) {
  return Array.from({ length: times }, () => payload);
}

// ─── Report-level fixture ─────────────────────────────────────────────────────

function baseProbe(overrides: Partial<RealProbeData> = {}): RealProbeData {
  return {
    reachable: true,
    responseTimeMs: 240,
    statusCode: 200,
    pageTitle: 'Example Test Page',
    metaDescription: 'A page used by the honesty test suite.',
    hasHttps: true,
    redirected: false,
    finalUrl: TEST_URL,
    h1Count: 1,
    imageCount: 3,
    contentLength: 24_000,
    hasCanonical: true,
    hasOgTags: true,
    hasSchema: true,
    hasViewportMeta: true,
    robotsNoindex: false,
    blockedByRobots: false,
    hasRobotsTxt: true,
    robotsDisallowsAll: false,
    robotsDisallowsCrawlers: false,
    hasSitemap: true,
    sitemapFoundViaRobots: true,
    sitemapUrlCount: 12,
    hasXFrameOptions: true,
    hasContentSecurityPolicy: true,
    hasStrictTransportSecurity: true,
    hasReferrerPolicy: true,
    hasPermissionsPolicy: true,
    hasXContentTypeOptions: true,
    hasCrossOriginOpenerPolicy: true,
    redirectChainLength: 0,
    internalLinkCount: 30,
    externalLinkCount: 4,
    hasAltTextOnAllImages: true,
    imagesWithoutAlt: 0,
    ...overrides,
  };
}

function labMetrics(overrides: Partial<LighthouseMetrics> = {}): LighthouseMetrics {
  return {
    performanceScore: 80,
    accessibilityScore: 90,
    seoScore: 90,
    bestPracticesScore: 90,
    lcpMs: 1200,
    fcpMs: 900,
    tbtMs: 120,
    clsScore: 0.01,
    speedIndex: 1500,
    strategy: 'desktop',
    source: 'lighthouse',
    runCount: 5,
    allPerformanceScores: [80, 80, 80, 80, 80],
    scoreMedian: 80,
    scoreMin: 80,
    scoreMax: 80,
    scoreVariance: 0,
    highVariance: false,
    crux: { available: false },
    ...overrides,
  };
}

beforeEach(() => {
  _resetBreakerForTests();
});

afterEach(() => {
  vi.unstubAllGlobals();
  _resetBreakerForTests();
});

// ─── Invariant 1 and 3: a run that measured nothing is not a run ─────────────

describe('fetchLighthouse — an unscored category is unknown, not zero', () => {
  it('rejects every run whose performance category is missing', async () => {
    const mock = stubPsi(repeat(psiPayload({ perf: null })));

    const result = await fetchLighthouse(TEST_URL, 'desktop', API_KEY);

    expect(result).toBeNull();
    expect(mock).toHaveBeenCalledTimes(5);
  });

  it('rejects out-of-range and non-numeric category scores instead of coercing them', async () => {
    const payloads = [
      psiPayload({ perf: 1.4 }),          // above the 0–1 scale
      psiPayload({ perf: -0.2 }),         // below it
      psiPayload({ perf: '0.9' as unknown as number }),
      psiPayload({ perf: Number.NaN }),
      psiPayload({ perf: null }),
    ];
    const mock = stubPsi(payloads);

    const result = await fetchLighthouse(TEST_URL, 'desktop', API_KEY);

    expect(result).toBeNull();
    expect(mock).toHaveBeenCalledTimes(5);
  });

  it('rejects Lighthouse runtime errors (NO_FCP, ERRORED_DOCUMENT_REQUEST)', async () => {
    const mock = stubPsi(
      repeat(
        psiPayload({
          perf: null,
          runtimeError: { code: 'NO_FCP', message: 'The page did not paint any content.' },
        }),
      ),
    );

    const result = await fetchLighthouse(TEST_URL, 'desktop', API_KEY);

    expect(result).toBeNull();
    expect(mock).toHaveBeenCalledTimes(5);
  });

  it('drops only the errored run and medians over the rest', async () => {
    const good = psiPayload({ perf: 0.72, a11y: 0.9, seo: 0.9, bp: 0.9 });
    const errored = psiPayload({
      perf: null,
      runtimeError: { code: 'ERRORED_DOCUMENT_REQUEST', message: 'net::ERR_FAILED' },
    });
    const mock = stubPsi([good, good, good, good, errored]);

    const result = await fetchLighthouse(TEST_URL, 'desktop', API_KEY);

    expect(result).not.toBeNull();
    expect(result!.runCount).toBe(4);
    expect(result!.performanceScore).toBe(72);
    expect(result!.allPerformanceScores).toEqual([72, 72, 72, 72]);
    expect(mock).toHaveBeenCalledTimes(5);
  });
});

// ─── Invariant 2: a genuine zero survives ────────────────────────────────────

describe('fetchLighthouse — a genuine zero is a measurement', () => {
  it('keeps a real 0 performance score', async () => {
    const mock = stubPsi(repeat(psiPayload({ perf: 0, a11y: 0, seo: 0, bp: 0 })));

    const result = await fetchLighthouse(TEST_URL, 'desktop', API_KEY);

    expect(result).not.toBeNull();
    expect(result!.performanceScore).toBe(0);
    expect(result!.allPerformanceScores).toEqual([0, 0, 0, 0, 0]);
    expect(result!.runCount).toBe(5);
    expect(result!.accessibilityScore).toBe(0);
    expect(mock).toHaveBeenCalledTimes(5);
  });

  it('medians over successful runs only, with no zeros padded in', async () => {
    const good = psiPayload({ perf: 0.8, a11y: 0.8, seo: 0.8, bp: 0.8 });
    const missing = psiPayload({ perf: null });
    const mock = stubPsi([good, good, missing, good, missing]);

    const result = await fetchLighthouse(TEST_URL, 'desktop', API_KEY);

    expect(result).not.toBeNull();
    expect(result!.runCount).toBe(3);
    expect(result!.performanceScore).toBe(80);
    expect(result!.allPerformanceScores).toEqual([80, 80, 80]);
    expect(result!.allPerformanceScores).not.toContain(0);
    expect(mock).toHaveBeenCalledTimes(5);
  });
});

// ─── Invariant 3: an unrelated category failure stays unavailable ────────────

describe('fetchLighthouse — an unrelated category error', () => {
  it('leaves the unscored categories null while keeping the measured one', async () => {
    const mock = stubPsi(repeat(psiPayload({ perf: 0.9, a11y: null, seo: null, bp: null })));

    const result = await fetchLighthouse(TEST_URL, 'desktop', API_KEY);

    expect(result).not.toBeNull();
    expect(result!.performanceScore).toBe(90);
    expect(result!.accessibilityScore).toBeNull();
    expect(result!.seoScore).toBeNull();
    expect(result!.bestPracticesScore).toBeNull();
    expect(mock).toHaveBeenCalledTimes(5);
  });
});

// ─── Report level: the engine cannot manufacture a score ────────────────────

describe('generateAuditReport — lab evidence handling', () => {
  it('does not blend an unscored accessibility category into UX', () => {
    const withoutLab = generateAuditReport(TEST_URL, 1000, baseProbe());
    const withBrokenA11y = generateAuditReport(
      TEST_URL,
      1000,
      baseProbe({
        lighthouse: labMetrics({ accessibilityScore: null, seoScore: null, bestPracticesScore: null }),
      }),
    );

    expect(withBrokenA11y.dataSources?.ux.lighthouse).toBe(false);
    expect(withBrokenA11y.scores.ux).toBe(withoutLab.scores.ux);
  });

  it('keeps a missing TBT null instead of reporting 0ms', () => {
    const report = generateAuditReport(
      TEST_URL,
      1000,
      baseProbe({ lighthouse: labMetrics({ tbtMs: null }) }),
    );

    expect(report.lighthouseAvailable).toBe(true);
    expect(report.metrics.tbtMs).toBeNull();
  });

  it('keeps a genuine zero mobile score rather than clamping it up', () => {
    const report = generateAuditReport(
      TEST_URL,
      1000,
      baseProbe({
        lighthouse: labMetrics({ performanceScore: 0 }),
        lighthouseMobile: {
          performanceScore: 0,
          runCount: 5,
          allPerformanceScores: [0, 0, 0, 0, 0],
          scoreMedian: 0,
          scoreMin: 0,
          scoreMax: 0,
        },
      }),
    );

    // Performance is the mobile score, so a real 0 publishes as 0, not the old
    // [8, 96] floor of 8.
    expect(report.dataSources?.mobileLighthouse).toBe(true);
    expect(report.scores.performance).toBe(0);
    expect(report.metrics.mobileScore).toBe(0);
  });

  it('does not let the desktop performance score stand in for the mobile one', () => {
    const desktopOnly = generateAuditReport(
      TEST_URL,
      1000,
      baseProbe({ lighthouse: labMetrics({ performanceScore: 95 }) }),
    );

    // No mobile run: the category is unverified and the notice fires, rather
    // than 95 being published as the performance score.
    expect(desktopOnly.dataSources?.performance.verified).toBe(false);
    expect(desktopOnly.dataSources?.performance.lighthouse).toBe(true);
    expect(desktopOnly.signals.some((s) => s.id === 'performance-unverified')).toBe(true);
  });

  it('keeps both ends of the accessibility scale (0 and 100)', () => {
    const zero = generateAuditReport(
      TEST_URL,
      1000,
      baseProbe({ lighthouse: labMetrics({ accessibilityScore: 0 }) }),
    );
    const hundred = generateAuditReport(
      TEST_URL,
      1000,
      baseProbe({ lighthouse: labMetrics({ accessibilityScore: 100 }) }),
    );

    expect(zero.metrics.accessibilityScore).toBe(0);
    expect(hundred.metrics.accessibilityScore).toBe(100);
  });

  it('leaves accessibility unknown when Lighthouse did not score it', () => {
    const report = generateAuditReport(
      TEST_URL,
      1000,
      baseProbe({ lighthouse: labMetrics({ accessibilityScore: null }) }),
    );

    expect(report.metrics.accessibilityScore).toBeNull();
  });

  it('flags the mobile run as its own evidence source', () => {
    const report = generateAuditReport(
      TEST_URL,
      1000,
      baseProbe({
        lighthouse: labMetrics(),
        lighthouseMobile: { performanceScore: 55, runCount: 5 },
      }),
    );

    expect(report.dataSources?.mobileLighthouse).toBe(true);
    expect(report.mobilePerfScore?.score).toBe(55);
  });

  it('reports no Lighthouse vitals at all when the run failed', () => {
    const report = generateAuditReport(TEST_URL, 1000, baseProbe());

    expect(report.lighthouseAvailable).toBe(false);
    expect(report.metrics.lcpSeconds).toBe('');
    expect(report.metrics.tbtMs).toBeNull();
    expect(report.metrics.accessibilityScore).toBeNull();
  });
});

// ─── Invariant 4: field and lab stay distinguishable ────────────────────────

describe('audit history — CWV points carry their evidence source', () => {
  it('records and replays field and lab points separately', async () => {
    const dir = await import('node:fs/promises').then((fs) =>
      fs.mkdtemp('/tmp/scanora-cwv-'),
    );
    process.env.AUDIT_HISTORY_DIR = dir;

    const { saveHistory, computeDelta } = await import('@/lib/audit-history');
    const url = 'https://history.example.test/';

    saveHistory(url, 70, '2026-12-30T10:00:00.000Z', {
      lcpMs: 2100,
      fcpMs: 1500,
      clsScore: 0.02,
      inpMs: 180,
      source: 'field',
    });
    saveHistory(url, 74, '2026-12-31T10:00:00.000Z', {
      lcpMs: 1900,
      fcpMs: 1400,
      clsScore: 0.01,
      inpMs: null,
      source: 'lab',
    });

    const delta = computeDelta(url, 76);

    expect(delta).not.toBeNull();
    expect(delta!.cwvHistory?.map((p) => p.source)).toEqual(['field', 'lab']);

    delete process.env.AUDIT_HISTORY_DIR;
  });
});
