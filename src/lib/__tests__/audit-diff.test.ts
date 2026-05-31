/**
 * Audit diff tests — verifies the structured diff between two AuditReport
 * snapshots. Pure-function module, no mocks needed.
 *
 * Coverage:
 *   - Resolved / introduced / severity-change classification
 *   - Coverage-degradation suppression (lost source ⇒ no resolved claim)
 *   - Score deltas, per category and overall
 *   - Same-report-against-itself ⇒ all-empty diff
 *   - Old-shape report (missing dataSources) falls through the heuristic
 *   - Days-between math + summary string formatting
 */
import { describe, it, expect } from 'vitest';
import { diffAuditReports } from '../audit-diff.js';
import type { AuditReport, AuditSignal } from '../ai-engine.js';

function sig(overrides: Partial<AuditSignal> & { id: string }): AuditSignal {
  return {
    id: overrides.id,
    category: overrides.category ?? 'seo',
    title: overrides.title ?? `Signal ${overrides.id}`,
    description: 'desc',
    severity: overrides.severity ?? 'Medium',
    impact: 'Medium',
    detail: 'detail',
    fixTime: '5 min',
    scoreDeduction: 5,
    confidence: 'verified',
    confidenceLabel: 'VERIFIED',
    confidenceReason: 'reason',
    priorityScore: 5,
    impactScore: 5,
    effortScore: 3,
  };
}

function report(opts: {
  scannedAt: string;
  scores?: Partial<AuditReport['scores']>;
  signals: AuditSignal[];
  // Production shape per ai-engine.ts:2532 — NOT a flat string[].
  // The earlier draft of this helper accepted Record<string, string[]> and
  // every test using `dataSources` silently lost coverage-tracking semantics.
  dataSources?: AuditReport['dataSources'];
}): AuditReport {
  const scores = {
    overall: 80,
    seo: 80,
    design: 80,
    ux: 80,
    performance: 80,
    ...opts.scores,
  };
  return {
    url: 'https://example.com',
    domain: 'example.com',
    scannedAt: opts.scannedAt,
    pageTitle: 'Example',
    reachable: true,
    responseTimeMs: 200,
    metadata: {} as AuditReport['metadata'],
    scores,
    grades: { overall: 'B', seo: 'B', design: 'B', ux: 'B', performance: 'B' },
    signals: opts.signals,
    lighthouseAvailable: true,
    ...(opts.dataSources ? { dataSources: opts.dataSources } : {}),
  } as unknown as AuditReport;
}

describe('diffAuditReports — resolved / introduced', () => {
  it('classifies a removed signal as resolved when coverage is stable', () => {
    const prev = report({
      scannedAt: '2026-05-01T00:00:00Z',
      signals: [sig({ id: 'missing-meta-desc' }), sig({ id: 'low-content' })],
      dataSources: {
        seo:         { probe: true, lighthouse: false, verified: true },
        design:      { probe: true, lighthouse: false, verified: true },
        ux:          { probe: true, lighthouse: false, verified: true },
        performance: { probe: true, lighthouse: true,  verified: true },
      },
    });
    const curr = report({
      scannedAt: '2026-05-15T00:00:00Z',
      signals: [sig({ id: 'low-content' })],
      dataSources: {
        seo:         { probe: true, lighthouse: false, verified: true },
        design:      { probe: true, lighthouse: false, verified: true },
        ux:          { probe: true, lighthouse: false, verified: true },
        performance: { probe: true, lighthouse: true,  verified: true },
      },
    });
    const d = diffAuditReports(prev, curr);
    expect(d.resolved.map((r) => r.id)).toEqual(['missing-meta-desc']);
    expect(d.introduced).toEqual([]);
  });

  it('classifies a new signal as introduced', () => {
    const prev = report({ scannedAt: '2026-05-01T00:00:00Z', signals: [sig({ id: 'a' })] });
    const curr = report({
      scannedAt: '2026-05-15T00:00:00Z',
      signals: [sig({ id: 'a' }), sig({ id: 'b', category: 'performance' })],
    });
    const d = diffAuditReports(prev, curr);
    expect(d.introduced.map((r) => r.id)).toEqual(['b']);
    expect(d.resolved).toEqual([]);
  });

  it('does NOT call a missing signal "resolved" when its category lost a source', () => {
    // PSI ran on prev but not on curr. The performance signal that was
    // present before is now absent — but we cannot say it was fixed.
    //
    // Note: dataSources uses the production shape — `{ probe, lighthouse, verified }`
    // per category, NOT a flat string[]. The earlier draft of this test passed
    // arrays, which silently fell through `toSources()` (destructuring `.probe`
    // on an array yields undefined → always returned ['probe']). That made
    // every coverage diff appear stable and the suppression rule never fired.
    // Production has always persisted the object shape (see ai-engine.ts:2532).
    const prev = report({
      scannedAt: '2026-05-01T00:00:00Z',
      signals: [sig({ id: 'slow-lcp', category: 'performance' })],
      dataSources: {
        seo:         { probe: true, lighthouse: false, verified: true },
        design:      { probe: true, lighthouse: false, verified: true },
        ux:          { probe: true, lighthouse: false, verified: true },
        performance: { probe: true, lighthouse: true,  verified: true },
      },
    });
    const curr = report({
      scannedAt: '2026-05-15T00:00:00Z',
      signals: [],
      dataSources: {
        seo:         { probe: true,  lighthouse: false, verified: true  },
        design:      { probe: true,  lighthouse: false, verified: true  },
        ux:          { probe: true,  lighthouse: false, verified: true  },
        performance: { probe: false, lighthouse: false, verified: false },
      },
    });
    const d = diffAuditReports(prev, curr);
    expect(d.resolved).toEqual([]);
    expect(d.coverageChanges).toHaveLength(1);
    expect(d.coverageChanges[0]!.coverageDegraded).toBe(true);
    expect(d.coverageChanges[0]!.category).toBe('performance');
  });

  it('still allows resolved claims for OTHER categories when only one degraded', () => {
    const prev = report({
      scannedAt: '2026-05-01T00:00:00Z',
      signals: [
        sig({ id: 'slow-lcp', category: 'performance' }),
        sig({ id: 'missing-meta', category: 'seo' }),
      ],
      dataSources: {
        seo:         { probe: true, lighthouse: false, verified: true },
        design:      { probe: true, lighthouse: false, verified: true },
        ux:          { probe: true, lighthouse: false, verified: true },
        performance: { probe: true, lighthouse: true,  verified: true },
      },
    });
    const curr = report({
      scannedAt: '2026-05-15T00:00:00Z',
      signals: [],
      dataSources: {
        seo:         { probe: true,  lighthouse: false, verified: true  },
        design:      { probe: true,  lighthouse: false, verified: true  },
        ux:          { probe: true,  lighthouse: false, verified: true  },
        performance: { probe: false, lighthouse: false, verified: false },
      },
    });
    const d = diffAuditReports(prev, curr);
    // missing-meta is in SEO, which didn't degrade — it can be claimed resolved.
    expect(d.resolved.map((r) => r.id)).toEqual(['missing-meta']);
  });
});

describe('diffAuditReports — severity changes', () => {
  it('detects severity downgrades (improvement)', () => {
    const prev = report({ scannedAt: '2026-05-01T00:00:00Z', signals: [sig({ id: 'x', severity: 'Critical' })] });
    const curr = report({ scannedAt: '2026-05-15T00:00:00Z', signals: [sig({ id: 'x', severity: 'Medium' })] });
    const d = diffAuditReports(prev, curr);
    expect(d.severityChanges).toHaveLength(1);
    expect(d.severityChanges[0]!.improved).toBe(true);
    expect(d.severityChanges[0]!.previousSeverity).toBe('Critical');
    expect(d.severityChanges[0]!.newSeverity).toBe('Medium');
  });

  it('detects severity upgrades (regression)', () => {
    const prev = report({ scannedAt: '2026-05-01T00:00:00Z', signals: [sig({ id: 'x', severity: 'Low' })] });
    const curr = report({ scannedAt: '2026-05-15T00:00:00Z', signals: [sig({ id: 'x', severity: 'Critical' })] });
    const d = diffAuditReports(prev, curr);
    expect(d.severityChanges[0]!.improved).toBe(false);
  });

  it('ignores same-severity signals', () => {
    const prev = report({ scannedAt: '2026-05-01T00:00:00Z', signals: [sig({ id: 'x', severity: 'Medium' })] });
    const curr = report({ scannedAt: '2026-05-15T00:00:00Z', signals: [sig({ id: 'x', severity: 'Medium' })] });
    expect(diffAuditReports(prev, curr).severityChanges).toEqual([]);
  });
});

describe('diffAuditReports — score deltas', () => {
  it('computes overall + per-category deltas', () => {
    const prev = report({
      scannedAt: '2026-05-01T00:00:00Z',
      scores: { overall: 60, seo: 50, design: 70, ux: 65, performance: 55 },
      signals: [],
    });
    const curr = report({
      scannedAt: '2026-05-15T00:00:00Z',
      scores: { overall: 80, seo: 75, design: 85, ux: 80, performance: 80 },
      signals: [],
    });
    const d = diffAuditReports(prev, curr);
    const overall = d.scoreDeltas.find((s) => s.category === 'overall')!;
    expect(overall.delta).toBe(20);
    expect(overall.improved).toBe(true);
    expect(d.scoreDeltas.find((s) => s.category === 'seo')!.delta).toBe(25);
    expect(d.scoreDeltas.find((s) => s.category === 'performance')!.delta).toBe(25);
  });

  it('rounds fractional scores before computing deltas', () => {
    const prev = report({ scannedAt: '2026-05-01T00:00:00Z', scores: { overall: 79.4 }, signals: [] });
    const curr = report({ scannedAt: '2026-05-02T00:00:00Z', scores: { overall: 80.6 }, signals: [] });
    const d = diffAuditReports(prev, curr);
    expect(d.scoreDeltas.find((s) => s.category === 'overall')!.delta).toBe(2); // 81 - 79
  });

  it('reports negative delta when score went down', () => {
    const prev = report({ scannedAt: '2026-05-01T00:00:00Z', scores: { overall: 90 }, signals: [] });
    const curr = report({ scannedAt: '2026-05-02T00:00:00Z', scores: { overall: 85 }, signals: [] });
    const d = diffAuditReports(prev, curr);
    expect(d.scoreDeltas.find((s) => s.category === 'overall')!.delta).toBe(-5);
    expect(d.scoreDeltas.find((s) => s.category === 'overall')!.improved).toBe(false);
  });
});

describe('diffAuditReports — edge cases', () => {
  it('returns an empty diff when comparing a report with itself', () => {
    const r = report({
      scannedAt: '2026-05-01T00:00:00Z',
      signals: [sig({ id: 'a' }), sig({ id: 'b' })],
    });
    const d = diffAuditReports(r, r);
    expect(d.resolved).toEqual([]);
    expect(d.introduced).toEqual([]);
    expect(d.severityChanges).toEqual([]);
    expect(d.hasMeaningfulChange).toBe(false);
    expect(d.daysBetween).toBe(0);
  });

  it('handles old-shape reports without dataSources via fallback', () => {
    // No dataSources on either report; falls through to the heuristic.
    const prev = report({ scannedAt: '2026-05-01T00:00:00Z', signals: [sig({ id: 'a' })] });
    const curr = report({ scannedAt: '2026-05-15T00:00:00Z', signals: [] });
    const d = diffAuditReports(prev, curr);
    expect(d.resolved.map((r) => r.id)).toEqual(['a']);
    // No coverage changes because both heuristics output the same default.
    expect(d.coverageChanges).toEqual([]);
  });

  it('computes days-between accurately across a 14-day gap', () => {
    const prev = report({ scannedAt: '2026-05-01T00:00:00Z', signals: [] });
    const curr = report({ scannedAt: '2026-05-15T00:00:00Z', signals: [] });
    expect(diffAuditReports(prev, curr).daysBetween).toBe(14);
  });

  it('handles invalid scannedAt gracefully (daysBetween=0)', () => {
    const prev = report({ scannedAt: 'not-a-date', signals: [] });
    const curr = report({ scannedAt: 'also-bad', signals: [] });
    expect(diffAuditReports(prev, curr).daysBetween).toBe(0);
  });

  it('hasMeaningfulChange flips true on any signal-level event', () => {
    const prev = report({ scannedAt: '2026-05-01T00:00:00Z', signals: [sig({ id: 'a' })] });
    const curr = report({ scannedAt: '2026-05-02T00:00:00Z', signals: [] });
    expect(diffAuditReports(prev, curr).hasMeaningfulChange).toBe(true);
  });

  it('summary reads naturally with no events', () => {
    const r = report({ scannedAt: '2026-05-01T00:00:00Z', signals: [] });
    expect(diffAuditReports(r, r).summary).toMatch(/no measurable/i);
  });

  it('summary lists every change kind separated by " · "', () => {
    const prev = report({
      scannedAt: '2026-05-01T00:00:00Z',
      scores: { overall: 70 },
      signals: [sig({ id: 'a' }), sig({ id: 'b', severity: 'Critical' })],
    });
    const curr = report({
      scannedAt: '2026-05-02T00:00:00Z',
      scores: { overall: 85 },
      signals: [sig({ id: 'b', severity: 'Medium' }), sig({ id: 'c' })],
    });
    const d = diffAuditReports(prev, curr);
    expect(d.summary).toMatch(/\+15/);
    expect(d.summary).toMatch(/1 issue resolved/);
    expect(d.summary).toMatch(/1 new issue/);
    expect(d.summary).toMatch(/1 severity change/);
  });
});
