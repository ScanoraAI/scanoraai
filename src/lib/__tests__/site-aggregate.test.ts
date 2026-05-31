/**
 * site-aggregate.test.ts — Unit tests for the site-level aggregation module.
 *
 * Tests cover:
 *   - Average score calculation (arithmetic mean)
 *   - Worst/best page identification
 *   - Shared issues (3+ pages) vs unique issues (1 page)
 *   - Severity sorting of unique issues
 *   - Empty reports array throws
 *   - Single-page aggregate (degenerate case)
 *   - Pass-level signals excluded from issue tracking
 */

import { describe, it, expect } from 'vitest';
import { aggregateSite } from '../site-aggregate.js';
import type { AuditReport, AuditSignal } from '../ai-engine.js';

// ─── Helpers ──────────────────────────────────────────────────────────────────

function makeSignal(overrides: Partial<AuditSignal> & { id: string; title: string }): AuditSignal {
  return {
    category: 'seo',
    severity: 'Medium',
    impact: 'test',
    description: 'test',
    detail: '',
    fixTime: '1h',
    scoreDeduction: 5,
    confidence: 'verified',
    ...overrides,
  } as AuditSignal;
}

function makeReport(overrides: {
  url?: string;
  overall?: number;
  seo?: number;
  performance?: number;
  ux?: number;
  design?: number;
  signals?: AuditSignal[];
}): { url: string; report: AuditReport } {
  const scores = {
    overall: overrides.overall ?? 75,
    seo: overrides.seo ?? 75,
    performance: overrides.performance ?? 75,
    ux: overrides.ux ?? 75,
    design: overrides.design ?? 75,
  };
  return {
    url: overrides.url ?? 'https://example.com',
    report: {
      url: overrides.url ?? 'https://example.com',
      scores,
      signals: overrides.signals ?? [],
      scannedAt: new Date().toISOString(),
    } as unknown as AuditReport,
  };
}

// ─── Tests ────────────────────────────────────────────────────────────────────

describe('site-aggregate — aggregateSite', () => {
  it('throws when reports array is empty', () => {
    expect(() => aggregateSite([])).toThrow('reports array must not be empty');
  });

  it('handles single-page aggregate without throwing', () => {
    const result = aggregateSite([makeReport({ overall: 72 })]);
    expect(result.pagesAudited).toBe(1);
    expect(result.averageScores.overall).toBe(72);
  });

  it('computes arithmetic mean of overall scores', () => {
    const reports = [
      makeReport({ overall: 60 }),
      makeReport({ url: 'https://example.com/about', overall: 80 }),
      makeReport({ url: 'https://example.com/contact', overall: 70 }),
    ];
    const result = aggregateSite(reports);
    expect(result.averageScores.overall).toBe(70); // (60+80+70)/3
  });

  it('rounds average scores to integers', () => {
    const reports = [
      makeReport({ overall: 71 }),
      makeReport({ url: 'https://example.com/about', overall: 72 }),
    ];
    const result = aggregateSite(reports);
    // (71+72)/2 = 71.5 → rounds to 72
    expect(Number.isInteger(result.averageScores.overall)).toBe(true);
  });

  it('identifies the worst page (lowest overall score)', () => {
    const reports = [
      makeReport({ url: 'https://example.com', overall: 80 }),
      makeReport({ url: 'https://example.com/about', overall: 45 }),
      makeReport({ url: 'https://example.com/contact', overall: 70 }),
    ];
    const result = aggregateSite(reports);
    expect(result.worstPage.url).toBe('https://example.com/about');
    expect(result.worstPage.scores.overall).toBe(45);
  });

  it('identifies the best page (highest overall score)', () => {
    const reports = [
      makeReport({ url: 'https://example.com', overall: 80 }),
      makeReport({ url: 'https://example.com/about', overall: 45 }),
      makeReport({ url: 'https://example.com/contact', overall: 95 }),
    ];
    const result = aggregateSite(reports);
    expect(result.bestPage.url).toBe('https://example.com/contact');
    expect(result.bestPage.scores.overall).toBe(95);
  });

  it('pages array is sorted ascending by overall score', () => {
    const reports = [
      makeReport({ url: 'https://example.com', overall: 80 }),
      makeReport({ url: 'https://example.com/about', overall: 45 }),
      makeReport({ url: 'https://example.com/contact', overall: 70 }),
    ];
    const result = aggregateSite(reports);
    const scores = result.pages.map(p => p.scores.overall);
    expect(scores).toEqual([45, 70, 80]);
  });

  it('classifies signals on 3+ pages as shared issues', () => {
    const sharedSignal = makeSignal({ id: 'missing-meta', title: 'Missing meta description' });
    const reports = [
      makeReport({ url: 'https://example.com', signals: [sharedSignal] }),
      makeReport({ url: 'https://example.com/about', signals: [sharedSignal] }),
      makeReport({ url: 'https://example.com/contact', signals: [sharedSignal] }),
    ];
    const result = aggregateSite(reports);
    const shared = result.sharedIssues.find(s => s.id === 'missing-meta');
    expect(shared).toBeDefined();
    expect(shared!.pageCount).toBe(3);
    expect(shared!.affectedUrls).toHaveLength(3);
  });

  it('classifies signals on exactly 1 page as unique issues', () => {
    const uniqueSignal = makeSignal({ id: 'broken-image', title: 'Broken image' });
    const reports = [
      makeReport({ url: 'https://example.com', signals: [uniqueSignal] }),
      makeReport({ url: 'https://example.com/about', signals: [] }),
      makeReport({ url: 'https://example.com/contact', signals: [] }),
    ];
    const result = aggregateSite(reports);
    const unique = result.uniqueIssues.find(s => s.id === 'broken-image');
    expect(unique).toBeDefined();
    expect(unique!.pageCount).toBe(1);
    expect(unique!.affectedUrls[0]).toBe('https://example.com');
  });

  it('signals on exactly 2 pages appear in neither shared nor unique', () => {
    const twoPageSignal = makeSignal({ id: 'slow-ttfb', title: 'Slow TTFB' });
    const reports = [
      makeReport({ url: 'https://example.com', signals: [twoPageSignal] }),
      makeReport({ url: 'https://example.com/about', signals: [twoPageSignal] }),
      makeReport({ url: 'https://example.com/contact', signals: [] }),
    ];
    const result = aggregateSite(reports);
    expect(result.sharedIssues.find(s => s.id === 'slow-ttfb')).toBeUndefined();
    expect(result.uniqueIssues.find(s => s.id === 'slow-ttfb')).toBeUndefined();
  });

  it('excludes Pass-severity signals from issue tracking', () => {
    const passSignal = makeSignal({ id: 'all-images-have-alt', title: 'All images have alt', severity: 'Pass' });
    const reports = [
      makeReport({ url: 'https://example.com', signals: [passSignal] }),
      makeReport({ url: 'https://example.com/about', signals: [passSignal] }),
      makeReport({ url: 'https://example.com/contact', signals: [passSignal] }),
    ];
    const result = aggregateSite(reports);
    expect(result.sharedIssues.find(s => s.id === 'all-images-have-alt')).toBeUndefined();
    expect(result.uniqueIssues.find(s => s.id === 'all-images-have-alt')).toBeUndefined();
  });

  it('shared issues sorted by pageCount desc, then maxScoreDeduction desc', () => {
    const sig1 = makeSignal({ id: 'sig1', title: 'A', scoreDeduction: 5 });
    const sig2 = makeSignal({ id: 'sig2', title: 'B', scoreDeduction: 10 });
    const reports = [
      makeReport({ url: 'https://example.com', signals: [sig1, sig2] }),
      makeReport({ url: 'https://example.com/about', signals: [sig1, sig2] }),
      makeReport({ url: 'https://example.com/contact', signals: [sig1, sig2] }),
    ];
    const result = aggregateSite(reports);
    // Both appear on 3 pages — sig2 has higher deduction so should come first
    const ids = result.sharedIssues.map(s => s.id);
    expect(ids.indexOf('sig2')).toBeLessThan(ids.indexOf('sig1'));
  });

  it('unique issues sorted by severity (Critical first)', () => {
    const critSig = makeSignal({ id: 'crit', title: 'Critical', severity: 'Critical' });
    const lowSig = makeSignal({ id: 'low', title: 'Low', severity: 'Low' });
    const reports = [
      makeReport({ url: 'https://example.com', signals: [lowSig] }),
      makeReport({ url: 'https://example.com/about', signals: [critSig] }),
      makeReport({ url: 'https://example.com/contact', signals: [] }),
    ];
    const result = aggregateSite(reports);
    const ids = result.uniqueIssues.map(s => s.id);
    expect(ids.indexOf('crit')).toBeLessThan(ids.indexOf('low'));
  });

  it('pagesAudited equals the number of reports passed', () => {
    const reports = [
      makeReport({ url: 'https://example.com' }),
      makeReport({ url: 'https://example.com/about' }),
    ];
    const result = aggregateSite(reports);
    expect(result.pagesAudited).toBe(2);
  });

  it('aggregatedAt is a valid ISO timestamp', () => {
    const result = aggregateSite([makeReport({})]);
    expect(() => new Date(result.aggregatedAt)).not.toThrow();
    expect(new Date(result.aggregatedAt).getTime()).toBeGreaterThan(0);
  });
});
