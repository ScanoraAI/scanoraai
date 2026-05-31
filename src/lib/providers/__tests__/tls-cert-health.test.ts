/**
 * Unit tests for the TLS Certificate Health provider.
 * Tests pure helpers + signal generation. The actual TLS probe is exercised
 * by integration smoke tests against real hosts.
 */
import { describe, it, expect } from 'vitest';
import { daysUntil, detectMixedContent, certToSignals } from '../tls-cert-health.js';

describe('daysUntil', () => {
  it('returns positive days when expiry is in the future', () => {
    const future = new Date(Date.now() + 30 * 86_400_000).toISOString();
    expect(daysUntil(future)).toBeGreaterThanOrEqual(29);
    expect(daysUntil(future)).toBeLessThanOrEqual(30);
  });

  it('returns negative days when expiry is in the past', () => {
    const past = new Date(Date.now() - 5 * 86_400_000).toISOString();
    expect(daysUntil(past)).toBeLessThanOrEqual(-5);
  });

  it('returns Infinity for unparseable strings', () => {
    expect(daysUntil('not-a-date')).toBe(Infinity);
  });

  it('accepts a Date object', () => {
    const d = new Date(Date.now() + 10 * 86_400_000);
    const days = daysUntil(d);
    expect(days).toBeGreaterThanOrEqual(9);
    expect(days).toBeLessThanOrEqual(10);
  });
});

describe('detectMixedContent', () => {
  it('returns empty for empty HTML', () => {
    expect(detectMixedContent('')).toEqual([]);
  });

  it('returns empty for all-https HTML', () => {
    const html = `<img src="https://cdn.example.com/a.jpg"><script src="https://x.com/b.js"></script>`;
    expect(detectMixedContent(html)).toEqual([]);
  });

  it('detects http:// in src and href', () => {
    const html = `
      <img src="http://insecure.example/photo.jpg">
      <link href="http://insecure.example/style.css">
    `;
    const out = detectMixedContent(html);
    expect(out).toContain('http://insecure.example/photo.jpg');
    expect(out).toContain('http://insecure.example/style.css');
  });

  it('skips localhost and 127.0.0.1 (development assets)', () => {
    const html = `
      <script src="http://localhost:3000/dev.js"></script>
      <img src="http://127.0.0.1:8000/test.png">
      <img src="http://real.example/leak.png">
    `;
    const out = detectMixedContent(html);
    expect(out).toEqual(['http://real.example/leak.png']);
  });

  it('dedupes identical URLs', () => {
    const html = `<img src="http://x.com/a.png"><img src="http://x.com/a.png">`;
    expect(detectMixedContent(html)).toEqual(['http://x.com/a.png']);
  });

  it('caps the number of examples returned', () => {
    const urls = Array.from({ length: 20 }, (_, i) => `<img src="http://x.com/${i}.png">`).join('');
    expect(detectMixedContent(urls, 5)).toHaveLength(5);
  });
});

describe('certToSignals', () => {
  const baseCert = {
    subject: 'example.com',
    issuer: "Let's Encrypt",
    validTo: '2026-12-01T00:00:00.000Z',
    validFrom: '2026-01-01T00:00:00.000Z',
    daysRemaining: 90,
    selfSigned: false,
    hostnameMatches: true,
  };

  it('emits a Pass signal when everything is healthy', () => {
    const signals = certToSignals(baseCert, []);
    expect(signals).toHaveLength(1);
    expect(signals[0]!.id).toBe('tls:healthy');
    expect(signals[0]!.severity).toBe('Pass');
    expect(signals[0]!.scoreDeduction).toBe(0);
  });

  it('emits Critical for an expired cert (-20)', () => {
    const cert = { ...baseCert, daysRemaining: -5 };
    const signals = certToSignals(cert, []);
    const expired = signals.find((s) => s.id === 'tls:cert-expired');
    expect(expired).toBeDefined();
    expect(expired!.severity).toBe('Critical');
    expect(expired!.scoreDeduction).toBe(20);
  });

  it('emits Critical for cert expiring in ≤7 days (-12)', () => {
    const cert = { ...baseCert, daysRemaining: 3 };
    const signals = certToSignals(cert, []);
    const sig = signals.find((s) => s.id === 'tls:cert-expiring-urgent');
    expect(sig).toBeDefined();
    expect(sig!.scoreDeduction).toBe(12);
  });

  it('emits Warning for cert expiring in ≤30 days (-4)', () => {
    const cert = { ...baseCert, daysRemaining: 20 };
    const signals = certToSignals(cert, []);
    const sig = signals.find((s) => s.id === 'tls:cert-expiring-soon');
    expect(sig).toBeDefined();
    expect(sig!.severity).toBe('Warning');
    expect(sig!.scoreDeduction).toBe(4);
  });

  it('does NOT emit Pass when there are warnings', () => {
    const cert = { ...baseCert, daysRemaining: 10 };
    const signals = certToSignals(cert, []);
    expect(signals.find((s) => s.id === 'tls:healthy')).toBeUndefined();
  });

  it('emits Critical for self-signed cert (-15)', () => {
    const cert = { ...baseCert, selfSigned: true };
    const signals = certToSignals(cert, []);
    const sig = signals.find((s) => s.id === 'tls:self-signed');
    expect(sig).toBeDefined();
    expect(sig!.scoreDeduction).toBe(15);
  });

  it('emits Critical for hostname mismatch (-12)', () => {
    const cert = { ...baseCert, hostnameMatches: false };
    const signals = certToSignals(cert, []);
    const sig = signals.find((s) => s.id === 'tls:hostname-mismatch');
    expect(sig).toBeDefined();
    expect(sig!.scoreDeduction).toBe(12);
  });

  it('does NOT double-flag hostname-mismatch when self-signed already flagged', () => {
    const cert = { ...baseCert, selfSigned: true, hostnameMatches: false };
    const signals = certToSignals(cert, []);
    expect(signals.find((s) => s.id === 'tls:self-signed')).toBeDefined();
    expect(signals.find((s) => s.id === 'tls:hostname-mismatch')).toBeUndefined();
  });

  it('emits Warning for mixed content (-6)', () => {
    const signals = certToSignals(baseCert, ['http://insecure.example/a.png']);
    const sig = signals.find((s) => s.id === 'tls:mixed-content');
    expect(sig).toBeDefined();
    expect(sig!.severity).toBe('Warning');
    expect(sig!.scoreDeduction).toBe(6);
  });

  it('every emitted signal carries verified confidence', () => {
    const cert = { ...baseCert, daysRemaining: 5, selfSigned: true };
    const signals = certToSignals(cert, ['http://x.com/y.png']);
    for (const sig of signals) {
      expect(sig.confidence).toBe('verified');
      expect(sig.confidenceLabel).toBe('VERIFIED');
    }
  });
});
