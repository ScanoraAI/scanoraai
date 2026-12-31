/**
 * Regression guard for the signal-count claim.
 *
 * History: the site drifted between "18 verified signals", "23 verified
 * signals", "23 audit signals from 15 verified data sources" and
 * "10 APIs + 5 parsers + 8 probes". The public JSON registry said total 18
 * while its own description said 23, and engine-config.ts hardcoded 23 next
 * to evidence-labels.ts hardcoding 18.
 *
 * The rule now: src/lib/signal-registry.ts is the ONLY list of what runs.
 * It holds 23 checks, 18 of which are counted signals (15 verified data
 * sources + 3 in-process probes) and 5 of which are supplementary probes
 * that report inside those signals without being counted. Every count,
 * phrase and the public registry derive from it.
 *
 * This test fails if a hardcoded count drifts back in.
 */
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import {
  SIGNAL_SOURCES,
  SIGNAL_COUNT,
  VERIFIED_SOURCE_COUNT,
  THIRD_PARTY_API_COUNT,
  IN_HOUSE_PARSER_COUNT,
  IN_PROCESS_PROBE_COUNT,
  SUPPLEMENTARY_CHECK_COUNT,
  SOURCE_COUNT_HEADLINE,
  SOURCE_COUNT_BREAKDOWN,
} from '../signal-registry';

describe('signal registry — one list, one count', () => {
  it('counts 23 checks, 18 of them counted signals', () => {
    expect(SIGNAL_SOURCES.length).toBe(23);
    expect(SIGNAL_SOURCES.filter((s) => s.counted).length).toBe(18);
    expect(SIGNAL_COUNT).toBe(18);
    expect(SUPPLEMENTARY_CHECK_COUNT).toBe(5);
  });

  it('keeps the breakdown math internally consistent (10+5=15, 15+3=18)', () => {
    expect(THIRD_PARTY_API_COUNT + IN_HOUSE_PARSER_COUNT).toBe(VERIFIED_SOURCE_COUNT);
    expect(VERIFIED_SOURCE_COUNT + IN_PROCESS_PROBE_COUNT).toBe(SIGNAL_COUNT);
    expect(THIRD_PARTY_API_COUNT).toBe(10);
    expect(IN_HOUSE_PARSER_COUNT).toBe(5);
    expect(IN_PROCESS_PROBE_COUNT).toBe(3);
  });

  it('never lets the supplementary probes leak into the headline', () => {
    const countedProbes = SIGNAL_SOURCES.filter((s) => s.tier === 'probe' && s.counted);
    const supplementary = SIGNAL_SOURCES.filter((s) => s.tier === 'probe' && !s.counted);
    expect(countedProbes.length).toBe(3);
    expect(supplementary.length).toBe(5);
    expect(SIGNAL_COUNT).not.toBe(SIGNAL_SOURCES.length);
  });

  it('publishes the canonical 18-signal phrasing, not 23', () => {
    expect(SOURCE_COUNT_HEADLINE).toContain('18 configured signals');
    expect(SOURCE_COUNT_HEADLINE).toContain('15 data sources (availability varies)');
    expect(SOURCE_COUNT_HEADLINE).not.toContain('23');
    expect(SOURCE_COUNT_BREAKDOWN).toContain('10 third-party');
    expect(SOURCE_COUNT_BREAKDOWN).toContain('5 in-house parsers');
    expect(SOURCE_COUNT_BREAKDOWN).toContain('3 in-process probes');
    expect(SOURCE_COUNT_BREAKDOWN).toContain('18 counted signals');
  });

  it('/methodology documents the same count', () => {
    const src = readFileSync('src/pages/methodology.tsx', 'utf8');
    expect(src).toContain('18 verified signals');
    expect(src).not.toContain('23 verified signals');
    expect(src).toContain('10 third-party APIs + 5 in-house parsers + 3 in-process probes');
    expect(src).toMatch(/id=["']signal-inventory["']/);
  });

  it('the public JSON registry is generated from the registry, not hand-typed', () => {
    const src = readFileSync('src/server/api/well-known/audit-methodology/GET.ts', 'utf8');
    expect(src).toContain('SIGNAL_SOURCES');
    expect(src).toContain('signalInventory');
    expect(src).not.toContain('23 verified signals');
  });
});

// ─────────────────────────────────────────────────────────────────────────────
// v11 engineConfig guard (2026-06) — single-source-of-truth + banned literals.
// Fails CI if deprecated FID copy or a stray engine config drifts back in.
// ─────────────────────────────────────────────────────────────────────────────
import {
  ENGINE_VERSION,
  CORE_WEB_VITALS,
} from '../evidence-labels';

describe('engineConfig — single source of truth', () => {
  it('exposes a single engine version constant', () => {
    expect(ENGINE_VERSION).toMatch(/^\d+\.\d+\.\d+$/);
  });

  it('Core Web Vitals use INP, never the deprecated FID', () => {
    expect(CORE_WEB_VITALS).toContain('INP');
    expect(CORE_WEB_VITALS as readonly string[]).not.toContain('FID');
  });
});

describe('v11 banned-literal guard — deprecated FID metric', () => {
  // Files that previously contained the deprecated "FID" metric token.
  const files = [
    'src/components/DemoModal.tsx',
    'src/pages/about.tsx',
    'src/pages/pricing.tsx',
  ];
  for (const f of files) {
    it(`${f} contains no standalone deprecated FID metric token`, () => {
      let src = '';
      try { src = readFileSync(f, 'utf8'); } catch { src = ''; }
      // Match FID only as a Core-Web-Vitals metric token (word boundary,
      // not the "conFIDence" substring). Catches "FID:", ", FID,", "FID ms".
      expect(src).not.toMatch(/\bFID\b/);
    });
  }
});
