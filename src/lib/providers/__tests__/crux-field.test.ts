/**
 * Unit tests for the CrUX Field Performance provider.
 * Pure-logic helpers only — no network paths to test (provider reads from
 * already-extracted probe.lighthouse.crux).
 */
import { describe, it, expect } from 'vitest';
import {
  classify,
  fmtMs,
  fmtCls,
  buildCruxRows,
  rowsToSignals,
  buildFacts,
  CWV_THRESHOLDS,
  cruxFieldProvider,
} from '../crux-field.js';

describe('classify', () => {
  it('classifies LCP correctly across all three bands', () => {
    expect(classify('lcp', 1500)).toBe('good');
    expect(classify('lcp', 2500)).toBe('good'); // boundary
    expect(classify('lcp', 3000)).toBe('needs-improvement');
    expect(classify('lcp', 4001)).toBe('poor');
  });

  it('classifies INP correctly', () => {
    expect(classify('inp', 100)).toBe('good');
    expect(classify('inp', 350)).toBe('needs-improvement');
    expect(classify('inp', 600)).toBe('poor');
  });

  it('classifies CLS correctly', () => {
    expect(classify('cls', 0.05)).toBe('good');
    expect(classify('cls', 0.1)).toBe('good'); // boundary
    expect(classify('cls', 0.18)).toBe('needs-improvement');
    expect(classify('cls', 0.30)).toBe('poor');
  });

  it('classifies FCP correctly', () => {
    expect(classify('fcp', 1200)).toBe('good');
    expect(classify('fcp', 2500)).toBe('needs-improvement');
    expect(classify('fcp', 3500)).toBe('poor');
  });
});

describe('fmtMs / fmtCls', () => {
  it('rounds and adds thousands separators to ms', () => {
    expect(fmtMs(2543.7)).toBe('2,544ms');
    expect(fmtMs(800)).toBe('800ms');
  });

  it('formats CLS to 3 decimals', () => {
    expect(fmtCls(0.0832)).toBe('0.083');
    expect(fmtCls(0)).toBe('0.000');
  });
});

describe('buildCruxRows', () => {
  it('returns empty array when CrUX unavailable', () => {
    expect(buildCruxRows({ available: false })).toEqual([]);
  });

  it('builds a row per populated metric, in canonical order', () => {
    const rows = buildCruxRows({
      available: true,
      lcpMs: 2400,
      inpMs: 180,
      clsScore: 0.05,
      fcpMs: 1500,
    });
    expect(rows.map((r) => r.metric)).toEqual(['LCP', 'INP', 'CLS', 'FCP']);
    expect(rows.every((r) => r.verdict === 'good')).toBe(true);
  });

  it('omits metrics that PSI didnt return', () => {
    const rows = buildCruxRows({ available: true, lcpMs: 3500 });
    expect(rows).toHaveLength(1);
    expect(rows[0]!.metric).toBe('LCP');
    expect(rows[0]!.verdict).toBe('needs-improvement');
  });
});

describe('rowsToSignals', () => {
  it('emits a single Pass signal when all metrics are good', () => {
    const rows = buildCruxRows({
      available: true,
      lcpMs: 2000,
      inpMs: 150,
      clsScore: 0.05,
      fcpMs: 1500,
    });
    const signals = rowsToSignals(rows, { available: true });
    expect(signals).toHaveLength(1);
    expect(signals[0]!.severity).toBe('Pass');
    expect(signals[0]!.scoreDeduction).toBe(0);
    expect(signals[0]!.id).toBe('crux:all-good');
  });

  it('emits a Critical signal for poor LCP with -8 deduction', () => {
    const rows = buildCruxRows({ available: true, lcpMs: 5000 });
    const signals = rowsToSignals(rows, { available: true });
    expect(signals).toHaveLength(1);
    expect(signals[0]!.severity).toBe('Critical');
    expect(signals[0]!.scoreDeduction).toBe(8);
    expect(signals[0]!.id).toBe('crux:lcp-poor');
  });

  it('emits a Warning for needs-improvement INP with -4 deduction', () => {
    const rows = buildCruxRows({ available: true, inpMs: 300 });
    const signals = rowsToSignals(rows, { available: true });
    expect(signals).toHaveLength(1);
    expect(signals[0]!.severity).toBe('Warning');
    expect(signals[0]!.scoreDeduction).toBe(4);
  });

  it('caps total deduction at 20 even for catastrophically bad sites', () => {
    const rows = buildCruxRows({
      available: true,
      lcpMs: 8000,    // poor LCP   = -8
      inpMs: 1000,    // poor INP   = -8 (would be -8 but cap kicks in)
      clsScore: 0.5,  // poor CLS   = -8 (capped to remaining)
      fcpMs: 6000,    // poor FCP   = -3 (capped)
    });
    const signals = rowsToSignals(rows, { available: true });
    const total = signals.reduce((s, sig) => s + sig.scoreDeduction, 0);
    expect(total).toBeLessThanOrEqual(20);
    expect(total).toBe(20); // exactly hit cap
  });

  it('treats FCP as non-CWV: poor FCP gets only -3 (not -8)', () => {
    const rows = buildCruxRows({ available: true, fcpMs: 5000 });
    const signals = rowsToSignals(rows, { available: true });
    expect(signals).toHaveLength(1);
    expect(signals[0]!.scoreDeduction).toBe(3);
    expect(signals[0]!.severity).toBe('Warning');
  });

  it('mixes good and poor metrics — only emits signals for non-good', () => {
    const rows = buildCruxRows({
      available: true,
      lcpMs: 2000,    // good
      inpMs: 600,     // poor
      clsScore: 0.05, // good
    });
    const signals = rowsToSignals(rows, { available: true });
    expect(signals).toHaveLength(1);
    expect(signals[0]!.id).toBe('crux:inp-poor');
  });

  it('every signal carries verified confidence + sourceLabel', () => {
    const rows = buildCruxRows({ available: true, lcpMs: 5000, inpMs: 600 });
    const signals = rowsToSignals(rows, { available: true });
    for (const sig of signals) {
      expect(sig.confidence).toBe('verified');
      expect(sig.confidenceLabel).toBe('VERIFIED');
      expect(sig.sourceLabel).toBe('Chrome UX Report (28-day p75)');
      expect(sig.sourceUrl).toBe('https://pagespeed.web.dev/');
    }
  });
});

describe('buildFacts', () => {
  it('produces one fact per row with an ISO timestamp', () => {
    const rows = buildCruxRows({ available: true, lcpMs: 2400, inpMs: 180 });
    const facts = buildFacts(rows);
    expect(facts).toHaveLength(2);
    expect(facts[0]!.label).toContain('LCP');
    expect(facts[0]!.value).toBe('2,400ms');
    expect(() => new Date(facts[0]!.observedAt).toISOString()).not.toThrow();
  });
});

describe('cruxFieldProvider.run', () => {
  const ac = new AbortController();

  it('returns null when probe is undefined', async () => {
    const result = await cruxFieldProvider.run('https://example.com', undefined, ac.signal);
    expect(result).toBeNull();
  });

  it('returns null when CrUX unavailable (low-traffic site)', async () => {
    const probe = { lighthouse: { crux: { available: false } } } as never;
    const result = await cruxFieldProvider.run('https://example.com', probe, ac.signal);
    expect(result).toBeNull();
  });

  it('returns null when probe has no lighthouse data at all', async () => {
    const probe = {} as never;
    const result = await cruxFieldProvider.run('https://example.com', probe, ac.signal);
    expect(result).toBeNull();
  });

  it('returns a complete result for a CrUX-available site', async () => {
    const probe = {
      lighthouse: {
        crux: {
          available: true,
          lcpMs: 2400,
          inpMs: 180,
          clsScore: 0.05,
          fcpMs: 1500,
        },
      },
    } as never;
    const result = await cruxFieldProvider.run('https://example.com', probe, ac.signal);
    expect(result).not.toBeNull();
    expect(result!.category).toBe('performance');
    expect(result!.grade!.letter).toBe('A');
    expect(result!.signals).toHaveLength(1);
    expect(result!.signals[0]!.id).toBe('crux:all-good');
    expect(result!.facts).toHaveLength(4);
    expect(result!.source.name).toBe('Chrome UX Report');
    expect(result!.source.licenseNote).toContain('Free');
  });

  it('grades F when 0/N metrics are good', async () => {
    const probe = {
      lighthouse: {
        crux: { available: true, lcpMs: 8000, inpMs: 1000, clsScore: 0.5 },
      },
    } as never;
    const result = await cruxFieldProvider.run('https://example.com', probe, ac.signal);
    expect(result!.grade!.letter).toBe('F');
  });

  it('grades C when 2/4 metrics good', async () => {
    const probe = {
      lighthouse: {
        crux: {
          available: true,
          lcpMs: 2000,    // good
          inpMs: 1000,    // poor
          clsScore: 0.05, // good
          fcpMs: 5000,    // poor
        },
      },
    } as never;
    const result = await cruxFieldProvider.run('https://example.com', probe, ac.signal);
    expect(result!.grade!.letter).toBe('C');
  });
});

describe('CWV_THRESHOLDS', () => {
  it('matches the official web.dev/vitals thresholds', () => {
    expect(CWV_THRESHOLDS.lcp).toEqual({ good: 2500, poor: 4000 });
    expect(CWV_THRESHOLDS.inp).toEqual({ good: 200, poor: 500 });
    expect(CWV_THRESHOLDS.cls).toEqual({ good: 0.1, poor: 0.25 });
    expect(CWV_THRESHOLDS.fcp).toEqual({ good: 1800, poor: 3000 });
  });
});
