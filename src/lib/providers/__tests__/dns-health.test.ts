/**
 * Unit tests for DNS Health provider — pure logic only.
 * (DoH network paths are exercised by live smoke tests.)
 */
import { describe, it, expect } from 'vitest';
import { analyzeSpf, analyzeDmarc, bundleToSignals } from '../dns-health.js';
import type { DnsAnswer } from '../dns-health.js';

const txt = (data: string): DnsAnswer => ({ name: 'x', type: 16, TTL: 300, data: `"${data}"` });

describe('analyzeSpf', () => {
  it('returns absent when no v=spf1 record', () => {
    expect(analyzeSpf([txt('not spf'), txt('still not')]).present).toBe(false);
  });

  it('detects -all (hard fail) policy', () => {
    const r = analyzeSpf([txt('v=spf1 include:_spf.google.com -all')]);
    expect(r.present).toBe(true);
    expect(r.policy).toBe('fail');
  });

  it('detects ~all (soft fail) policy', () => {
    expect(analyzeSpf([txt('v=spf1 include:mailgun.org ~all')]).policy).toBe('softfail');
  });

  it('detects ?all (neutral)', () => {
    expect(analyzeSpf([txt('v=spf1 ?all')]).policy).toBe('neutral');
  });

  it('detects +all (open relay - dangerous)', () => {
    expect(analyzeSpf([txt('v=spf1 +all')]).policy).toBe('pass');
  });

  it('captures the raw record', () => {
    const r = analyzeSpf([txt('v=spf1 ip4:1.2.3.4 -all')]);
    expect(r.rawRecord).toContain('v=spf1');
    expect(r.rawRecord).toContain('1.2.3.4');
  });

  it('handles multi-string TXT (RFC 1035 concatenation)', () => {
    // Some resolvers return TXT as "part1""part2" — we strip inner quotes
    const rec: DnsAnswer = { name: 'x', type: 16, TTL: 300, data: '"v=spf1 include:foo.com ""include:bar.com -all"' };
    const r = analyzeSpf([rec]);
    expect(r.present).toBe(true);
  });
});

describe('analyzeDmarc', () => {
  it('returns absent when no v=DMARC1 record', () => {
    expect(analyzeDmarc([txt('not dmarc')]).present).toBe(false);
  });

  it('detects p=none', () => {
    const r = analyzeDmarc([txt('v=DMARC1; p=none; rua=mailto:x@y.com')]);
    expect(r.policy).toBe('none');
    expect(r.pct).toBe(100);
  });

  it('detects p=quarantine with custom pct', () => {
    const r = analyzeDmarc([txt('v=DMARC1; p=quarantine; pct=50;')]);
    expect(r.policy).toBe('quarantine');
    expect(r.pct).toBe(50);
  });

  it('detects p=reject (strongest)', () => {
    const r = analyzeDmarc([txt('v=DMARC1; p=reject;')]);
    expect(r.policy).toBe('reject');
    expect(r.pct).toBe(100);
  });

  it('clamps pct values >100 to 100', () => {
    const r = analyzeDmarc([txt('v=DMARC1; p=reject; pct=200;')]);
    expect(r.pct).toBe(100);
  });
});

describe('bundleToSignals', () => {
  const healthyBundle = {
    hostname: 'example.com',
    hasIpv4: true,
    hasIpv6: true,
    hasMx: true,
    hasCaa: true,
    spf: { present: true, policy: 'fail' as const, rawRecord: 'v=spf1 -all' },
    dmarc: { present: true, policy: 'reject' as const, pct: 100, rawRecord: 'v=DMARC1; p=reject' },
    ipv4Count: 4,
    mxRecords: ['10 mail.example.com.'],
  };

  it('emits a single Pass signal when everything is healthy', () => {
    const signals = bundleToSignals(healthyBundle);
    expect(signals).toHaveLength(1);
    expect(signals[0]!.id).toBe('dns:healthy');
    expect(signals[0]!.severity).toBe('Pass');
  });

  it('flags missing SPF as Warning (-6)', () => {
    const b = { ...healthyBundle, spf: { present: false, policy: 'unknown' as const, rawRecord: null } };
    const signals = bundleToSignals(b);
    const sig = signals.find((s) => s.id === 'dns:spf-missing');
    expect(sig).toBeDefined();
    expect(sig!.scoreDeduction).toBe(6);
  });

  it('flags +all SPF as Critical (-10)', () => {
    const b = { ...healthyBundle, spf: { present: true, policy: 'pass' as const, rawRecord: 'v=spf1 +all' } };
    const signals = bundleToSignals(b);
    const sig = signals.find((s) => s.id === 'dns:spf-open-relay');
    expect(sig).toBeDefined();
    expect(sig!.severity).toBe('Critical');
    expect(sig!.scoreDeduction).toBe(10);
  });

  it('flags missing DMARC as Warning (-4)', () => {
    const b = { ...healthyBundle, dmarc: { present: false, policy: 'unknown' as const, pct: 0, rawRecord: null } };
    const signals = bundleToSignals(b);
    expect(signals.find((s) => s.id === 'dns:dmarc-missing')).toBeDefined();
  });

  it('flags p=none DMARC as Warning ONLY when MX is present', () => {
    const withMx = { ...healthyBundle, dmarc: { present: true, policy: 'none' as const, pct: 100, rawRecord: 'v=DMARC1; p=none' } };
    expect(bundleToSignals(withMx).find((s) => s.id === 'dns:dmarc-monitor-only')).toBeDefined();

    const noMx = { ...withMx, hasMx: false };
    expect(bundleToSignals(noMx).find((s) => s.id === 'dns:dmarc-monitor-only')).toBeUndefined();
  });

  it('flags missing CAA as low-priority (-1)', () => {
    const b = { ...healthyBundle, hasCaa: false };
    const sig = bundleToSignals(b).find((s) => s.id === 'dns:caa-missing');
    expect(sig).toBeDefined();
    expect(sig!.scoreDeduction).toBe(1);
  });

  it('flags missing IPv6 as low-priority (-1)', () => {
    const b = { ...healthyBundle, hasIpv6: false };
    const sig = bundleToSignals(b).find((s) => s.id === 'dns:ipv6-missing');
    expect(sig).toBeDefined();
    expect(sig!.scoreDeduction).toBe(1);
  });

  it('emits multiple signals for multi-issue domains and never repeats Pass', () => {
    const b = {
      ...healthyBundle,
      spf: { present: false, policy: 'unknown' as const, rawRecord: null },
      hasCaa: false,
      hasIpv6: false,
    };
    const signals = bundleToSignals(b);
    expect(signals.find((s) => s.id === 'dns:healthy')).toBeUndefined();
    expect(signals.length).toBeGreaterThanOrEqual(3);
  });

  it('all signals carry verified confidence', () => {
    const b = { ...healthyBundle, spf: { present: false, policy: 'unknown' as const, rawRecord: null } };
    for (const s of bundleToSignals(b)) {
      expect(s.confidence).toBe('verified');
    }
  });
});
