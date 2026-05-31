/**
 * Unit tests for the internal-link graph & orphan detector.
 * Pure-logic only — no I/O paths to test.
 */
import { describe, it, expect } from 'vitest';
import { canonicalizeUrl, buildLinkGraph, graphToSignals } from '../link-graph.js';

describe('canonicalizeUrl', () => {
  const base = 'https://example.com/';

  it('resolves relative paths against the origin', () => {
    expect(canonicalizeUrl('/about', base)).toBe('https://example.com/about');
  });

  it('strips trailing slash on non-root paths', () => {
    expect(canonicalizeUrl('/about/', base)).toBe('https://example.com/about');
  });

  it('preserves the root slash', () => {
    expect(canonicalizeUrl('/', base)).toBe('https://example.com/');
  });

  it('drops query strings and fragments', () => {
    expect(canonicalizeUrl('/page?utm=x#section', base)).toBe('https://example.com/page');
  });

  it('lowercases the hostname but preserves path case', () => {
    expect(canonicalizeUrl('https://Example.COM/About', base)).toBe('https://example.com/About');
  });

  it('returns null for mailto/tel/javascript/data URIs', () => {
    expect(canonicalizeUrl('mailto:a@b.com', base)).toBeNull();
    expect(canonicalizeUrl('tel:+1234', base)).toBeNull();
    expect(canonicalizeUrl('javascript:void(0)', base)).toBeNull();
    expect(canonicalizeUrl('data:image/png;base64,abc', base)).toBeNull();
  });

  it('returns null for empty / hash-only / whitespace input', () => {
    expect(canonicalizeUrl('', base)).toBeNull();
    expect(canonicalizeUrl('   ', base)).toBeNull();
    expect(canonicalizeUrl('#', base)).toBeNull();
  });

  it('resolves relative paths against the page URL, not just origin', () => {
    // From /docs/getting-started, "../api" should resolve to /api
    expect(canonicalizeUrl('../api', 'https://example.com/docs/getting-started')).toBe(
      'https://example.com/api',
    );
  });
});

describe('buildLinkGraph', () => {
  it('detects an orphan page with zero inbound links', () => {
    const crawled = [
      'https://example.com/',
      'https://example.com/about',
      'https://example.com/orphan',
    ];
    const links = [
      { url: 'https://example.com/', outboundPaths: [{ path: '/about', count: 1 }] },
      { url: 'https://example.com/about', outboundPaths: [{ path: '/', count: 1 }] },
      { url: 'https://example.com/orphan', outboundPaths: [{ path: '/', count: 1 }] },
    ];
    const g = buildLinkGraph(crawled, links, 'https://example.com/');
    expect(g.orphans).toHaveLength(1);
    expect(g.orphans[0]!.url).toBe('https://example.com/orphan');
  });

  it('never reports the root URL as orphan even when no other page links to it', () => {
    const crawled = ['https://example.com/', 'https://example.com/a'];
    const links = [
      { url: 'https://example.com/', outboundPaths: [{ path: '/a', count: 1 }] },
      { url: 'https://example.com/a', outboundPaths: [] },
    ];
    const g = buildLinkGraph(crawled, links, 'https://example.com/');
    const root = g.nodes.find((n) => n.url === 'https://example.com/')!;
    expect(root.inboundCount).toBe(0);
    expect(root.isOrphan).toBe(false);
  });

  it('detects dead-end pages (zero outbound)', () => {
    const crawled = ['https://example.com/', 'https://example.com/leaf'];
    const links = [
      { url: 'https://example.com/', outboundPaths: [{ path: '/leaf', count: 1 }] },
      { url: 'https://example.com/leaf', outboundPaths: [] },
    ];
    const g = buildLinkGraph(crawled, links, 'https://example.com/');
    expect(g.deadEnds).toHaveLength(1);
    expect(g.deadEnds[0]!.url).toBe('https://example.com/leaf');
  });

  it('ignores self-links when computing outbound counts', () => {
    const crawled = ['https://example.com/'];
    const links = [
      { url: 'https://example.com/', outboundPaths: [{ path: '/', count: 5 }] },
    ];
    const g = buildLinkGraph(crawled, links, 'https://example.com/');
    expect(g.nodes[0]!.outboundCount).toBe(0);
    expect(g.nodes[0]!.outboundUniqueCount).toBe(0);
  });

  it('ignores links to non-crawled URLs (only crawled pages count)', () => {
    const crawled = ['https://example.com/', 'https://example.com/a'];
    const links = [
      {
        url: 'https://example.com/',
        outboundPaths: [
          { path: '/a', count: 1 },
          { path: '/uncrawled', count: 1 },
          { path: 'https://other.com/x', count: 1 },
        ],
      },
      { url: 'https://example.com/a', outboundPaths: [{ path: '/', count: 1 }] },
    ];
    const g = buildLinkGraph(crawled, links, 'https://example.com/');
    const root = g.nodes.find((n) => n.url === 'https://example.com/')!;
    expect(root.outboundUniqueCount).toBe(1); // only /a counted
  });

  it('treats /page and /page/ as the same node', () => {
    const crawled = ['https://example.com/', 'https://example.com/about'];
    const links = [
      { url: 'https://example.com/', outboundPaths: [{ path: '/about/', count: 1 }] },
      { url: 'https://example.com/about', outboundPaths: [{ path: '/', count: 1 }] },
    ];
    const g = buildLinkGraph(crawled, links, 'https://example.com/');
    expect(g.orphans).toHaveLength(0);
  });

  it('ranks hubs by inbound link count', () => {
    const crawled = [
      'https://example.com/',
      'https://example.com/hub',
      'https://example.com/a',
      'https://example.com/b',
    ];
    const links = [
      { url: 'https://example.com/', outboundPaths: [{ path: '/hub', count: 1 }] },
      { url: 'https://example.com/hub', outboundPaths: [{ path: '/a', count: 1 }, { path: '/b', count: 1 }] },
      { url: 'https://example.com/a', outboundPaths: [{ path: '/hub', count: 1 }] },
      { url: 'https://example.com/b', outboundPaths: [{ path: '/hub', count: 1 }] },
    ];
    const g = buildLinkGraph(crawled, links, 'https://example.com/');
    expect(g.hubs[0]!.url).toBe('https://example.com/hub');
    expect(g.hubs[0]!.inboundCount).toBe(3);
  });

  it('caps hubs list at 5', () => {
    const crawled = Array.from({ length: 8 }, (_, i) => `https://example.com/p${i}`);
    crawled.push('https://example.com/');
    // every page links to every other crawled page → all are hubs
    const links = crawled.map((url) => ({
      url,
      outboundPaths: crawled.filter((u) => u !== url).map((u) => ({ path: u, count: 1 })),
    }));
    const g = buildLinkGraph(crawled, links, 'https://example.com/');
    expect(g.hubs).toHaveLength(5);
  });

  it('records pagesAnalyzed and rootUrl in the result', () => {
    const crawled = ['https://example.com/', 'https://example.com/a'];
    const links = [
      { url: 'https://example.com/', outboundPaths: [{ path: '/a', count: 1 }] },
      { url: 'https://example.com/a', outboundPaths: [{ path: '/', count: 1 }] },
    ];
    const g = buildLinkGraph(crawled, links, 'https://example.com/');
    expect(g.pagesAnalyzed).toBe(2);
    expect(g.rootUrl).toBe('https://example.com/');
    expect(() => new Date(g.computedAt).toISOString()).not.toThrow();
  });

  it('handles malformed link paths without throwing', () => {
    const crawled = ['https://example.com/', 'https://example.com/a'];
    const links = [
      {
        url: 'https://example.com/',
        outboundPaths: [
          { path: '', count: 1 },
          { path: '#', count: 1 },
          { path: 'mailto:x@y.com', count: 1 },
          { path: '/a', count: 1 },
        ],
      },
      { url: 'https://example.com/a', outboundPaths: [{ path: '/', count: 1 }] },
    ];
    expect(() => buildLinkGraph(crawled, links, 'https://example.com/')).not.toThrow();
    const g = buildLinkGraph(crawled, links, 'https://example.com/');
    expect(g.orphans).toHaveLength(0);
  });
});

describe('graphToSignals', () => {
  const base = 'https://example.com/';

  it('returns empty signals when only one page was analyzed', () => {
    const g = buildLinkGraph([base], [{ url: base, outboundPaths: [] }], base);
    expect(graphToSignals(g)).toEqual([]);
  });

  it('emits an orphan-pages signal with capped deduction', () => {
    // 4 orphans → 4×5=20, capped at 15
    const crawled = [base];
    for (let i = 0; i < 4; i++) crawled.push(`https://example.com/orphan${i}`);
    const links = crawled.map((u) => ({ url: u, outboundPaths: [{ path: '/', count: 1 }] }));
    const g = buildLinkGraph(crawled, links, base);
    const signals = graphToSignals(g);
    const orphanSignal = signals.find((s) => s.id === 'link-graph:orphan-pages');
    expect(orphanSignal).toBeDefined();
    expect(orphanSignal!.scoreDeduction).toBe(15);
    expect(orphanSignal!.severity).toBe('Warning');
  });

  it('emits a dead-end signal with capped deduction', () => {
    // 5 dead-ends → 5×2=10, capped at 8
    const crawled = [base, 'https://example.com/hub'];
    for (let i = 0; i < 5; i++) crawled.push(`https://example.com/leaf${i}`);
    const links = [
      { url: base, outboundPaths: crawled.slice(1).map((u) => ({ path: u, count: 1 })) },
      { url: 'https://example.com/hub', outboundPaths: [{ path: '/', count: 1 }] },
      // leaves: no outbound
      ...crawled.slice(2).map((u) => ({ url: u, outboundPaths: [] })),
    ];
    const g = buildLinkGraph(crawled, links, base);
    const signal = graphToSignals(g).find((s) => s.id === 'link-graph:dead-end-pages');
    expect(signal).toBeDefined();
    expect(signal!.scoreDeduction).toBe(8);
  });

  it('emits a Pass signal when the site has ≥3 pages and no problems', () => {
    const crawled = [
      base,
      'https://example.com/a',
      'https://example.com/b',
    ];
    const links = [
      { url: base, outboundPaths: [{ path: '/a', count: 1 }, { path: '/b', count: 1 }] },
      { url: 'https://example.com/a', outboundPaths: [{ path: '/', count: 1 }, { path: '/b', count: 1 }] },
      { url: 'https://example.com/b', outboundPaths: [{ path: '/', count: 1 }, { path: '/a', count: 1 }] },
    ];
    const g = buildLinkGraph(crawled, links, base);
    const signals = graphToSignals(g);
    expect(signals).toHaveLength(1);
    expect(signals[0]!.id).toBe('link-graph:healthy');
    expect(signals[0]!.severity).toBe('Pass');
  });

  it('does not emit a Pass signal for tiny audits (< 3 pages)', () => {
    const crawled = [base, 'https://example.com/a'];
    const links = [
      { url: base, outboundPaths: [{ path: '/a', count: 1 }] },
      { url: 'https://example.com/a', outboundPaths: [{ path: '/', count: 1 }] },
    ];
    const g = buildLinkGraph(crawled, links, base);
    expect(graphToSignals(g)).toEqual([]);
  });

  it('every emitted signal carries verified confidence', () => {
    const crawled = [base, 'https://example.com/orphan'];
    const links = [
      { url: base, outboundPaths: [] },
      { url: 'https://example.com/orphan', outboundPaths: [{ path: '/', count: 1 }] },
    ];
    const g = buildLinkGraph(crawled, links, base);
    for (const s of graphToSignals(g)) {
      expect(s.confidence).toBe('verified');
      expect(s.confidenceLabel).toBe('VERIFIED');
      expect(s.sourceLabel).toBe('Internal link graph');
    }
  });
});
