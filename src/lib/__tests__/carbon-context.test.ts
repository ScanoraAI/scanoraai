import { describe, it, expect, beforeEach, vi } from 'vitest';

// In-memory fs mock — matches the audit-history.test.ts pattern so we don't
// hit the real filesystem when exercising saveCarbonHistory/loadCarbonHistory.
const fakeFs = new Map<string, string>();

vi.mock('fs', () => {
  const existsSync = vi.fn((p: string) => fakeFs.has(p) || p === '/private/carbon-history');
  const readFileSync = vi.fn((p: string) => {
    if (!fakeFs.has(p)) throw new Error('ENOENT');
    return fakeFs.get(p) ?? '';
  });
  const writeFileSync = vi.fn((p: string, data: string) => {
    fakeFs.set(p, data);
  });
  const mkdirSync = vi.fn();
  return {
    default: { existsSync, readFileSync, writeFileSync, mkdirSync },
    existsSync,
    readFileSync,
    writeFileSync,
    mkdirSync,
  };
});

import {
  buildCarbonContext,
  saveCarbonHistory,
  loadCarbonHistory,
  WEBSITE_CARBON_GLOBAL_AVERAGE_GRAMS,
} from '../carbon-context';

describe('buildCarbonContext — global anchor', () => {
  it('handles null grams with an honest fallback line', () => {
    const ctx = buildCarbonContext({
      co2GramsGrid: null,
      cleanerThanPercent: null,
      green: false,
    });
    expect(ctx.globalContext).toContain('could not estimate');
    expect(ctx.globalContext).toContain(`${WEBSITE_CARBON_GLOBAL_AVERAGE_GRAMS}g`);
  });

  it('reports "~Nx lower" when grams is much smaller than the global average', () => {
    const ctx = buildCarbonContext({
      co2GramsGrid: 0.05, // ~7x lower than 0.36g
      cleanerThanPercent: 95,
      green: true,
    });
    expect(ctx.globalContext).toMatch(/~\d+(\.\d+)?× lower than the global average/);
    expect(ctx.globalContext).toContain('cleaner than 95%');
  });

  it('reports "% below" for moderate improvements', () => {
    const ctx = buildCarbonContext({
      co2GramsGrid: 0.25, // ~30% below 0.36g
      cleanerThanPercent: 70,
      green: false,
    });
    expect(ctx.globalContext).toMatch(/\d+% below the global average/);
  });

  it('reports "roughly the global average" within ±15%', () => {
    const ctx = buildCarbonContext({
      co2GramsGrid: 0.38,
      cleanerThanPercent: 50,
      green: false,
    });
    expect(ctx.globalContext).toContain('roughly the global average');
  });

  it('reports "% above" for moderate excess', () => {
    const ctx = buildCarbonContext({
      co2GramsGrid: 0.6, // ~67% above
      cleanerThanPercent: 25,
      green: false,
    });
    expect(ctx.globalContext).toMatch(/\d+% above the global average/);
  });

  it('reports "~Nx the global average" for severe excess', () => {
    const ctx = buildCarbonContext({
      co2GramsGrid: 1.2, // ~3.3x
      cleanerThanPercent: 5,
      green: false,
    });
    expect(ctx.globalContext).toMatch(/~\d+(\.\d+)?× the global average/);
    expect(ctx.globalContext).toContain('cleaner than 5%');
  });

  it('omits percentile note when cleanerThanPercent is null', () => {
    const ctx = buildCarbonContext({
      co2GramsGrid: 0.3,
      cleanerThanPercent: null,
      green: false,
    });
    expect(ctx.globalContext).not.toMatch(/cleaner than/);
  });
});

describe('buildCarbonContext — historyContext (per-URL trend)', () => {
  it('returns null when no prior readings exist', () => {
    const ctx = buildCarbonContext({
      co2GramsGrid: 0.3,
      cleanerThanPercent: 60,
      green: false,
      priorReadings: [],
    });
    expect(ctx.historyContext).toBeNull();
  });

  it('returns null when prior readings are undefined', () => {
    const ctx = buildCarbonContext({
      co2GramsGrid: 0.3,
      cleanerThanPercent: 60,
      green: false,
    });
    expect(ctx.historyContext).toBeNull();
  });

  it('returns "down N%" when current is lower than previous', () => {
    const ctx = buildCarbonContext({
      co2GramsGrid: 0.2,
      cleanerThanPercent: 80,
      green: false,
      priorReadings: [{ grams: 0.4, scannedAt: '2026-01-01T00:00:00Z' }],
    });
    expect(ctx.historyContext).toMatch(/down 50%/);
    expect(ctx.historyContext).toContain('0.4g → 0.2g');
    expect(ctx.historyContext).toContain('1 prior audit');
  });

  it('returns "up N%" when current is higher than previous', () => {
    const ctx = buildCarbonContext({
      co2GramsGrid: 0.6,
      cleanerThanPercent: 30,
      green: false,
      priorReadings: [
        { grams: 0.3, scannedAt: '2026-01-01T00:00:00Z' },
        { grams: 0.4, scannedAt: '2026-02-01T00:00:00Z' },
      ],
    });
    expect(ctx.historyContext).toMatch(/up 50%/);
    expect(ctx.historyContext).toContain('0.4g → 0.6g'); // compares to most recent
    expect(ctx.historyContext).toContain('2 prior audits');
  });

  it('returns "unchanged" when delta is below 0.005g', () => {
    const ctx = buildCarbonContext({
      co2GramsGrid: 0.3,
      cleanerThanPercent: 60,
      green: false,
      priorReadings: [{ grams: 0.302, scannedAt: '2026-01-01T00:00:00Z' }],
    });
    expect(ctx.historyContext).toContain('unchanged');
  });

  it('is null when current grams is null even if history exists', () => {
    const ctx = buildCarbonContext({
      co2GramsGrid: null,
      cleanerThanPercent: 60,
      green: false,
      priorReadings: [{ grams: 0.3, scannedAt: '2026-01-01T00:00:00Z' }],
    });
    expect(ctx.historyContext).toBeNull();
  });
});

describe('buildCarbonContext — recommendation (severity-graded one-liner)', () => {
  it('top 20% green host → no action needed', () => {
    const ctx = buildCarbonContext({
      co2GramsGrid: 0.1,
      cleanerThanPercent: 90,
      green: true,
    });
    expect(ctx.recommendation).toMatch(/top 20%.*green host/i);
    expect(ctx.recommendation).toMatch(/no action needed/i);
  });

  it('top 20% non-green → suggests green host', () => {
    const ctx = buildCarbonContext({
      co2GramsGrid: 0.1,
      cleanerThanPercent: 85,
      green: false,
    });
    expect(ctx.recommendation).toMatch(/Green Web Foundation/);
  });

  it('above-median (50–79) → focus on bytes', () => {
    const ctx = buildCarbonContext({
      co2GramsGrid: 0.3,
      cleanerThanPercent: 65,
      green: false,
    });
    expect(ctx.recommendation).toMatch(/reducing transferred bytes|images.*JS|Performance/i);
  });

  it('below-median (20–49) → image audit + (green or non-green) note', () => {
    const ctxNonGreen = buildCarbonContext({
      co2GramsGrid: 0.5,
      cleanerThanPercent: 30,
      green: false,
    });
    expect(ctxNonGreen.recommendation).toMatch(/images first/i);
    expect(ctxNonGreen.recommendation).toMatch(/Green Web Foundation/);

    const ctxGreen = buildCarbonContext({
      co2GramsGrid: 0.5,
      cleanerThanPercent: 30,
      green: true,
    });
    expect(ctxGreen.recommendation).toMatch(/images first/i);
    expect(ctxGreen.recommendation).toMatch(/green host already/i);
  });

  it('bottom 20% (0–19) → mentions image formats and JS', () => {
    const ctx = buildCarbonContext({
      co2GramsGrid: 1.5,
      cleanerThanPercent: 5,
      green: false,
    });
    expect(ctx.recommendation).toMatch(/Bottom 20%/);
    expect(ctx.recommendation).toMatch(/AVIF\/WebP/i);
    expect(ctx.recommendation).toMatch(/green-energy host/i);
  });

  it('null percentile → fallback recommendation', () => {
    const ctx = buildCarbonContext({
      co2GramsGrid: null,
      cleanerThanPercent: null,
      green: false,
    });
    expect(ctx.recommendation).toMatch(/No percentile available/i);
    expect(ctx.recommendation).toMatch(/page weight/i);
  });
});

describe('carbon history persistence', () => {
  beforeEach(() => {
    fakeFs.clear();
  });

  it('round-trips a single reading', () => {
    saveCarbonHistory('https://example.org', 0.42, '2026-05-01T00:00:00Z');
    const rec = loadCarbonHistory('https://example.org');
    expect(rec).not.toBeNull();
    expect(rec!.entries).toHaveLength(1);
    expect(rec!.entries[0]!.grams).toBe(0.42);
    expect(rec!.entries[0]!.scannedAt).toBe('2026-05-01T00:00:00Z');
  });

  it('returns null when no history exists', () => {
    expect(loadCarbonHistory('https://nope.example')).toBeNull();
  });

  it('appends successive readings', () => {
    saveCarbonHistory('https://example.org', 0.5, '2026-01-01T00:00:00Z');
    saveCarbonHistory('https://example.org', 0.4, '2026-02-01T00:00:00Z');
    saveCarbonHistory('https://example.org', 0.3, '2026-03-01T00:00:00Z');
    const rec = loadCarbonHistory('https://example.org');
    expect(rec!.entries).toHaveLength(3);
    expect(rec!.entries.map(e => e.grams)).toEqual([0.5, 0.4, 0.3]);
  });

  it('caps history at 20 entries (most recent kept)', () => {
    for (let i = 0; i < 25; i++) {
      saveCarbonHistory('https://example.org', i * 0.1, `2026-01-${String(i + 1).padStart(2, '0')}T00:00:00Z`);
    }
    const rec = loadCarbonHistory('https://example.org');
    expect(rec!.entries).toHaveLength(20);
    // First retained entry should be index 5 (i=5 → grams=0.5)
    expect(rec!.entries[0]!.grams).toBeCloseTo(0.5, 5);
  });

  it('rejects invalid grams (negative or non-finite) silently', () => {
    saveCarbonHistory('https://example.org', -0.5, '2026-01-01T00:00:00Z');
    saveCarbonHistory('https://example.org', NaN, '2026-01-01T00:00:00Z');
    saveCarbonHistory('https://example.org', Infinity, '2026-01-01T00:00:00Z');
    expect(loadCarbonHistory('https://example.org')).toBeNull();
  });

  it('uses URL-derived hashing — different URLs are isolated', () => {
    saveCarbonHistory('https://a.example', 0.1, '2026-01-01T00:00:00Z');
    saveCarbonHistory('https://b.example', 0.9, '2026-01-01T00:00:00Z');
    expect(loadCarbonHistory('https://a.example')!.entries[0]!.grams).toBe(0.1);
    expect(loadCarbonHistory('https://b.example')!.entries[0]!.grams).toBe(0.9);
  });
});
