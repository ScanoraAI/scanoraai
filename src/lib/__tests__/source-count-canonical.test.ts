/**
 * V-5 regression guard for the source-count canonical phrasing.
 *
 * The pre-fix copy said "18 verified sources" or "18 evidence sources",
 * which conflated three in-process probes (JS-shell detection,
 * rendered-meta extraction, TLS cert-chain inspection) with parseable
 * data sources. The corrected framing splits the eighteen into:
 *
 *   18 audit signals
 *   = 15 verified data sources (10 third-party APIs + 5 in-house parsers)
 *   + 3 in-process probes
 *
 * This test pins the canonical constants in evidence-labels.ts and the
 * verification copy on /methodology so a future edit can't silently
 * regress the framing or the math (10 + 5 + 3 = 18; 10 + 5 = 15).
 */
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { SOURCE_COUNT_HEADLINE, SOURCE_COUNT_BREAKDOWN } from '../evidence-labels';

describe('V-5 source-count canonical phrasing', () => {
  it('headline constant uses the corrected 18-signals / 15-sources framing', () => {
    expect(SOURCE_COUNT_HEADLINE).toContain('18 audit signals');
    expect(SOURCE_COUNT_HEADLINE).toContain('15 verified data sources');
    // Legacy framing must NOT survive in the canonical constant.
    expect(SOURCE_COUNT_HEADLINE).not.toMatch(/18\s+verified\s+(data\s+)?sources/i);
    expect(SOURCE_COUNT_HEADLINE).not.toContain('18 evidence sources');
  });

  it('breakdown constant spells the math 10 + 5 + 3 = 18 explicitly', () => {
    expect(SOURCE_COUNT_BREAKDOWN).toContain('10 third-party');
    expect(SOURCE_COUNT_BREAKDOWN).toContain('5 in-house parsers');
    expect(SOURCE_COUNT_BREAKDOWN).toContain('3 in-process probes');
    expect(SOURCE_COUNT_BREAKDOWN).toContain('18 audit signals');
  });

  it('/methodology page documents the breakdown box readers can verify', () => {
    const src = readFileSync('src/pages/methodology.tsx', 'utf8');
    // The hero must lead with the canonical "18 verified signals" headline
    // (Claude audit response — the old "18 audit signals from 15 verified
    // data sources" phrasing was confusing on first read).
    expect(src).toContain('18 verified signals');
    // The hero must spell out the math 10 + 5 + 3 = 18 so a reader can
    // verify it themselves without scrolling.
    expect(src).toContain('10 third-party APIs + 5 in-house parsers + 3 in-process probes');
    // The verification box must enumerate the three categories so
    // a reader can count to 18 themselves.
    expect(src).toContain('10 third-party APIs');
    expect(src).toContain('5 in-house parsers');
    expect(src).toContain('3 in-process probes');
    expect(src).toContain('in-process probes');
    expect(src).toMatch(/id=["']signal-inventory["']/);
  });
});
