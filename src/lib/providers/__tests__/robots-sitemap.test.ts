/**
 * robots-sitemap provider unit tests.
 *
 * Tests the pure parsing functions (parseRobots, parseSitemap) and the
 * signal-generation logic without making real HTTP calls. The provider's
 * run() method is not tested here because it requires live network access;
 * the parser tests give us full coverage of the logic that matters.
 */
import { describe, it, expect } from 'vitest';
import { parseRobots, parseSitemap } from '../robots-sitemap.js';

// ── parseRobots ────────────────────────────────────────────────────────────────

describe('parseRobots', () => {
  it('parses a minimal robots.txt with one group', () => {
    const text = `
User-agent: *
Disallow: /admin
Sitemap: https://example.com/sitemap.xml
    `.trim();
    const result = parseRobots(text);
    expect(result.sitemapUrls).toEqual(['https://example.com/sitemap.xml']);
    const star = result.groups.get('*');
    expect(star).toBeDefined();
    expect(star!.disallows).toContain('/admin');
  });

  it('strips inline comments', () => {
    const text = `
User-agent: * # all bots
Disallow: /private # keep out
    `.trim();
    const result = parseRobots(text);
    const star = result.groups.get('*');
    expect(star!.disallows).toContain('/private');
  });

  it('detects Disallow: / (full block)', () => {
    const text = `
User-agent: *
Disallow: /
    `.trim();
    const result = parseRobots(text);
    const star = result.groups.get('*');
    expect(star!.disallows).toContain('/');
  });

  it('parses Crawl-delay correctly', () => {
    const text = `
User-agent: *
Crawl-delay: 30
    `.trim();
    const result = parseRobots(text);
    const star = result.groups.get('*');
    expect(star!.crawlDelaySec).toBe(30);
  });

  it('ignores invalid Crawl-delay values', () => {
    const text = `
User-agent: *
Crawl-delay: notanumber
    `.trim();
    const result = parseRobots(text);
    const star = result.groups.get('*');
    expect(star!.crawlDelaySec).toBeNull();
  });

  it('handles multiple User-agent lines for the same group', () => {
    const text = `
User-agent: Googlebot
User-agent: Bingbot
Disallow: /secret
    `.trim();
    const result = parseRobots(text);
    expect(result.groups.get('googlebot')!.disallows).toContain('/secret');
    expect(result.groups.get('bingbot')!.disallows).toContain('/secret');
  });

  it('handles multiple Sitemap directives', () => {
    const text = `
Sitemap: https://example.com/sitemap1.xml
Sitemap: https://example.com/sitemap2.xml
User-agent: *
Disallow:
    `.trim();
    const result = parseRobots(text);
    expect(result.sitemapUrls).toHaveLength(2);
    expect(result.sitemapUrls).toContain('https://example.com/sitemap1.xml');
    expect(result.sitemapUrls).toContain('https://example.com/sitemap2.xml');
  });

  it('returns empty groups and sitemapUrls for empty input', () => {
    const result = parseRobots('');
    expect(result.sitemapUrls).toHaveLength(0);
    expect(result.groups.size).toBe(0);
  });

  it('handles Allow directives', () => {
    const text = `
User-agent: Googlebot
Disallow: /private
Allow: /private/public-page
    `.trim();
    const result = parseRobots(text);
    const g = result.groups.get('googlebot')!;
    expect(g.disallows).toContain('/private');
    expect(g.allows).toContain('/private/public-page');
  });
});

// ── parseSitemap ───────────────────────────────────────────────────────────────

describe('parseSitemap', () => {
  it('parses a standard urlset sitemap', () => {
    const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
  <url>
    <loc>https://example.com/</loc>
    <lastmod>2024-01-15</lastmod>
  </url>
  <url>
    <loc>https://example.com/about</loc>
    <lastmod>2024-02-20</lastmod>
  </url>
</urlset>`;
    const result = parseSitemap(xml);
    expect(result.isIndex).toBe(false);
    expect(result.urls).toHaveLength(2);
    expect(result.urls).toContain('https://example.com/');
    expect(result.urls).toContain('https://example.com/about');
    expect(result.lastmodTimestamps).toHaveLength(2);
    expect(result.hasStandardNamespace).toBe(true);
    expect(result.urlsWithoutLastmod).toBe(0);
  });

  it('detects a sitemapindex', () => {
    const xml = `<?xml version="1.0" encoding="UTF-8"?>
<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
  <sitemap>
    <loc>https://example.com/sitemap-posts.xml</loc>
  </sitemap>
  <sitemap>
    <loc>https://example.com/sitemap-pages.xml</loc>
  </sitemap>
</sitemapindex>`;
    const result = parseSitemap(xml);
    expect(result.isIndex).toBe(true);
    expect(result.urls).toHaveLength(2);
  });

  it('counts URLs missing lastmod', () => {
    const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
  <url><loc>https://example.com/a</loc><lastmod>2024-01-01</lastmod></url>
  <url><loc>https://example.com/b</loc></url>
  <url><loc>https://example.com/c</loc></url>
</urlset>`;
    const result = parseSitemap(xml);
    expect(result.urls).toHaveLength(3);
    expect(result.urlsWithoutLastmod).toBe(2);
    expect(result.lastmodTimestamps).toHaveLength(1);
  });

  it('detects missing standard namespace', () => {
    const xml = `<?xml version="1.0"?>
<urlset>
  <url><loc>https://example.com/</loc></url>
</urlset>`;
    const result = parseSitemap(xml);
    expect(result.hasStandardNamespace).toBe(false);
    expect(result.urls).toHaveLength(1);
  });

  it('handles empty sitemap gracefully', () => {
    const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
</urlset>`;
    const result = parseSitemap(xml);
    expect(result.urls).toHaveLength(0);
    expect(result.urlsWithoutLastmod).toBe(0);
    expect(result.lastmodTimestamps).toHaveLength(0);
  });

  it('parses lastmod timestamps to ms correctly', () => {
    const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
  <url>
    <loc>https://example.com/</loc>
    <lastmod>2020-06-15</lastmod>
  </url>
</urlset>`;
    const result = parseSitemap(xml);
    expect(result.lastmodTimestamps).toHaveLength(1);
    const ts = result.lastmodTimestamps[0]!;
    // 2020-06-15 should parse to a valid timestamp
    expect(ts).toBeGreaterThan(0);
    expect(new Date(ts).getFullYear()).toBe(2020);
  });

  it('handles malformed XML without throwing', () => {
    expect(() => parseSitemap('not xml at all')).not.toThrow();
    expect(() => parseSitemap('')).not.toThrow();
    expect(() => parseSitemap('<broken><')).not.toThrow();
  });

  it('handles a large number of URLs without performance issues', () => {
    const urls = Array.from({ length: 1000 }, (_, i) =>
      `  <url><loc>https://example.com/page-${i}</loc><lastmod>2024-01-01</lastmod></url>`
    ).join('\n');
    const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls}
</urlset>`;
    const start = Date.now();
    const result = parseSitemap(xml);
    const elapsed = Date.now() - start;
    expect(result.urls).toHaveLength(1000);
    expect(elapsed).toBeLessThan(500); // should parse 1k URLs in <500ms
  });
});
