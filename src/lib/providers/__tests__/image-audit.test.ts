/**
 * Unit tests for the image-audit provider.
 * Pure HTML analysis — no I/O, no network mocks needed.
 */
import { describe, it, expect } from 'vitest';
import {
  extractImgTags,
  analyzeImages,
  imagesToSignals,
  imageAuditProvider,
} from '../image-audit.js';

describe('extractImgTags', () => {
  it('returns empty array on empty / null input', () => {
    expect(extractImgTags('')).toEqual([]);
    expect(extractImgTags(null as unknown as string)).toEqual([]);
  });

  it('parses a single basic <img>', () => {
    const tags = extractImgTags('<img src="/hero.webp" width="800" height="600">');
    expect(tags).toHaveLength(1);
    expect(tags[0]!.src).toBe('/hero.webp');
    expect(tags[0]!.hasWidth).toBe(true);
    expect(tags[0]!.hasHeight).toBe(true);
    expect(tags[0]!.extension).toBe('webp');
  });

  it('handles single, double, and unquoted attribute values', () => {
    const html = `
      <img src="/a.jpg" width="100" height="100">
      <img src='/b.png' width='200' height='200'>
      <img src=/c.gif width=300 height=300>
    `;
    const tags = extractImgTags(html);
    expect(tags).toHaveLength(3);
    expect(tags.map((t) => t.src)).toEqual(['/a.jpg', '/b.png', '/c.gif']);
    expect(tags.every((t) => t.hasWidth && t.hasHeight)).toBe(true);
  });

  it('detects loading="lazy" and loading="eager"', () => {
    const tags = extractImgTags(
      '<img src="/a.jpg" loading="lazy"><img src="/b.jpg" loading="eager"><img src="/c.jpg">',
    );
    expect(tags[0]!.loadingValue).toBe('lazy');
    expect(tags[1]!.loadingValue).toBe('eager');
    expect(tags[2]!.loadingValue).toBeNull();
  });

  it('detects fetchpriority hints', () => {
    const tags = extractImgTags('<img src="/a.jpg" fetchpriority="high">');
    expect(tags[0]!.fetchpriorityValue).toBe('high');
  });

  it('falls back to data-src when src is missing (lazy-load libraries)', () => {
    const tags = extractImgTags('<img data-src="/lazy.png" width="100" height="100">');
    expect(tags[0]!.src).toBe('/lazy.png');
  });

  it('detects width/height set via inline style attribute', () => {
    const tags = extractImgTags(
      '<img src="/a.jpg" style="width: 400px; height: 300px;">',
    );
    expect(tags[0]!.hasWidth).toBe(true);
    expect(tags[0]!.hasHeight).toBe(true);
  });

  it('extracts extension correctly with query strings and hashes', () => {
    const tags = extractImgTags('<img src="/foo.jpg?v=12&w=400#section">');
    expect(tags[0]!.extension).toBe('jpg');
  });

  it('parses multi-line <img> tags', () => {
    const tags = extractImgTags(
      `<img
         src="/multiline.png"
         width="100"
         height="100"
         loading="lazy"
       >`,
    );
    expect(tags).toHaveLength(1);
    expect(tags[0]!.src).toBe('/multiline.png');
    expect(tags[0]!.loadingValue).toBe('lazy');
  });

  it('returns null extension for src without a file extension', () => {
    const tags = extractImgTags('<img src="/api/avatar/user-123">');
    expect(tags[0]!.extension).toBeNull();
  });

  it('case-insensitive on the <IMG> tag itself', () => {
    const tags = extractImgTags('<IMG SRC="/x.jpg" WIDTH="100" HEIGHT="100">');
    expect(tags).toHaveLength(1);
    expect(tags[0]!.src).toBe('/x.jpg');
  });
});

describe('analyzeImages', () => {
  it('counts all metrics on an empty list', () => {
    const a = analyzeImages([]);
    expect(a.total).toBe(0);
    expect(a.missingDimensions).toBe(0);
    expect(a.missingLazy).toBe(0);
    expect(a.legacyCount).toBe(0);
    expect(a.modernCount).toBe(0);
  });

  it('counts missing dimensions correctly', () => {
    const html =
      '<img src="/a.jpg" width="100" height="100">' +
      '<img src="/b.jpg" width="100">' + // missing height
      '<img src="/c.jpg">'; // missing both
    const a = analyzeImages(extractImgTags(html));
    expect(a.missingDimensions).toBe(2);
    expect(a.missingDimensionsExamples).toContain('/b.jpg');
    expect(a.missingDimensionsExamples).toContain('/c.jpg');
  });

  it('exempts the first 3 images from the lazy-load check', () => {
    // 5 images, none lazy. Only positions 4 and 5 count → missingLazy = 2
    const html = Array.from({ length: 5 }, (_, i) => `<img src="/${i}.jpg" width="1" height="1">`).join('');
    const a = analyzeImages(extractImgTags(html));
    expect(a.missingLazy).toBe(2);
  });

  it('does not penalize loading="eager" as missing-lazy after position 3', () => {
    // 5 images, position 4 has loading="eager", position 5 has nothing
    const html =
      '<img src="/0.jpg" width="1" height="1">' +
      '<img src="/1.jpg" width="1" height="1">' +
      '<img src="/2.jpg" width="1" height="1">' +
      '<img src="/3.jpg" width="1" height="1" loading="eager">' +
      '<img src="/4.jpg" width="1" height="1">';
    const a = analyzeImages(extractImgTags(html));
    // Both positions 4 and 5 lack loading="lazy" — eager is still NOT lazy
    expect(a.missingLazy).toBe(2);
  });

  it('classifies formats correctly', () => {
    const html =
      '<img src="/a.jpg"><img src="/b.jpeg"><img src="/c.png"><img src="/d.gif">' +
      '<img src="/e.webp"><img src="/f.avif">' +
      '<img src="/g.svg">' +
      '<img src="/h.unknown"><img src="/i">';
    const a = analyzeImages(extractImgTags(html));
    expect(a.legacyCount).toBe(4);
    expect(a.modernCount).toBe(2);
    expect(a.svgCount).toBe(1);
    expect(a.unknownCount).toBe(2);
  });

  it('counts fetchpriority="high" occurrences', () => {
    const html =
      '<img src="/a.jpg" fetchpriority="high">' +
      '<img src="/b.jpg" fetchpriority="HIGH">' +
      '<img src="/c.jpg" fetchpriority="auto">';
    const a = analyzeImages(extractImgTags(html));
    expect(a.highPriorityCount).toBe(2);
  });
});

describe('imagesToSignals', () => {
  it('returns no signals when there are no images', () => {
    const a = analyzeImages([]);
    expect(imagesToSignals(a)).toEqual([]);
  });

  it('emits a missing-dimensions signal when any image lacks width/height', () => {
    const html = '<img src="/a.jpg"><img src="/b.jpg" width="1" height="1">';
    const sigs = imagesToSignals(analyzeImages(extractImgTags(html)));
    const dim = sigs.find((s) => s.id === 'image-audit:missing-dimensions');
    expect(dim).toBeDefined();
    expect(dim!.severity).toBe('Warning');
    expect(dim!.scoreDeduction).toBeGreaterThan(0);
  });

  it('caps the missing-dimensions deduction at 10', () => {
    // 50 imgs all missing dims → 50×1=50, capped at 10
    const html = Array.from({ length: 50 }, (_, i) => `<img src="/x${i}.jpg">`).join('');
    const sigs = imagesToSignals(analyzeImages(extractImgTags(html)));
    const dim = sigs.find((s) => s.id === 'image-audit:missing-dimensions')!;
    expect(dim.scoreDeduction).toBe(10);
  });

  it('does not emit lazy-load signal when total < 4', () => {
    const html = '<img src="/a.jpg" width="1" height="1"><img src="/b.jpg" width="1" height="1">';
    const sigs = imagesToSignals(analyzeImages(extractImgTags(html)));
    expect(sigs.find((s) => s.id === 'image-audit:missing-lazy-load')).toBeUndefined();
  });

  it('emits legacy-formats signal when ≥3 legacy AND ≥half the total', () => {
    const html =
      '<img src="/a.jpg" width="1" height="1" loading="lazy">' +
      '<img src="/b.png" width="1" height="1" loading="lazy">' +
      '<img src="/c.jpg" width="1" height="1" loading="lazy">' +
      '<img src="/d.webp" width="1" height="1" loading="lazy">';
    const sigs = imagesToSignals(analyzeImages(extractImgTags(html)));
    const legacy = sigs.find((s) => s.id === 'image-audit:legacy-formats');
    expect(legacy).toBeDefined();
    expect(legacy!.scoreDeduction).toBe(5);
  });

  it('does NOT emit legacy-formats signal when fewer than 3 legacy images', () => {
    const html =
      '<img src="/a.jpg" width="1" height="1">' +
      '<img src="/b.jpg" width="1" height="1">' +
      '<img src="/c.webp" width="1" height="1">';
    const sigs = imagesToSignals(analyzeImages(extractImgTags(html)));
    expect(sigs.find((s) => s.id === 'image-audit:legacy-formats')).toBeUndefined();
  });

  it('emits multiple-fetchpriority warning when >1 image has fetchpriority="high"', () => {
    const html =
      '<img src="/a.jpg" width="1" height="1" fetchpriority="high">' +
      '<img src="/b.jpg" width="1" height="1" fetchpriority="high">';
    const sigs = imagesToSignals(analyzeImages(extractImgTags(html)));
    const fp = sigs.find((s) => s.id === 'image-audit:multiple-fetchpriority-high');
    expect(fp).toBeDefined();
    expect(fp!.scoreDeduction).toBe(3);
  });

  it('does not emit fetchpriority warning when exactly one is set', () => {
    const html =
      '<img src="/a.jpg" width="1" height="1" fetchpriority="high">' +
      '<img src="/b.jpg" width="1" height="1">';
    const sigs = imagesToSignals(analyzeImages(extractImgTags(html)));
    expect(sigs.find((s) => s.id === 'image-audit:multiple-fetchpriority-high')).toBeUndefined();
  });

  it('emits a Pass signal when ≥5 images and all checks clean', () => {
    const html = Array.from(
      { length: 6 },
      (_, i) =>
        `<img src="/img${i}.webp" width="100" height="100"${i >= 3 ? ' loading="lazy"' : ''}>`,
    ).join('');
    const sigs = imagesToSignals(analyzeImages(extractImgTags(html)));
    expect(sigs).toHaveLength(1);
    expect(sigs[0]!.id).toBe('image-audit:healthy');
    expect(sigs[0]!.severity).toBe('Pass');
  });

  it('every emitted signal carries verified confidence + Image audit source', () => {
    const html =
      '<img src="/a.jpg"><img src="/b.jpg"><img src="/c.jpg"><img src="/d.jpg"><img src="/e.jpg">';
    const sigs = imagesToSignals(analyzeImages(extractImgTags(html)));
    expect(sigs.length).toBeGreaterThan(0);
    for (const s of sigs) {
      expect(s.confidence).toBe('verified');
      expect(s.confidenceLabel).toBe('VERIFIED');
      expect(s.sourceLabel).toBe('Image audit (HTML)');
    }
  });
});

describe('imageAuditProvider.run', () => {
  const mkSignal = () => new AbortController().signal;

  it('returns null when probe is undefined', async () => {
    const r = await imageAuditProvider.run('https://x.com', undefined, mkSignal());
    expect(r).toBeNull();
  });

  it('returns null when rawHtml is missing', async () => {
    const r = await imageAuditProvider.run('https://x.com', {} as never, mkSignal());
    expect(r).toBeNull();
  });

  it('returns null when there are no <img> tags in the HTML', async () => {
    const r = await imageAuditProvider.run(
      'https://x.com',
      { rawHtml: '<html><body><p>no images here</p></body></html>' } as never,
      mkSignal(),
    );
    expect(r).toBeNull();
  });

  it('returns a populated ProviderResult on a real-ish HTML doc', async () => {
    const rawHtml =
      '<html><body>' +
      '<img src="/hero.jpg" width="1200" height="600">' + // legacy, no lazy (pos 0 is fine)
      '<img src="/a.jpg" width="100" height="100">' +
      '<img src="/b.jpg" width="100" height="100">' +
      '<img src="/c.jpg" width="100" height="100">' + // pos 3 missing lazy
      '<img src="/d.png" width="100" height="100">' + // pos 4 missing lazy
      '</body></html>';
    const r = await imageAuditProvider.run(
      'https://x.com',
      { rawHtml } as never,
      mkSignal(),
    );
    expect(r).not.toBeNull();
    expect(r!.category).toBe('performance');
    expect(r!.source.name).toBe('Image Audit');
    expect(r!.facts.length).toBeGreaterThan(0);
    expect(typeof r!.durationMs).toBe('number');
    // Should detect lazy-load issue (positions 3+4 not lazy) and legacy formats (≥3 legacy of 5).
    const ids = r!.signals.map((s) => s.id);
    expect(ids).toContain('image-audit:missing-lazy-load');
    expect(ids).toContain('image-audit:legacy-formats');
  });
});
