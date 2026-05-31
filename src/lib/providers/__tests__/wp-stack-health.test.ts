/**
 * Unit tests for the WordPress Stack Health provider.
 * Network paths (api.wordpress.org) are not tested here — those are exercised
 * by the live smoke test against a real WordPress site.
 */
import { describe, it, expect } from 'vitest';
import {
  detectWordPressCore,
  detectWordPressPlugins,
  detectWordPressThemes,
  compareVersions,
  majorVersionsBehind,
  buildStackRows,
  rowsToSignals,
} from '../wp-stack-health.js';

describe('detectWordPressCore', () => {
  it('returns isWordPress=false for non-WP HTML', () => {
    expect(detectWordPressCore('<html><body>Hello</body></html>')).toEqual({
      isWordPress: false,
      version: null,
    });
  });

  it('returns isWordPress=false for empty HTML', () => {
    expect(detectWordPressCore('')).toEqual({ isWordPress: false, version: null });
  });

  it('detects WP from generator meta with full version', () => {
    const html = `<head><meta name="generator" content="WordPress 6.4.2"></head>`;
    expect(detectWordPressCore(html)).toEqual({ isWordPress: true, version: '6.4.2' });
  });

  it('detects WP from generator meta with major.minor only', () => {
    const html = `<head><meta name="generator" content="WordPress 5.8"></head>`;
    expect(detectWordPressCore(html)).toEqual({ isWordPress: true, version: '5.8' });
  });

  it('falls back to wp-emoji asset version when generator is absent', () => {
    const html = `<script src="/wp-includes/js/wp-emoji-release.min.js?ver=6.3.1"></script>`;
    expect(detectWordPressCore(html)).toEqual({ isWordPress: true, version: '6.3.1' });
  });

  it('falls back to wp-embed asset version', () => {
    const html = `<script src="/wp-includes/js/wp-embed.min.js?ver=5.9.5"></script>`;
    expect(detectWordPressCore(html)).toEqual({ isWordPress: true, version: '5.9.5' });
  });

  it('detects WP without version when only wp-content path is present', () => {
    const html = `<link href="/wp-content/uploads/2024/01/banner.jpg">`;
    expect(detectWordPressCore(html)).toEqual({ isWordPress: true, version: null });
  });

  it('prefers generator meta over asset query string', () => {
    const html = `
      <meta name="generator" content="WordPress 6.4.2">
      <script src="/wp-includes/js/wp-emoji-release.min.js?ver=5.0.0"></script>
    `;
    expect(detectWordPressCore(html).version).toBe('6.4.2');
  });
});

describe('detectWordPressPlugins', () => {
  it('returns empty for non-WP HTML', () => {
    expect(detectWordPressPlugins('<html></html>')).toEqual([]);
  });

  it('detects a single plugin with version', () => {
    const html = `<link href="/wp-content/plugins/yoast-seo/css/main.css?ver=21.5">`;
    expect(detectWordPressPlugins(html)).toEqual([{ slug: 'yoast-seo', version: '21.5' }]);
  });

  it('detects multiple plugins and dedupes by slug', () => {
    const html = `
      <link href="/wp-content/plugins/contact-form-7/style.css?ver=5.8">
      <script src="/wp-content/plugins/contact-form-7/script.js?ver=5.8"></script>
      <link href="/wp-content/plugins/woocommerce/assets/css/main.css?ver=8.4.0">
    `;
    const out = detectWordPressPlugins(html);
    expect(out).toHaveLength(2);
    expect(out).toContainEqual({ slug: 'contact-form-7', version: '5.8' });
    expect(out).toContainEqual({ slug: 'woocommerce', version: '8.4.0' });
  });

  it('captures slug even when version query is missing', () => {
    const html = `<script src="/wp-content/plugins/akismet/script.js"></script>`;
    expect(detectWordPressPlugins(html)).toEqual([{ slug: 'akismet', version: null }]);
  });

  it('upgrades version from null to a known version when seen later', () => {
    const html = `
      <script src="/wp-content/plugins/akismet/loader.js"></script>
      <link href="/wp-content/plugins/akismet/styles.css?ver=5.3">
    `;
    expect(detectWordPressPlugins(html)).toEqual([{ slug: 'akismet', version: '5.3' }]);
  });

  it('handles plugin slugs with hyphens and underscores', () => {
    const html = `<link href="/wp-content/plugins/wp-super_cache/cache.css?ver=1.9.5">`;
    expect(detectWordPressPlugins(html)).toEqual([{ slug: 'wp-super_cache', version: '1.9.5' }]);
  });
});

describe('detectWordPressThemes', () => {
  it('detects theme with version', () => {
    const html = `<link href="/wp-content/themes/twentytwentyfour/style.css?ver=1.2">`;
    expect(detectWordPressThemes(html)).toEqual([
      { slug: 'twentytwentyfour', version: '1.2' },
    ]);
  });

  it('detects multiple themes (parent/child or comparison sites)', () => {
    const html = `
      <link href="/wp-content/themes/astra/style.css?ver=4.6.0">
      <link href="/wp-content/themes/astra-child/style.css?ver=1.0">
    `;
    const out = detectWordPressThemes(html);
    expect(out).toHaveLength(2);
    expect(out.map((t) => t.slug)).toContain('astra');
    expect(out.map((t) => t.slug)).toContain('astra-child');
  });
});

describe('compareVersions', () => {
  it('returns 0 for equal versions', () => {
    expect(compareVersions('1.2.3', '1.2.3')).toBe(0);
  });

  it('returns -1 when a < b', () => {
    expect(compareVersions('1.2.3', '1.2.4')).toBe(-1);
    expect(compareVersions('5.8', '6.0')).toBe(-1);
  });

  it('returns 1 when a > b', () => {
    expect(compareVersions('2.0.0', '1.9.99')).toBe(1);
  });

  it('treats missing patch as 0 (5.8 == 5.8.0)', () => {
    expect(compareVersions('5.8', '5.8.0')).toBe(0);
    expect(compareVersions('5.8.0', '5.8')).toBe(0);
  });

  it('returns null for unparseable versions', () => {
    expect(compareVersions('not-a-version', '1.0.0')).toBeNull();
  });

  it('strips pre-release suffixes', () => {
    expect(compareVersions('1.2.3-beta', '1.2.3')).toBe(0);
  });
});

describe('majorVersionsBehind', () => {
  it('returns 0 when on the same major', () => {
    expect(majorVersionsBehind('6.3.1', '6.4.2')).toBe(0);
  });

  it('returns the major-version delta', () => {
    expect(majorVersionsBehind('4.9.0', '6.4.2')).toBe(2);
  });

  it('clamps negative deltas to 0 (detected ahead of latest)', () => {
    expect(majorVersionsBehind('7.0.0', '6.4.2')).toBe(0);
  });
});

describe('buildStackRows', () => {
  it('returns an empty array when site is not WordPress', () => {
    expect(buildStackRows({ isWordPress: false, version: null, latest: null }, [], [])).toEqual([]);
  });

  it('flags an outdated core', () => {
    const rows = buildStackRows(
      { isWordPress: true, version: '5.8.0', latest: '6.4.2' },
      [],
      [],
    );
    expect(rows).toHaveLength(1);
    expect(rows[0]).toMatchObject({
      type: 'core',
      status: 'outdated',
      majorBehind: 1,
    });
  });

  it('marks core up-to-date when versions match', () => {
    const rows = buildStackRows(
      { isWordPress: true, version: '6.4.2', latest: '6.4.2' },
      [],
      [],
    );
    expect(rows[0]!.status).toBe('up-to-date');
  });

  it('marks core as unverifiable when version cannot be detected', () => {
    const rows = buildStackRows(
      { isWordPress: true, version: null, latest: '6.4.2' },
      [],
      [],
    );
    expect(rows[0]!.status).toBe('unverifiable');
  });

  it('marks plugins without a wordpress.org match as unverifiable (not outdated)', () => {
    const rows = buildStackRows(
      { isWordPress: true, version: '6.4.2', latest: '6.4.2' },
      [{ slug: 'premium-plugin', detected: '1.0.0', latest: null }],
      [],
    );
    const p = rows.find((r) => r.type === 'plugin')!;
    expect(p.status).toBe('unverifiable');
  });

  it('flags outdated plugins with majorBehind populated', () => {
    const rows = buildStackRows(
      { isWordPress: true, version: '6.4.2', latest: '6.4.2' },
      [{ slug: 'old-plugin', detected: '1.0.0', latest: '3.0.0' }],
      [],
    );
    const p = rows.find((r) => r.type === 'plugin')!;
    expect(p.status).toBe('outdated');
    expect(p.majorBehind).toBe(2);
  });
});

describe('rowsToSignals', () => {
  it('emits a "healthy" pass signal when everything is up to date', () => {
    const signals = rowsToSignals([
      { type: 'core', slug: 'wordpress', detectedVersion: '6.4.2', latestVersion: '6.4.2', status: 'up-to-date', majorBehind: 0 },
    ]);
    expect(signals).toHaveLength(1);
    expect(signals[0]!.severity).toBe('Pass');
    expect(signals[0]!.scoreDeduction).toBe(0);
  });

  it('emits a Critical signal for core 2+ majors behind', () => {
    const signals = rowsToSignals([
      { type: 'core', slug: 'wordpress', detectedVersion: '4.9.0', latestVersion: '6.4.2', status: 'outdated', majorBehind: 2 },
    ]);
    expect(signals).toHaveLength(1);
    expect(signals[0]!.severity).toBe('Critical');
    expect(signals[0]!.scoreDeduction).toBe(12);
  });

  it('emits a Warning for core 1 major behind', () => {
    const signals = rowsToSignals([
      { type: 'core', slug: 'wordpress', detectedVersion: '5.8.0', latestVersion: '6.4.2', status: 'outdated', majorBehind: 1 },
    ]);
    expect(signals[0]!.severity).toBe('Warning');
    expect(signals[0]!.scoreDeduction).toBe(6);
  });

  it('aggregates outdated plugins into a single signal with capped deduction', () => {
    const rows = Array.from({ length: 10 }, (_, i) => ({
      type: 'plugin' as const,
      slug: `plugin-${i}`,
      detectedVersion: '1.0.0',
      latestVersion: '2.0.0',
      status: 'outdated' as const,
      majorBehind: 1,
    }));
    const signals = rowsToSignals(rows);
    const pluginSig = signals.find((s) => s.id === 'wp-stack:plugins-outdated')!;
    expect(pluginSig).toBeDefined();
    expect(pluginSig.scoreDeduction).toBeLessThanOrEqual(12);
    expect(pluginSig.title).toContain('10 outdated');
  });

  it('does not emit any signal for unverifiable rows', () => {
    const signals = rowsToSignals([
      { type: 'plugin', slug: 'premium', detectedVersion: '1.0.0', latestVersion: null, status: 'unverifiable', majorBehind: 0 },
    ]);
    expect(signals).toHaveLength(0);
  });
});
