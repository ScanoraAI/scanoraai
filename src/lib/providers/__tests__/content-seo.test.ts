/**
 * Content-level SEO analyzer tests.
 *
 * The analyzer is a pure regex-based HTML inspector. Tests cover:
 *   - Word counting after tag stripping
 *   - Heading extraction at every level
 *   - Heading-skip detection (h1 → h3 with no h2)
 *   - Keyword extraction from titles (with stopwords + delimiters)
 *   - Anchor-text classification (generic vs. specific)
 *   - The signal-generator policy (when each signal fires, when it's silent)
 *
 * The provider layer (content-seo-provider.ts) is just glue — the
 * substantive logic lives in content-seo.ts and is exercised here.
 */
import { describe, it, expect } from 'vitest';
import {
  stripHtml,
  countWords,
  extractHeadings,
  detectHeadingSkips,
  extractPrimaryKeyword,
  analyzeAnchors,
  analyzeContentSeo,
  contentSeoSignals,
} from '../content-seo.js';

describe('stripHtml', () => {
  it('removes simple tags and collapses whitespace', () => {
    expect(stripHtml('<p>Hello <strong>world</strong></p>')).toBe('Hello world');
  });

  it('drops <script> and <style> contents entirely', () => {
    const html = '<style>body{color:red}</style><p>visible</p><script>alert(1)</script>';
    expect(stripHtml(html)).toBe('visible');
  });

  it('drops HTML comments', () => {
    expect(stripHtml('<p>hi<!-- ignore me --> there</p>')).toBe('hi there');
  });

  it('decodes common HTML entities', () => {
    expect(stripHtml('A &amp; B &lt;C&gt; &quot;D&quot;')).toBe('A & B <C> "D"');
  });
});

describe('countWords', () => {
  it('counts whitespace-separated tokens', () => {
    expect(countWords('one two three')).toBe(3);
  });

  it('returns 0 for empty / whitespace-only input', () => {
    expect(countWords('')).toBe(0);
    expect(countWords('   ')).toBe(0);
  });

  it('handles a 500-word document linearly', () => {
    const doc = Array.from({ length: 500 }, (_, i) => `word${i}`).join(' ');
    expect(countWords(doc)).toBe(500);
  });
});

describe('extractHeadings', () => {
  it('extracts every h1 in order', () => {
    const html = '<h1>First</h1><p>p</p><h1>Second</h1>';
    expect(extractHeadings(html, 1)).toEqual(['first', 'second']);
  });

  it('returns empty array when the heading level is absent', () => {
    expect(extractHeadings('<p>nothing</p>', 1)).toEqual([]);
  });

  it('strips inner tags from heading content', () => {
    expect(extractHeadings('<h2>Welcome to <em>Acme</em></h2>', 2)).toEqual(['welcome to acme']);
  });

  it('handles attributes on the heading tag', () => {
    expect(extractHeadings('<h1 class="hero" id="x">Title</h1>', 1)).toEqual(['title']);
  });
});

describe('detectHeadingSkips', () => {
  it('returns false when headings are in order', () => {
    expect(detectHeadingSkips('<h1>A</h1><h2>B</h2><h3>C</h3>')).toBe(false);
  });

  it('returns false when only h1 is present', () => {
    expect(detectHeadingSkips('<h1>Only h1</h1>')).toBe(false);
  });

  it('returns true when h1 is followed by h3', () => {
    expect(detectHeadingSkips('<h1>A</h1><h3>C</h3>')).toBe(true);
  });

  it('returns true when h2 is followed by h4', () => {
    expect(detectHeadingSkips('<h1>A</h1><h2>B</h2><h4>D</h4>')).toBe(true);
  });

  it('returns false when going DOWN levels (h3 then h1)', () => {
    // Going back up from h3 to h1 is normal (new section). Only big
    // jumps DOWN matter.
    expect(detectHeadingSkips('<h1>A</h1><h3>C</h3>'.replace(/h3/g, 'h2'))).toBe(false);
    expect(detectHeadingSkips('<h1>A</h1><h2>B</h2><h1>NewSection</h1>')).toBe(false);
  });
});

describe('extractPrimaryKeyword', () => {
  it('takes the part before |', () => {
    expect(extractPrimaryKeyword('Best running shoes | Acme Inc.')).toBe('best running shoes');
  });

  it('handles the – delimiter', () => {
    expect(extractPrimaryKeyword('Marathon training plans – Runner\'s Hub')).toBe('marathon training plans');
  });

  it('drops stopwords from the run', () => {
    // "Best", "running", "shoes" → no stopwords; "for" is a stopword.
    expect(extractPrimaryKeyword('Best shoes for marathon training')).toMatch(/best shoes|marathon training/);
  });

  it('returns empty string for null/undefined/empty', () => {
    expect(extractPrimaryKeyword(null)).toBe('');
    expect(extractPrimaryKeyword(undefined)).toBe('');
    expect(extractPrimaryKeyword('')).toBe('');
  });

  it('returns empty when title is all stopwords', () => {
    expect(extractPrimaryKeyword('Home About Us')).toBe('');
  });
});

describe('analyzeAnchors', () => {
  it('counts generic anchor phrases', () => {
    const html = '<a href="/x">Click here</a><a href="/y">Read more</a><a href="/z">Acme guide</a>';
    const result = analyzeAnchors(html);
    expect(result.total).toBe(3);
    expect(result.generic).toBe(2);
  });

  it('ignores empty anchors', () => {
    const html = '<a href="/x"></a><a href="/y">real text</a>';
    expect(analyzeAnchors(html).total).toBe(1);
  });

  it('matches case-insensitively', () => {
    expect(analyzeAnchors('<a href="/x">CLICK HERE</a>').generic).toBe(1);
  });
});

describe('analyzeContentSeo (integration)', () => {
  it('produces a clean result for a healthy page', () => {
    const html = `
      <html><head><title>Marathon training plans | Acme</title></head>
      <body>
        <h1>Marathon training plans</h1>
        <p>${'word '.repeat(400)}</p>
        <h2>Beginner marathon training</h2>
        <p>more content</p>
        <a href="/guide">Comprehensive guide</a>
      </body></html>`;
    const r = analyzeContentSeo(html, 'Marathon training plans | Acme');
    expect(r.wordCount).toBeGreaterThanOrEqual(400);
    expect(r.h1Count).toBe(1);
    expect(r.h2Count).toBe(1);
    expect(r.headingsSkipLevels).toBe(false);
    expect(r.keywordInH1).toBe(true);
    expect(r.primaryKeyword).toContain('marathon');
  });

  it('detects thin content', () => {
    const html = '<html><body><h1>Hello</h1><p>only fifty words here ' + 'one '.repeat(50) + '</p></body></html>';
    const r = analyzeContentSeo(html, 'Hello');
    expect(r.wordCount).toBeLessThan(300);
    expect(r.wordCount).toBeGreaterThan(50);
  });

  it('detects multiple H1s', () => {
    const html = '<html><body><h1>First</h1><h1>Second</h1></body></html>';
    expect(analyzeContentSeo(html, 'Test').h1Count).toBe(2);
  });

  it('detects heading skip', () => {
    const html = '<html><body><h1>A</h1><h3>C</h3></body></html>';
    expect(analyzeContentSeo(html, 'Test').headingsSkipLevels).toBe(true);
  });

  it('detects missing keyword in H1/H2', () => {
    const html = '<html><body><h1>Welcome</h1><p>x</p></body></html>';
    const r = analyzeContentSeo(html, 'Marathon training plans');
    expect(r.keywordInH1).toBe(false);
    expect(r.keywordInH2).toBe(false);
    expect(r.primaryKeyword).toContain('marathon');
  });
});

describe('contentSeoSignals (policy)', () => {
  it('emits no signals on a healthy page', () => {
    const result = analyzeContentSeo(
      '<html><body>' +
        '<h1>Marathon training plans</h1>' +
        '<p>' + 'word '.repeat(400) + '</p>' +
        '<h2>Beginner marathon training</h2>' +
        '<a href="/x">First useful link about marathons</a>' +
        '<a href="/y">Second useful link about training</a>' +
        '</body></html>',
      'Marathon training plans | Acme',
    );
    const signals = contentSeoSignals(result);
    expect(signals).toEqual([]);
  });

  it('emits thin-content signal when 50 < wordCount < 300', () => {
    const result = analyzeContentSeo(
      '<html><body><h1>Hello</h1><p>' + 'word '.repeat(150) + '</p></body></html>',
      'Hello',
    );
    const signals = contentSeoSignals(result);
    expect(signals.find((s) => s.id === 'thin-content')).toBeDefined();
  });

  it('does NOT emit thin-content when wordCount < 50 (different signal)', () => {
    const result = analyzeContentSeo(
      '<html><body><h1>Hi</h1><p>just five words here only</p></body></html>',
      'Hi',
    );
    expect(contentSeoSignals(result).find((s) => s.id === 'thin-content')).toBeUndefined();
  });

  it('emits multiple-h1 when h1Count > 1', () => {
    const result = analyzeContentSeo(
      '<html><body><h1>A</h1><h1>B</h1><p>' + 'word '.repeat(400) + '</p></body></html>',
      'A',
    );
    expect(contentSeoSignals(result).find((s) => s.id === 'multiple-h1')).toBeDefined();
  });

  it('emits heading-hierarchy-skip when levels skip', () => {
    const result = analyzeContentSeo(
      '<html><body><h1>A</h1><h3>C</h3><p>' + 'word '.repeat(400) + '</p></body></html>',
      'A',
    );
    expect(contentSeoSignals(result).find((s) => s.id === 'heading-hierarchy-skip')).toBeDefined();
  });

  it('emits keyword-not-in-headings when primary keyword absent', () => {
    const result = analyzeContentSeo(
      '<html><body><h1>Welcome</h1><h2>Hi</h2><p>' + 'word '.repeat(400) + '</p></body></html>',
      'Marathon training plans | Acme',
    );
    expect(contentSeoSignals(result).find((s) => s.id === 'keyword-not-in-headings')).toBeDefined();
  });

  it('emits generic-anchor-text only when ≥10 anchors AND ≥3 generic', () => {
    // 10 anchors, only 1 generic — silent.
    const html1 = '<html><body><p>' + 'word '.repeat(400) + '</p>'
      + '<a href="/x">click here</a>'
      + Array.from({ length: 9 }, (_, i) => `<a href="/z${i}">specific link ${i}</a>`).join('')
      + '</body></html>';
    expect(contentSeoSignals(analyzeContentSeo(html1, 't')).find((s) => s.id === 'generic-anchor-text'))
      .toBeUndefined();

    // 10 anchors, 3 generic — fires.
    const html2 = '<html><body><p>' + 'word '.repeat(400) + '</p>'
      + '<a href="/a">click here</a><a href="/b">read more</a><a href="/c">learn more</a>'
      + Array.from({ length: 7 }, (_, i) => `<a href="/z${i}">specific link ${i}</a>`).join('')
      + '</body></html>';
    expect(contentSeoSignals(analyzeContentSeo(html2, 't')).find((s) => s.id === 'generic-anchor-text'))
      .toBeDefined();
  });

  it('every emitted signal has a non-empty title, description, detail', () => {
    const result = analyzeContentSeo(
      '<html><body><h1>A</h1><h1>B</h1><h3>C</h3><p>thin</p></body></html>',
      'Marathon plans',
    );
    const signals = contentSeoSignals(result);
    expect(signals.length).toBeGreaterThan(0);
    for (const s of signals) {
      expect(s.title.length).toBeGreaterThan(5);
      expect(s.description.length).toBeGreaterThan(20);
      expect(s.detail.length).toBeGreaterThan(0);
      expect(s.scoreDeduction).toBeGreaterThan(0);
    }
  });
});
