/**
 * Competitor benchmark comparator tests.
 *
 * Pure-function module; we synthesise LighthouseMetrics shapes inline.
 * Coverage:
 *   - All 6 metric rows present for a complete comparison
 *   - Verdict math: lower-is-better (LCP, CLS, INP, TBT, FCP)
 *                   higher-is-better (Score)
 *   - Noise floors: small CLS gap → tie; small score gap → tie; small %
 *     gap on time metrics → tie
 *   - Missing metrics → 'incomparable' on the affected row only
 *   - Both sides null → every row 'incomparable', headline says so
 *   - Headline string formats correctly for each outcome
 *   - INP read from CrUX (lab data has no INP equivalent)
 */
import { describe, it, expect } from 'vitest';
import { compareToRival } from '../competitor-benchmark.js';
import type { LighthouseMetrics } from '../pagespeed.js';

function metrics(over: Partial<LighthouseMetrics>): LighthouseMetrics {
  return {
    performanceScore: 80,
    accessibilityScore: 90,
    seoScore: 90,
    bestPracticesScore: 90,
    lcpMs: 2_500,
    fcpMs: 1_500,
    tbtMs: 200,
    clsScore: 0.05,
    speedIndex: 3_000,
    strategy: 'mobile',
    source: 'lighthouse',
    runCount: 5,
    allPerformanceScores: [80, 80, 80, 80, 80],
    scoreMedian: 80,
    scoreMin: 80,
    scoreMax: 80,
    scoreVariance: 0,
    highVariance: false,
    crux: { available: true, inpMs: 200 },
    ...over,
  };
}

describe('compareToRival — happy path', () => {
  it('returns 6 metric rows', () => {
    const r = compareToRival('https://a', 'https://b', metrics({}), metrics({}));
    expect(r.metrics).toHaveLength(6);
    expect(r.metrics.map((m) => m.metric)).toEqual(['LCP', 'CLS', 'INP', 'TBT', 'FCP', 'Score']);
  });

  it('user wins LCP when their value is materially lower', () => {
    const r = compareToRival(
      'https://a',
      'https://b',
      metrics({ lcpMs: 2_000 }),
      metrics({ lcpMs: 4_000 }),
    );
    expect(r.metrics.find((m) => m.metric === 'LCP')!.verdict).toBe('user-wins');
  });

  it('rival wins CLS when their value is lower', () => {
    const r = compareToRival(
      'https://a',
      'https://b',
      metrics({ clsScore: 0.20 }),
      metrics({ clsScore: 0.05 }),
    );
    expect(r.metrics.find((m) => m.metric === 'CLS')!.verdict).toBe('rival-wins');
  });

  it('user wins Score when HIGHER (only higher-is-better metric)', () => {
    const r = compareToRival(
      'https://a',
      'https://b',
      metrics({ performanceScore: 90 }),
      metrics({ performanceScore: 60 }),
    );
    expect(r.metrics.find((m) => m.metric === 'Score')!.verdict).toBe('user-wins');
  });

  it('rival wins Score when their score is higher', () => {
    const r = compareToRival(
      'https://a',
      'https://b',
      metrics({ performanceScore: 60 }),
      metrics({ performanceScore: 90 }),
    );
    expect(r.metrics.find((m) => m.metric === 'Score')!.verdict).toBe('rival-wins');
  });
});

describe('compareToRival — noise floors', () => {
  it('treats <1pt CLS gap as a tie (absolute floor 0.01)', () => {
    const r = compareToRival(
      'https://a',
      'https://b',
      metrics({ clsScore: 0.045 }),
      metrics({ clsScore: 0.050 }),
    );
    expect(r.metrics.find((m) => m.metric === 'CLS')!.verdict).toBe('tie');
  });

  it('treats <3pt score gap as a tie', () => {
    const r = compareToRival(
      'https://a',
      'https://b',
      metrics({ performanceScore: 80 }),
      metrics({ performanceScore: 82 }),
    );
    expect(r.metrics.find((m) => m.metric === 'Score')!.verdict).toBe('tie');
  });

  it('treats <5% LCP gap as a tie', () => {
    // 2000 vs 2050 = 2.5% gap → tie
    const r = compareToRival(
      'https://a',
      'https://b',
      metrics({ lcpMs: 2_000 }),
      metrics({ lcpMs: 2_050 }),
    );
    expect(r.metrics.find((m) => m.metric === 'LCP')!.verdict).toBe('tie');
  });

  it('5%+ LCP gap is NOT a tie', () => {
    // 2000 vs 2200 = 10% gap → user wins
    const r = compareToRival(
      'https://a',
      'https://b',
      metrics({ lcpMs: 2_000 }),
      metrics({ lcpMs: 2_200 }),
    );
    expect(r.metrics.find((m) => m.metric === 'LCP')!.verdict).toBe('user-wins');
  });
});

describe('compareToRival — missing data', () => {
  it('marks a row incomparable when ONE side is missing the metric', () => {
    const r = compareToRival(
      'https://a',
      'https://b',
      metrics({ lcpMs: null }),
      metrics({ lcpMs: 2_000 }),
    );
    const lcp = r.metrics.find((m) => m.metric === 'LCP')!;
    expect(lcp.verdict).toBe('incomparable');
    expect(lcp.userValue).toBeNull();
    expect(lcp.rivalValue).toBe(2_000);
    expect(lcp.delta).toBeNull();
  });

  it('marks INP incomparable when CrUX is unavailable on one side', () => {
    const r = compareToRival(
      'https://a',
      'https://b',
      metrics({ crux: { available: false } }),
      metrics({ crux: { available: true, inpMs: 250 } }),
    );
    const inp = r.metrics.find((m) => m.metric === 'INP')!;
    expect(inp.verdict).toBe('incomparable');
  });

  it('reads INP from CrUX when both sides have it available', () => {
    const r = compareToRival(
      'https://a',
      'https://b',
      metrics({ crux: { available: true, inpMs: 150 } }),
      metrics({ crux: { available: true, inpMs: 400 } }),
    );
    const inp = r.metrics.find((m) => m.metric === 'INP')!;
    expect(inp.userValue).toBe(150);
    expect(inp.rivalValue).toBe(400);
    expect(inp.verdict).toBe('user-wins');
  });

  it('returns all-incomparable when user side is null', () => {
    const r = compareToRival('https://a', 'https://b', null, metrics({}));
    expect(r.metrics.every((m) => m.verdict === 'incomparable')).toBe(true);
    expect(r.headline).toMatch(/no metrics could be compared/i);
  });

  it('returns all-incomparable when both sides are null', () => {
    const r = compareToRival('https://a', 'https://b', null, null);
    expect(r.metrics.every((m) => m.verdict === 'incomparable')).toBe(true);
    expect(r.userOverallWinner).toBe(false);
  });
});

describe('compareToRival — headline + overall', () => {
  it('headline names the user winner with majority', () => {
    // User wins LCP, FCP, Score; rival wins CLS, TBT, INP — 3 vs 3 → tied
    // For a clear majority test, give user a sweep:
    const r = compareToRival(
      'https://a',
      'https://b',
      metrics({ lcpMs: 1_500, clsScore: 0.01, tbtMs: 50, fcpMs: 800, performanceScore: 95, crux: { available: true, inpMs: 100 } }),
      metrics({ lcpMs: 4_000, clsScore: 0.30, tbtMs: 800, fcpMs: 2_500, performanceScore: 50, crux: { available: true, inpMs: 500 } }),
    );
    expect(r.userOverallWinner).toBe(true);
    expect(r.headline).toMatch(/your site wins 6 of 6/i);
  });

  it('headline names the rival winner correctly', () => {
    const r = compareToRival(
      'https://a',
      'https://b',
      metrics({ lcpMs: 4_000, clsScore: 0.30, tbtMs: 800, fcpMs: 2_500, performanceScore: 50, crux: { available: true, inpMs: 500 } }),
      metrics({ lcpMs: 1_500, clsScore: 0.01, tbtMs: 50, fcpMs: 800, performanceScore: 95, crux: { available: true, inpMs: 100 } }),
    );
    expect(r.userOverallWinner).toBe(false);
    expect(r.headline).toMatch(/rival site wins/i);
  });

  it('headline says "tied" when wins are evenly split', () => {
    const r = compareToRival(
      'https://a',
      'https://b',
      metrics({ lcpMs: 1_500, clsScore: 0.30 }),  // user wins LCP, rival wins CLS
      metrics({ lcpMs: 4_000, clsScore: 0.01 }),
    );
    // The other 4 metrics are equal in both → ties. So 1 user-win + 1 rival-win + 4 ties.
    expect(r.headline).toMatch(/tied/i);
  });

  it('produces a stable scoredAt when supplied explicitly', () => {
    const r = compareToRival('https://a', 'https://b', metrics({}), metrics({}), '2026-05-01T00:00:00Z');
    expect(r.scoredAt).toBe('2026-05-01T00:00:00Z');
  });

  it('preserves URLs verbatim in the result', () => {
    const r = compareToRival('https://example.com', 'https://rival.com', metrics({}), metrics({}));
    expect(r.userUrl).toBe('https://example.com');
    expect(r.rivalUrl).toBe('https://rival.com');
  });
});

describe('compareToRival — delta math', () => {
  it('reports signed delta and percentage', () => {
    const r = compareToRival(
      'https://a',
      'https://b',
      metrics({ lcpMs: 1_500 }),
      metrics({ lcpMs: 3_000 }),
    );
    const lcp = r.metrics.find((m) => m.metric === 'LCP')!;
    expect(lcp.delta).toBe(-1_500); // user - rival
    expect(lcp.deltaPct).toBeCloseTo(-50, 0);
  });

  it('handles zero values without dividing by zero', () => {
    const r = compareToRival(
      'https://a',
      'https://b',
      metrics({ tbtMs: 0 }),
      metrics({ tbtMs: 0 }),
    );
    const tbt = r.metrics.find((m) => m.metric === 'TBT')!;
    expect(tbt.delta).toBe(0);
    expect(tbt.deltaPct).toBe(0);
    expect(tbt.verdict).toBe('tie');
  });
});
