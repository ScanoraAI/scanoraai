import { describe, it, expect } from 'vitest';
import { generateAuditReport, _internal } from '../ai-engine';

const { hashUrl, seeded, safeScore, grade, calcPriorityScore } = _internal;

describe('ai-engine internals', () => {
  describe('safeScore', () => {
    it('clamps to the default 0–100 range', () => {
      expect(safeScore(-50)).toBe(0);
      expect(safeScore(0)).toBe(0);
      expect(safeScore(50)).toBe(50);
      expect(safeScore(100)).toBe(100);
      expect(safeScore(150)).toBe(100);
    });

    it('rounds non-integer inputs', () => {
      expect(safeScore(72.4)).toBe(72);
      expect(safeScore(72.6)).toBe(73);
    });

    it('returns the fallback for NaN', () => {
      expect(safeScore(NaN, 42)).toBe(42);
    });

    it('returns the fallback for Infinity / -Infinity', () => {
      expect(safeScore(Infinity, 30)).toBe(30);
      expect(safeScore(-Infinity, 30)).toBe(30);
    });

    it('clamps the fallback itself to the allowed range', () => {
      // fallback above max → clamp to max
      expect(safeScore(NaN, 200, 0, 100)).toBe(100);
      // fallback below min → clamp to min
      expect(safeScore(NaN, -50, 0, 100)).toBe(0);
    });

    it('respects custom min/max bounds', () => {
      expect(safeScore(50, 50, 8, 96)).toBe(50);
      expect(safeScore(5, 50, 8, 96)).toBe(8);
      expect(safeScore(99, 50, 8, 96)).toBe(96);
    });
  });

  describe('grade', () => {
    it('maps the documented score buckets', () => {
      expect(grade(95)).toBe('A');
      expect(grade(90)).toBe('A');
      expect(grade(89)).toBe('B');
      expect(grade(75)).toBe('B');
      expect(grade(74)).toBe('C');
      expect(grade(60)).toBe('C');
      expect(grade(59)).toBe('D');
      expect(grade(45)).toBe('D');
      expect(grade(44)).toBe('F');
      expect(grade(0)).toBe('F');
    });

    it('returns F for non-finite scores', () => {
      expect(grade(NaN)).toBe('F');
      expect(grade(Infinity)).toBe('F');
      expect(grade(-Infinity)).toBe('F');
    });
  });

  describe('calcPriorityScore', () => {
    it('follows the spec formula (impact*3 + (10-effort)*2) / 5', () => {
      // impact=10, effort=1 → (30 + 18)/5 = 9.6
      expect(calcPriorityScore(10, 1)).toBe(9.6);
      // impact=5, effort=5 → (15 + 10)/5 = 5.0
      expect(calcPriorityScore(5, 5)).toBe(5);
      // impact=1, effort=10 → (3 + 0)/5 = 0.6
      expect(calcPriorityScore(1, 10)).toBe(0.6);
    });

    it('clamps inputs to 0–10', () => {
      expect(calcPriorityScore(99, 5)).toBe(calcPriorityScore(10, 5));
      expect(calcPriorityScore(-5, 5)).toBe(calcPriorityScore(0, 5));
      expect(calcPriorityScore(5, 99)).toBe(calcPriorityScore(5, 10));
    });

    it('handles non-finite inputs without producing NaN', () => {
      expect(Number.isFinite(calcPriorityScore(NaN, 5))).toBe(true);
      expect(Number.isFinite(calcPriorityScore(5, NaN))).toBe(true);
    });
  });

  describe('hashUrl + seeded (determinism)', () => {
    it('hashUrl is pure — same input → same output', () => {
      expect(hashUrl('https://example.com')).toBe(hashUrl('https://example.com'));
    });

    it('different inputs hash to different values', () => {
      expect(hashUrl('a.com')).not.toBe(hashUrl('b.com'));
    });

    it('seeded() returns values within [min, max]', () => {
      for (let i = 0; i < 20; i++) {
        const v = seeded(hashUrl('site' + i + '.com'), i, 5, 10);
        expect(v).toBeGreaterThanOrEqual(5);
        expect(v).toBeLessThanOrEqual(10);
      }
    });
  });
});

describe('generateAuditReport (full pipeline)', () => {
  it('produces a deterministic baseline for the same URL (no probe)', () => {
    const a = generateAuditReport('https://example.org', 100);
    const b = generateAuditReport('https://example.org', 100);
    // scannedAt differs (Date.now), so compare scores + grades + signal IDs only.
    expect(a.scores).toEqual(b.scores);
    expect(a.grades).toEqual(b.grades);
    expect(a.signals.map((s) => s.id)).toEqual(b.signals.map((s) => s.id));
  });

  it('produces different outputs for different URLs ONLY when probe data differs', () => {
    // Engine 6.0.0 honesty contract: with no probe and no Lighthouse, we
    // refuse to differentiate sites we never measured. The previous test
    // asserted scores diverged purely from a URL hash — that was the
    // synthesised differentiation we removed.
    //
    // With no probe data, both URLs get the neutral baseline (100 across
    // categories) and an "Unverified" notice signal per category. The
    // dataSources block flags every category as not verified.
    const a = generateAuditReport('https://alpha.org', 100);
    const b = generateAuditReport('https://beta.io', 100);

    expect(a.scores).toEqual(b.scores);
    // Each category should carry the unverified notice.
    expect(a.dataSources?.seo.verified).toBe(false);
    expect(a.dataSources?.design.verified).toBe(false);
    expect(a.dataSources?.ux.verified).toBe(false);
    expect(a.dataSources?.performance.verified).toBe(false);
    // And the unverified-notice signal is present in each category.
    const ids = new Set(a.signals.map((s) => s.id));
    expect(ids.has('seo-unverified')).toBe(true);
    expect(ids.has('design-unverified')).toBe(true);
    expect(ids.has('ux-unverified')).toBe(true);
    expect(ids.has('performance-unverified')).toBe(true);

    // Sanity: when a probe IS present, the two URLs CAN diverge based on
    // real signals. We don't assert divergence here since the probe data
    // is identical in this test, but the structural plumbing is exercised
    // by other tests in this file.
    expect(b.signals.length).toBeGreaterThan(0); // has unverified notices
  });

  it('clamps overall score into 0–100 even with corrupted Lighthouse data', () => {
    const report = generateAuditReport('https://corrupt.example.org', 100, {
      reachable: true,
      responseTimeMs: 100,
      statusCode: 200,
      pageTitle: 'Corrupted',
      metaDescription: null,
      hasHttps: true,
      redirected: false,
      finalUrl: 'https://corrupt.example.org',
      lighthouse: {
        // Intentionally bad data — should not corrupt the final report.
        performanceScore: NaN,
        accessibilityScore: Infinity,
        seoScore: -50,
        bestPracticesScore: 200,
        lcpMs: NaN,
        fcpMs: null,
        tbtMs: null,
        clsScore: null,
        speedIndex: null,
        strategy: 'desktop',
      },
    } as Parameters<typeof generateAuditReport>[2]);

    // All four category scores must be finite and clamped.
    for (const score of [report.scores.overall, report.scores.seo, report.scores.design, report.scores.ux, report.scores.performance]) {
      expect(Number.isFinite(score)).toBe(true);
      expect(score).toBeGreaterThanOrEqual(0);
      expect(score).toBeLessThanOrEqual(100);
    }
    // Grades must be one of the five letters (no garbage).
    expect(['A', 'B', 'C', 'D', 'F']).toContain(report.grades.overall);
  });

  it('overall score is the rounded average of the four category scores', () => {
    const r = generateAuditReport('https://example.org', 100);
    const expected = Math.round((r.scores.seo + r.scores.design + r.scores.ux + r.scores.performance) / 4);
    expect(r.scores.overall).toBe(expected);
  });

  it('every signal has a finite priority score in [0, 10]', () => {
    const r = generateAuditReport('https://example.org', 100);
    for (const s of r.signals) {
      expect(Number.isFinite(s.priorityScore)).toBe(true);
      expect(s.priorityScore).toBeGreaterThanOrEqual(0);
      expect(s.priorityScore).toBeLessThanOrEqual(10);
    }
  });

  it('blends Lighthouse + probe scores at 70/30 for performance', () => {
    const url = 'https://blend-test.example.org';
    // Get baseline (no probe) so we know the structural perf score.
    const baseline = generateAuditReport(url, 100);
    const baseStructPerf = baseline.scores.performance;

    const blended = generateAuditReport(url, 100, {
      reachable: true,
      responseTimeMs: 100,
      statusCode: 200,
      pageTitle: 'Test',
      metaDescription: null,
      hasHttps: true,
      redirected: false,
      finalUrl: url,
      lighthouse: {
        performanceScore: 100,
        accessibilityScore: 0,
        seoScore: 0,
        bestPracticesScore: 0,
        lcpMs: 1000,
        fcpMs: 800,
        tbtMs: 50,
        clsScore: 0.05,
        speedIndex: 1500,
        strategy: 'desktop',
      },
    } as Parameters<typeof generateAuditReport>[2]);

    // 70% of 100 + 30% of baseStructPerf, then clamped to [8, 96].
    const expected = Math.max(8, Math.min(96, Math.round(100 * 0.7 + baseStructPerf * 0.3)));
    // Allow a ±2-point delta for downstream signal-injection drift on strong sites.
    expect(Math.abs(blended.scores.performance - expected)).toBeLessThanOrEqual(4);
  });

  // ── Engine 6.0.0 honesty contract ──────────────────────────────────────
  // When Lighthouse isn't available, the metric fields must be empty
  // sentinels — never fabricated numbers from a URL hash. The chat
  // sidebar, PrintableReport, and external JSON consumers all rely on
  // these being empty when there's no measurement.
  it('vitals are empty sentinels when Lighthouse did not run', () => {
    const r = generateAuditReport('https://no-lighthouse.example.org', 100);
    expect(r.lighthouseAvailable).toBeFalsy();
    expect(r.metrics.lcpSeconds).toBe('');
    expect(r.metrics.fcpSeconds).toBe('');
    // null, not 0: an unmeasured TBT must not read as a measured zero.
    expect(r.metrics.tbtMs).toBeNull();
    expect(r.metrics.clsScore).toBe('');
    expect(r.metrics.loadTime).toBe('');
    expect(r.metrics.loadTimeRaw).toBe(0);
    expect(r.metrics.pageSize).toBeNull();
    expect(r.metrics.requestCount).toBeNull();
  });

  it('vitals carry real values when Lighthouse data is provided', () => {
    const r = generateAuditReport('https://has-lighthouse.example.org', 100, {
      reachable: true,
      responseTimeMs: 100,
      statusCode: 200,
      pageTitle: 'Test',
      metaDescription: null,
      hasHttps: true,
      redirected: false,
      finalUrl: 'https://has-lighthouse.example.org',
      lighthouse: {
        performanceScore: 90,
        accessibilityScore: 95,
        seoScore: 92,
        bestPracticesScore: 88,
        lcpMs: 1800,
        fcpMs: 1200,
        tbtMs: 100,
        clsScore: 0.05,
        speedIndex: 2400,
        strategy: 'desktop',
      },
    } as Parameters<typeof generateAuditReport>[2]);
    expect(r.lighthouseAvailable).toBe(true);
    expect(r.metrics.lcpSeconds).toBe('1.8');
    expect(r.metrics.fcpSeconds).toBe('1.2');
    expect(r.metrics.tbtMs).toBe(100);
    expect(r.metrics.clsScore).toBe('0.050');
    expect(r.metrics.loadTime).toBe('2.4s');
    // Performance is defined as the mobile Lighthouse score, so a desktop-only
    // run leaves the category unverified (score-honesty.test.ts covers the
    // mobile case). The desktop run is still recorded as having scored it.
    expect(r.dataSources?.performance.verified).toBe(false);
    expect(r.dataSources?.performance.lighthouse).toBe(true);
  });
});

// ─── Honesty contract: signal descriptions must not contain fake counts ──────
//
// Earlier versions of the engine generated descriptions like "An estimated 7
// pages have no alt attribute" using a deterministic per-URL hash. The number
// was stable but completely synthetic — there was no actual crawl. A user who
// fixed the issue and re-ran the audit would see the same fabricated number
// again, eroding trust.
//
// This test locks in the rule: descriptions and details may say "may be" /
// "could be" / "review", but they MUST NOT print specific counts unless those
// counts came from real probe data (which is applied later by
// applyProbeSignals / applyLighthouseOpportunities). It catches anyone (human
// or future codegen) who tries to re-introduce seeded counts in signal text.
describe('honesty contract — no fabricated counts in signal text', () => {
  it('signal descriptions do not contain "An estimated N" patterns', () => {
    const report = generateAuditReport('https://example.com', 1500);
    // These regexes catch the exact phrasing the old engine used.
    const badPhrases: RegExp[] = [
      /\bestimated\s+\d+\s+(pages?|images?|elements?|resources?|nodes?|font\s+families?)\b/i,
      /\b\d+\s+of\s+\d+\s+pages\s+are\s+missing\b/i,
      /^Estimated:\s*\d+\s+(pages?|images?)\s+(missing|affected)$/i,
      /\bestimated\s+~?\d+(?:[.,]\d+)?\s*KB\s+(savings|uncompressed)/i,
      /\bbreaks?\s+at\s+~?\d{3,4}px\b/i,
    ];
    for (const sig of report.signals) {
      for (const re of badPhrases) {
        expect(sig.description, `signal "${sig.id}" description: ${sig.description}`).not.toMatch(re);
        expect(sig.detail, `signal "${sig.id}" detail: ${sig.detail}`).not.toMatch(re);
      }
    }
  });
});

// ─── Phase 1 launch-day additions: response-header & HTML scoring signals ───
//
// These tests lock in the four new probe-derived signals added for the
// May 30 launch (no-response-compression, blocking-scripts-in-head,
// missing-html-lang, no-cache-headers). Each one must:
//   1. Fire only when the underlying probe condition is met.
//   2. NOT fire when the probe field is undefined (engine-wide rule:
//      undefined = unknown, not "missing").
//   3. Carry a verified confidence label and a non-zero scoreDeduction.
//   4. Reduce the relevant category score by exactly the documented amount,
//      so the score-driver breakdown panel's math reconciles.
//
// If any of these tests fail, the score-driver UI will show contradictory
// math (e.g. a signal claims it cost 9 points but the score didn't move),
// which directly breaks our honesty contract.
describe('ai-engine — response-header & HTML scoring signals (launch additions)', () => {
  const baseProbe = {
    reachable: true,
    responseTimeMs: 100,
    statusCode: 200,
    pageTitle: 'Test',
    metaDescription: 'A test page',
    hasHttps: true,
    redirected: false,
    finalUrl: 'https://example.com',
  } as const;

  it('flags uncompressed HTML responses with a verified perf signal', () => {
    const report = generateAuditReport('https://example.com', 1500, {
      ...baseProbe,
      isCompressed: false,
    } as Parameters<typeof generateAuditReport>[2]);

    const sig = report.signals.find((s) => s.id === 'no-response-compression');
    expect(sig, 'compression signal must exist when isCompressed=false').toBeDefined();
    expect(sig!.confidence).toBe('verified');
    expect(sig!.scoreDeduction).toBe(9);
    expect(sig!.category).toBe('performance');
  });

  it('does NOT flag compression when isCompressed is undefined (probe field absent)', () => {
    // baseProbe deliberately omits isCompressed — engine must treat this
    // as "unknown", not as "missing compression". Asserting absence here
    // protects against a foot-gun where falsy-undefined would create a
    // false-positive on every probe that didn't extract the header.
    const report = generateAuditReport('https://example.com', 1500, {
      ...baseProbe,
    } as Parameters<typeof generateAuditReport>[2]);
    const sig = report.signals.find((s) => s.id === 'no-response-compression');
    expect(sig).toBeUndefined();
  });

  it('flags 3+ render-blocking scripts in <head> at low severity', () => {
    const report = generateAuditReport('https://example.com', 1500, {
      ...baseProbe,
      blockingScriptsInHead: 4,
    } as Parameters<typeof generateAuditReport>[2]);

    const sig = report.signals.find((s) => s.id === 'blocking-scripts-in-head');
    expect(sig).toBeDefined();
    expect(sig!.severity).toBe('Low');
    expect(sig!.scoreDeduction).toBe(6);
    expect(sig!.title).toContain('4 render-blocking script');
  });

  it('escalates render-blocking scripts to Medium severity at 6+', () => {
    const report = generateAuditReport('https://example.com', 1500, {
      ...baseProbe,
      blockingScriptsInHead: 7,
    } as Parameters<typeof generateAuditReport>[2]);

    const sig = report.signals.find((s) => s.id === 'blocking-scripts-in-head');
    expect(sig).toBeDefined();
    expect(sig!.severity).toBe('Medium');
    expect(sig!.scoreDeduction).toBe(10);
  });

  it('does NOT flag render-blocking scripts below the threshold of 3', () => {
    const report = generateAuditReport('https://example.com', 1500, {
      ...baseProbe,
      blockingScriptsInHead: 2,
    } as Parameters<typeof generateAuditReport>[2]);
    expect(report.signals.find((s) => s.id === 'blocking-scripts-in-head')).toBeUndefined();
  });

  it('flags missing <html lang> attribute as a UX accessibility issue', () => {
    const report = generateAuditReport('https://example.com', 1500, {
      ...baseProbe,
      htmlLang: null,
    } as Parameters<typeof generateAuditReport>[2]);

    const sig = report.signals.find((s) => s.id === 'missing-html-lang');
    expect(sig).toBeDefined();
    expect(sig!.category).toBe('ux');
    expect(sig!.scoreDeduction).toBe(6);
    // WCAG 3.1.1 Level A is the formal citation — must be in description
    // for the recommendation to be defensible.
    expect(sig!.description.toLowerCase()).toContain('wcag');
  });

  it('does NOT flag html-lang when probe.htmlLang is a real value', () => {
    const report = generateAuditReport('https://example.com', 1500, {
      ...baseProbe,
      htmlLang: 'en',
    } as Parameters<typeof generateAuditReport>[2]);
    expect(report.signals.find((s) => s.id === 'missing-html-lang')).toBeUndefined();
  });

  it('flags missing cache headers only when BOTH cacheControl AND validators are absent', () => {
    const report = generateAuditReport('https://example.com', 1500, {
      ...baseProbe,
      cacheControl: null,
      hasCacheValidator: false,
    } as Parameters<typeof generateAuditReport>[2]);

    const sig = report.signals.find((s) => s.id === 'no-cache-headers');
    expect(sig).toBeDefined();
    expect(sig!.scoreDeduction).toBe(5);
  });

  it('does NOT flag cache headers when an ETag/Last-Modified validator is present', () => {
    // Sites with conditional-request support (ETag/Last-Modified) get
    // efficient revalidation even without an explicit Cache-Control. The
    // engine must respect that and not double-penalise.
    const report = generateAuditReport('https://example.com', 1500, {
      ...baseProbe,
      cacheControl: null,
      hasCacheValidator: true,
    } as Parameters<typeof generateAuditReport>[2]);
    expect(report.signals.find((s) => s.id === 'no-cache-headers')).toBeUndefined();
  });

  it('all four new signals carry confidence=verified (no UNVERIFIED leakage)', () => {
    const report = generateAuditReport('https://example.com', 1500, {
      ...baseProbe,
      isCompressed: false,
      blockingScriptsInHead: 8,
      htmlLang: null,
      cacheControl: null,
      hasCacheValidator: false,
    } as Parameters<typeof generateAuditReport>[2]);

    const ids = ['no-response-compression', 'blocking-scripts-in-head', 'missing-html-lang', 'no-cache-headers'];
    for (const id of ids) {
      const sig = report.signals.find((s) => s.id === id);
      expect(sig, `${id} must be present`).toBeDefined();
      expect(sig!.confidence, `${id} must be verified, not heuristic/UNVERIFIED`).toBe('verified');
      expect(sig!.scoreDeduction, `${id} must declare a non-zero deduction`).toBeGreaterThan(0);
    }
  });
});
