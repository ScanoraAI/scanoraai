/**
 * site-crawler.test.ts — Unit tests for the bounded page discovery module.
 *
 * Tests cover:
 *   - Internal-link-based discovery (happy path)
 *   - Sitemap fallback when homepage is link-sparse
 *   - Hard cap at MAX_PAGES
 *   - Root URL always first in result
 *   - Deduplication of discovered URLs
 *   - Malformed href / sitemap URL handling
 *   - SPA / no-links edge case
 *   - Discovery note accuracy
 */

import { describe, it, expect } from 'vitest';
import { discoverPages, MAX_PAGES } from '../site-crawler.js';

const ROOT = 'https://example.com';

function makeLinks(paths: string[]): Array<{ path: string; count: number }> {
  return paths.map((path, i) => ({ path, count: paths.length - i }));
}

describe('site-crawler — discoverPages', () => {
  it('returns root URL as first entry always', () => {
    const result = discoverPages(ROOT, [], null);
    expect(result.urls[0]!.url).toBe(ROOT);
  });

  it('returns only root when no links and no sitemap', () => {
    const result = discoverPages(ROOT, [], null);
    expect(result.urls).toHaveLength(1);
    expect((result as unknown as Record<string, unknown>).pagesAudited).toBeUndefined(); // pagesAudited is not on CrawlResult
    expect(result.urls[0]!.url).toBe(ROOT);
  });

  it('discovers pages from internal links', () => {
    const links = makeLinks(['/about', '/contact', '/pricing']);
    const result = discoverPages(ROOT, links, null);
    expect(result.urls).toHaveLength(4); // root + 3
    expect(result.urls.map(u => u.url)).toContain('https://example.com/about');
    expect(result.urls.map(u => u.url)).toContain('https://example.com/contact');
    expect(result.urls.map(u => u.url)).toContain('https://example.com/pricing');
  });

  it('marks internal-link-sourced URLs with source=internal-link', () => {
    const links = makeLinks(['/about']);
    const result = discoverPages(ROOT, links, null);
    const aboutEntry = result.urls.find(u => u.url.includes('/about'));
    expect(aboutEntry?.source).toBe('internal-link');
  });

  it('hard-caps at MAX_PAGES total (including root)', () => {
    const links = makeLinks(
      Array.from({ length: 20 }, (_, i) => `/page-${i + 1}`)
    );
    const result = discoverPages(ROOT, links, null);
    expect(result.urls.length).toBeLessThanOrEqual(MAX_PAGES);
  });

  it('deduplicates URLs — same path appearing multiple times counts once', () => {
    const links = [
      { path: '/about', count: 5 },
      { path: '/about', count: 3 }, // duplicate
      { path: '/contact', count: 2 },
    ];
    const result = discoverPages(ROOT, links, null);
    const aboutCount = result.urls.filter(u => u.url.includes('/about')).length;
    expect(aboutCount).toBe(1);
  });

  it('skips the root path "/" from internal links (already audited)', () => {
    // Use 3+ links so sitemap fallback doesn't fire (threshold is < 3).
    const links = [
      { path: '/', count: 10 },   // should be skipped — it's the root
      { path: '/about', count: 3 },
      { path: '/contact', count: 2 },
      { path: '/pricing', count: 1 },
    ];
    const result = discoverPages(ROOT, links, null);
    // /about, /contact, /pricing are all added as candidates
    expect(result.urls.map(u => u.url)).toContain('https://example.com/about');
    expect(result.urls.map(u => u.url)).toContain('https://example.com/contact');
    // The "/" path should NOT appear as a separate candidate entry
    // (root is already the first entry, not duplicated from internal links)
    const nonRootEntries = result.urls.slice(1); // skip the explicit root entry
    const rootDuplicate = nonRootEntries.find(u =>
      u.url === 'https://example.com/' || u.url === 'https://example.com'
    );
    expect(rootDuplicate).toBeUndefined();
  });

  it('falls back to sitemap when fewer than 3 internal links found', () => {
    const links = makeLinks(['/about']); // only 1 — triggers fallback
    const sitemap = `<?xml version="1.0"?>
      <urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
        <url><loc>https://example.com/blog</loc></url>
        <url><loc>https://example.com/pricing</loc></url>
        <url><loc>https://example.com/contact</loc></url>
      </urlset>`;
    const result = discoverPages(ROOT, links, sitemap);
    expect(result.usedSitemapFallback).toBe(true);
    expect(result.urls.map(u => u.url)).toContain('https://example.com/blog');
  });

  it('does NOT use sitemap fallback when 3+ internal links found', () => {
    const links = makeLinks(['/about', '/contact', '/pricing']); // 3 — no fallback
    const sitemap = `<urlset><url><loc>https://example.com/blog</loc></url></urlset>`;
    const result = discoverPages(ROOT, links, sitemap);
    expect(result.usedSitemapFallback).toBe(false);
    expect(result.urls.map(u => u.url)).not.toContain('https://example.com/blog');
  });

  it('marks sitemap-sourced URLs with source=sitemap', () => {
    const sitemap = `<urlset><url><loc>https://example.com/blog</loc></url></urlset>`;
    const result = discoverPages(ROOT, [], sitemap);
    const blogEntry = result.urls.find(u => u.url.includes('/blog'));
    expect(blogEntry?.source).toBe('sitemap');
    expect(blogEntry?.linkCount).toBe(0);
  });

  it('ignores sitemap URLs from a different origin', () => {
    const sitemap = `<urlset>
      <url><loc>https://example.com/about</loc></url>
      <url><loc>https://other.com/page</loc></url>
    </urlset>`;
    const result = discoverPages(ROOT, [], sitemap);
    expect(result.urls.map(u => u.url)).not.toContain('https://other.com/page');
  });

  it('handles malformed href gracefully — skips without throwing', () => {
    const links = [
      { path: 'not-a-valid-url-%%%', count: 1 },
      { path: '/valid', count: 1 },
    ];
    expect(() => discoverPages(ROOT, links, null)).not.toThrow();
    const result = discoverPages(ROOT, links, null);
    expect(result.urls.map(u => u.url)).toContain('https://example.com/valid');
  });

  it('handles null/undefined probeLinks gracefully', () => {
    expect(() => discoverPages(ROOT, undefined, null)).not.toThrow();
    const result = discoverPages(ROOT, undefined, null);
    expect(result.urls).toHaveLength(1);
  });

  it('sets usedSitemapFallback=false when no sitemap provided', () => {
    const result = discoverPages(ROOT, [], null);
    expect(result.usedSitemapFallback).toBe(false);
  });

  it('reports totalInternalLinks from probe links', () => {
    const links = [
      { path: '/about', count: 5 },
      { path: '/contact', count: 3 },
    ];
    const result = discoverPages(ROOT, links, null);
    expect(result.totalInternalLinks).toBe(8);
  });

  it('discovery note mentions sitemap when fallback used', () => {
    const sitemap = `<urlset><url><loc>https://example.com/blog</loc></url></urlset>`;
    const result = discoverPages(ROOT, [], sitemap);
    expect(result.discoveryNote.toLowerCase()).toContain('sitemap');
  });

  it('discovery note mentions internal links when not using fallback', () => {
    const links = makeLinks(['/about', '/contact', '/pricing']);
    const result = discoverPages(ROOT, links, null);
    expect(result.discoveryNote.toLowerCase()).toContain('internal link');
  });
});
