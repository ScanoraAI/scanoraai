/**
 * Unit tests for the Wayback Machine provider.
 * Pure-helper coverage — no real archive.org calls (provider.run is
 * exercised via global fetch stubbing).
 */
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import {
  parseCdxResponse,
  waybackTsToEpoch,
  urlToWaybackQuery,
  summaryToSignals,
  combineCdxResponses,
  waybackProvider,
} from '../wayback.js';

// ────────────────────────────────────────────────────────────────────────
// waybackTsToEpoch
// ────────────────────────────────────────────────────────────────────────

describe('waybackTsToEpoch', () => {
  it('parses a valid 14-digit timestamp', () => {
    const epoch = waybackTsToEpoch('20100315120000');
    expect(epoch).toBe(Date.UTC(2010, 2, 15, 12, 0, 0));
  });

  it('returns null for non-string input', () => {
    expect(waybackTsToEpoch(12345 as unknown as string)).toBeNull();
    expect(waybackTsToEpoch(null as unknown as string)).toBeNull();
  });

  it('returns null for wrong-length strings', () => {
    expect(waybackTsToEpoch('2010031512000')).toBeNull(); // 13 digits
    expect(waybackTsToEpoch('201003151200000')).toBeNull(); // 15 digits
    expect(waybackTsToEpoch('')).toBeNull();
  });

  it('returns null for non-numeric strings', () => {
    expect(waybackTsToEpoch('20100315abcdef')).toBeNull();
  });

  it('returns null for impossible months/days', () => {
    expect(waybackTsToEpoch('20101315000000')).toBeNull(); // month 13
    expect(waybackTsToEpoch('20100132000000')).toBeNull(); // day 32
  });
});

// ────────────────────────────────────────────────────────────────────────
// urlToWaybackQuery
// ────────────────────────────────────────────────────────────────────────

describe('urlToWaybackQuery', () => {
  it('extracts the bare hostname', () => {
    expect(urlToWaybackQuery('https://example.com/path?q=1')).toBe('example.com');
  });

  it('lowercases the hostname', () => {
    expect(urlToWaybackQuery('https://Example.COM/')).toBe('example.com');
  });

  it('returns null for malformed URLs', () => {
    expect(urlToWaybackQuery('not a url')).toBeNull();
    expect(urlToWaybackQuery('')).toBeNull();
  });

  it('handles subdomains', () => {
    expect(urlToWaybackQuery('https://blog.example.com/post')).toBe('blog.example.com');
  });
});

// ────────────────────────────────────────────────────────────────────────
// parseCdxResponse
// ────────────────────────────────────────────────────────────────────────

describe('parseCdxResponse', () => {
  // Fixed reference date for deterministic age math: 2026-05-27
  const NOW = new Date('2026-05-27T00:00:00.000Z');

  it('returns empty summary for non-array input', () => {
    const s = parseCdxResponse(null, NOW);
    expect(s.snapshotCount).toBe(0);
    expect(s.firstSeen).toBeNull();
    expect(s.domainAgeDays).toBeNull();
  });

  it('returns empty summary for header-only response', () => {
    const s = parseCdxResponse([['timestamp', 'statuscode']], NOW);
    expect(s.snapshotCount).toBe(0);
  });

  it('returns empty summary when timestamp column is missing', () => {
    const s = parseCdxResponse(
      [
        ['urlkey', 'statuscode'],
        ['com,example)/', '200'],
      ],
      NOW,
    );
    expect(s.snapshotCount).toBe(0);
  });

  it('parses a single-snapshot response', () => {
    const s = parseCdxResponse(
      [
        ['timestamp', 'statuscode'],
        ['20100101000000', '200'],
      ],
      NOW,
    );
    expect(s.snapshotCount).toBe(1);
    expect(s.firstSeen).toBe('2010-01-01T00:00:00.000Z');
    expect(s.lastSeen).toBe('2010-01-01T00:00:00.000Z');
    expect(s.domainAgeDays).toBeGreaterThan(5000); // ~16 years
  });

  it('finds first and last across many snapshots', () => {
    const s = parseCdxResponse(
      [
        ['timestamp', 'statuscode'],
        ['20200101000000', '200'],
        ['20100101000000', '200'], // earliest, deliberately out of order
        ['20240101000000', '200'], // latest
        ['20150101000000', '200'],
      ],
      NOW,
    );
    expect(s.snapshotCount).toBe(4);
    expect(s.firstSeen).toBe('2010-01-01T00:00:00.000Z');
    expect(s.lastSeen).toBe('2024-01-01T00:00:00.000Z');
  });

  it('skips malformed rows but counts the rest', () => {
    const s = parseCdxResponse(
      [
        ['timestamp', 'statuscode'],
        ['20100101000000', '200'],
        ['BAD-TIMESTAMP', '200'],
        ['not-an-array', '200'] as unknown as unknown[],
        ['20200101000000', '200'],
      ],
      NOW,
    );
    expect(s.snapshotCount).toBe(2);
  });

  it('computes domain age and gap correctly with injected NOW', () => {
    const s = parseCdxResponse(
      [
        ['timestamp', 'statuscode'],
        ['20260101000000', '200'], // ~146 days before NOW (2026-05-27)
      ],
      NOW,
    );
    expect(s.domainAgeDays).toBe(146);
    expect(s.daysSinceLastSnapshot).toBe(146);
  });
});

// ────────────────────────────────────────────────────────────────────────
// combineCdxResponses
// ────────────────────────────────────────────────────────────────────────

describe('combineCdxResponses', () => {
  const earliest = [
    ['timestamp', 'statuscode'],
    ['20100101000000', '200'],
  ];
  const latest = [
    ['timestamp', 'statuscode'],
    ['20250101000000', '200'],
  ];

  it('returns empty array when both inputs are empty', () => {
    expect(combineCdxResponses(null, null)).toEqual([]);
    expect(combineCdxResponses([], [])).toEqual([]);
  });

  it('returns the first input when only first is OK', () => {
    expect(combineCdxResponses(earliest, null)).toBe(earliest);
  });

  it('returns the last input when only last is OK', () => {
    expect(combineCdxResponses(null, latest)).toBe(latest);
  });

  it('merges both into a single 3-row table', () => {
    const merged = combineCdxResponses(earliest, latest) as unknown[][];
    expect(merged).toHaveLength(3);
    expect(merged[0]).toEqual(['timestamp', 'statuscode']);
    expect(merged[1]).toEqual(['20100101000000', '200']);
    expect(merged[2]).toEqual(['20250101000000', '200']);
  });

  it('parseCdxResponse correctly consumes a merged response', () => {
    const merged = combineCdxResponses(earliest, latest);
    const summary = parseCdxResponse(merged, new Date('2026-05-27T00:00:00.000Z'));
    expect(summary.snapshotCount).toBe(2);
    expect(summary.firstSeen).toBe('2010-01-01T00:00:00.000Z');
    expect(summary.lastSeen).toBe('2025-01-01T00:00:00.000Z');
  });
});

// ────────────────────────────────────────────────────────────────────────
// summaryToSignals
// ────────────────────────────────────────────────────────────────────────

describe('summaryToSignals', () => {
  it('returns empty when there are no snapshots', () => {
    expect(
      summaryToSignals({
        firstSeen: null,
        lastSeen: null,
        snapshotCount: 0,
        domainAgeDays: null,
        daysSinceLastSnapshot: null,
      }),
    ).toEqual([]);
  });

  it('emits new-domain Warning for sites < 180 days old', () => {
    const sigs = summaryToSignals({
      firstSeen: '2026-01-01T00:00:00.000Z',
      lastSeen: '2026-05-01T00:00:00.000Z',
      snapshotCount: 5,
      domainAgeDays: 90,
      daysSinceLastSnapshot: 26,
    });
    const sig = sigs.find((s) => s.id === 'wayback:new-domain')!;
    expect(sig).toBeDefined();
    expect(sig.severity).toBe('Warning');
    expect(sig.scoreDeduction).toBe(4);
  });

  it('emits young-domain Warning for sites 180-364 days old', () => {
    const sigs = summaryToSignals({
      firstSeen: '2025-09-01T00:00:00.000Z',
      lastSeen: '2026-05-01T00:00:00.000Z',
      snapshotCount: 12,
      domainAgeDays: 270,
      daysSinceLastSnapshot: 26,
    });
    const sig = sigs.find((s) => s.id === 'wayback:young-domain')!;
    expect(sig).toBeDefined();
    expect(sig.scoreDeduction).toBe(2);
  });

  it('emits established-domain Pass for sites ≥ 365 days', () => {
    const sigs = summaryToSignals({
      firstSeen: '2010-01-01T00:00:00.000Z',
      lastSeen: '2026-05-01T00:00:00.000Z',
      snapshotCount: 250,
      domainAgeDays: 5990,
      daysSinceLastSnapshot: 26,
    });
    const sig = sigs.find((s) => s.id === 'wayback:established-domain')!;
    expect(sig).toBeDefined();
    expect(sig.severity).toBe('Pass');
    expect(sig.scoreDeduction).toBe(0);
  });

  it('emits stale-archive Warning when last snapshot > 365 days ago (established sites only)', () => {
    const sigs = summaryToSignals({
      firstSeen: '2010-01-01T00:00:00.000Z',
      lastSeen: '2024-01-01T00:00:00.000Z',
      snapshotCount: 200,
      domainAgeDays: 5990,
      daysSinceLastSnapshot: 877,
    });
    const stale = sigs.find((s) => s.id === 'wayback:stale-archive')!;
    expect(stale).toBeDefined();
    expect(stale.severity).toBe('Warning');
    expect(stale.scoreDeduction).toBe(2);
  });

  it('does NOT emit stale-archive for new domains (avoid double-warning)', () => {
    const sigs = summaryToSignals({
      firstSeen: '2026-01-01T00:00:00.000Z',
      lastSeen: '2026-01-01T00:00:00.000Z',
      snapshotCount: 1,
      domainAgeDays: 100,
      daysSinceLastSnapshot: 100,
    });
    expect(sigs.find((s) => s.id === 'wayback:stale-archive')).toBeUndefined();
  });

  it('every signal carries verified confidence + Wayback source', () => {
    const sigs = summaryToSignals({
      firstSeen: '2010-01-01T00:00:00.000Z',
      lastSeen: '2024-01-01T00:00:00.000Z',
      snapshotCount: 200,
      domainAgeDays: 5990,
      daysSinceLastSnapshot: 877,
    });
    expect(sigs.length).toBeGreaterThan(0);
    for (const s of sigs) {
      expect(s.confidence).toBe('verified');
      expect(s.confidenceLabel).toBe('VERIFIED');
      expect(s.sourceLabel).toBe('Wayback Machine (archive.org)');
    }
  });

  it('formats the age label as years for old domains and months/days for new ones', () => {
    const yearSig = summaryToSignals({
      firstSeen: '2010-01-01T00:00:00.000Z',
      lastSeen: '2026-05-01T00:00:00.000Z',
      snapshotCount: 200,
      domainAgeDays: 5990,
      daysSinceLastSnapshot: 26,
    })[0]!;
    expect(yearSig.title).toMatch(/year/);

    const monthSig = summaryToSignals({
      firstSeen: '2026-01-01T00:00:00.000Z',
      lastSeen: '2026-05-01T00:00:00.000Z',
      snapshotCount: 5,
      domainAgeDays: 90,
      daysSinceLastSnapshot: 26,
    })[0]!;
    expect(monthSig.title).toMatch(/month/);
  });
});

// ────────────────────────────────────────────────────────────────────────
// waybackProvider.run — fetch stubbed
// ────────────────────────────────────────────────────────────────────────

describe('waybackProvider.run', () => {
  const mkSignal = () => new AbortController().signal;

  beforeEach(() => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async (input: unknown) => {
        const urlStr = typeof input === 'string' ? input : (input as URL).toString();
        // Tag earliest vs latest by the limit param
        if (urlStr.includes('limit=1') && !urlStr.includes('limit=-1')) {
          return new Response(
            JSON.stringify([
              ['timestamp', 'statuscode'],
              ['20100101000000', '200'],
            ]),
            { status: 200, headers: { 'content-type': 'application/json' } },
          );
        }
        if (urlStr.includes('limit=-1')) {
          return new Response(
            JSON.stringify([
              ['timestamp', 'statuscode'],
              ['20240101000000', '200'],
            ]),
            { status: 200, headers: { 'content-type': 'application/json' } },
          );
        }
        return new Response('not found', { status: 404 });
      }),
    );
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('returns null when URL is malformed', async () => {
    const r = await waybackProvider.run('not a url', undefined, mkSignal());
    expect(r).toBeNull();
  });

  it('returns a populated ProviderResult on a successful CDX response', async () => {
    const r = await waybackProvider.run('https://example.com/', undefined, mkSignal());
    expect(r).not.toBeNull();
    expect(r!.category).toBe('seo');
    expect(r!.source.name).toBe('Wayback Machine');
    expect(r!.source.citationUrl).toContain('web.archive.org');
    expect(r!.signals.length).toBeGreaterThan(0);
    expect(r!.facts.find((f) => f.label === 'Wayback host queried')!.value).toBe('example.com');
  });

  it('returns null when CDX returns an empty array (no archives)', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async () =>
        new Response(JSON.stringify([]), {
          status: 200,
          headers: { 'content-type': 'application/json' },
        }),
      ),
    );
    const r = await waybackProvider.run('https://example.com/', undefined, mkSignal());
    expect(r).toBeNull();
  });

  it('returns null when fetch throws', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => {
        throw new Error('network down');
      }),
    );
    const r = await waybackProvider.run('https://example.com/', undefined, mkSignal());
    expect(r).toBeNull();
  });

  it('returns null when CDX returns non-OK HTTP status', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => new Response('error', { status: 500 })),
    );
    const r = await waybackProvider.run('https://example.com/', undefined, mkSignal());
    expect(r).toBeNull();
  });
});
