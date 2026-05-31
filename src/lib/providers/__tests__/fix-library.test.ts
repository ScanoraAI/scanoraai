/**
 * Pre-verified fix library tests.
 *
 * The library is a static lookup table mapping signal IDs to canonical,
 * stack-aware code fixes. These tests lock the contracts that downstream
 * code (the orchestrator and the audit-results UI) depends on:
 *
 *   1. Every template has a non-empty generic variant.
 *   2. pickFixVariant prefers framework matches over CMS matches.
 *   3. fillPlaceholders substitutes known keys and leaves unknowns intact.
 *   4. Top-25 signal IDs that account for >90% of real audits are covered.
 */
import { describe, it, expect } from 'vitest';
import {
  getFixTemplate,
  pickFixVariant,
  fillPlaceholders,
  FIX_LIBRARY_COUNT,
  FIX_LIBRARY_IDS,
} from '../fix-library.js';
import type { DetectedTech } from '../tech-detector.js';

describe('fix-library: getFixTemplate', () => {
  it('returns null for unknown signal IDs', () => {
    expect(getFixTemplate('definitely-not-a-real-signal')).toBeNull();
  });

  it('returns a template for missing-meta-desc', () => {
    const t = getFixTemplate('missing-meta-desc');
    expect(t).not.toBeNull();
    expect(t!.signalId).toBe('missing-meta-desc');
    expect(t!.generic.headline).toBeTruthy();
    expect(t!.generic.code).toContain('meta name="description"');
  });
});

describe('fix-library: every template has a non-empty generic variant', () => {
  it.each(FIX_LIBRARY_IDS)('template "%s" has a complete generic variant', (id) => {
    const t = getFixTemplate(id);
    expect(t).not.toBeNull();
    expect(t!.generic.headline.length).toBeGreaterThan(5);
    expect(t!.generic.steps.length).toBeGreaterThanOrEqual(1);
    expect(t!.generic.code.length).toBeGreaterThan(0);
    expect(t!.generic.location.length).toBeGreaterThan(0);
    expect(t!.badgeLabel.length).toBeGreaterThan(0);
  });
});

describe('fix-library: pickFixVariant', () => {
  const wpTech: DetectedTech[] = [{ name: 'WordPress', category: 'cms', confidence: 'high', evidence: 'meta' }];
  const nextTech: DetectedTech[] = [{ name: 'Next.js', category: 'framework', confidence: 'high', evidence: 'header' }];
  const stackedTech: DetectedTech[] = [
    { name: 'WordPress', category: 'cms', confidence: 'high', evidence: 'meta' },
    { name: 'Next.js', category: 'framework', confidence: 'high', evidence: 'header' },
  ];

  it('returns the generic variant when no detected tech matches', () => {
    const t = getFixTemplate('missing-meta-desc')!;
    const { variant, stackUsed } = pickFixVariant(t, []);
    expect(variant).toBe(t.generic);
    expect(stackUsed).toBe('Generic');
  });

  it('returns the WordPress variant when WordPress is detected', () => {
    const t = getFixTemplate('missing-meta-desc')!;
    const { variant, stackUsed } = pickFixVariant(t, wpTech);
    expect(variant.headline).toMatch(/Yoast|All in One/i);
    expect(stackUsed).toBe('WordPress');
  });

  it('returns the Next.js variant when Next.js is detected', () => {
    const t = getFixTemplate('missing-meta-desc')!;
    const { variant, stackUsed } = pickFixVariant(t, nextTech);
    expect(variant.code).toContain('metadata');
    expect(stackUsed).toBe('Next.js');
  });

  it('prefers framework over CMS when both are detected', () => {
    // Real-world: WP-on-the-backend + Next.js-on-the-frontend (headless WP).
    // The Next.js fix is closer to what the dev should do — pick that.
    const t = getFixTemplate('missing-meta-desc')!;
    const { variant, stackUsed } = pickFixVariant(t, stackedTech);
    expect(stackUsed).toBe('Next.js');
    expect(variant.code).toContain('metadata');
  });

  it('falls back to generic when no byStack entry exists for the detected tech', () => {
    // Pick a template that has no Wix variant.
    const t = getFixTemplate('missing-html-lang')!;
    const wixTech: DetectedTech[] = [{ name: 'Wix', category: 'cms', confidence: 'high', evidence: 'meta' }];
    const { variant, stackUsed } = pickFixVariant(t, wixTech);
    expect(variant).toBe(t.generic);
    expect(stackUsed).toBe('Generic');
  });
});

describe('fix-library: fillPlaceholders', () => {
  it('substitutes a single known placeholder', () => {
    expect(fillPlaceholders('Hello {{name}}!', { name: 'world' })).toBe('Hello world!');
  });

  it('substitutes multiple placeholders', () => {
    const tpl = '<title>{{pageTitle}} — {{domain}}</title>';
    expect(fillPlaceholders(tpl, { pageTitle: 'Home', domain: 'example.com' }))
      .toBe('<title>Home — example.com</title>');
  });

  it('leaves unknown placeholders untouched (so the user can spot them)', () => {
    expect(fillPlaceholders('Hello {{unknown}}!', {})).toBe('Hello {{unknown}}!');
  });

  it('treats empty-string values as missing (does NOT substitute empty)', () => {
    // If the orchestrator can't compute the domain, the template should
    // render with the placeholder visible rather than a confusing blank.
    expect(fillPlaceholders('https://{{domain}}/', { domain: '' })).toBe('https://{{domain}}/');
  });

  it('treats undefined values as missing', () => {
    expect(fillPlaceholders('https://{{domain}}/', { domain: undefined })).toBe('https://{{domain}}/');
  });
});

describe('fix-library: coverage', () => {
  it('covers the top SEO/perf/security signals', () => {
    // These are the must-haves — if any is missing, the audit-results page
    // will fall back to AI-only mode for findings that should have a
    // verified fix. This is the regression test that matters most.
    const required = [
      'missing-meta-desc',
      'missing-og-tags',
      'no-canonical',
      'no-schema',
      'missing-title',
      'no-sitemap',
      'no-robots-txt',
      'missing-html-lang',
      'no-viewport-meta',
      'no-image-compression',
      'no-webp',
      'no-gzip',
      'render-blocking-resources',
      'no-font-display',
      'no-https',
      'no-hsts',
      'no-security-headers',
      'missing-alt-text',
      'low-contrast',
      'small-touch-targets',
      'thin-content',
    ];
    for (const id of required) {
      expect(getFixTemplate(id), `missing fix template for "${id}"`).not.toBeNull();
    }
  });

  it('exposes a non-zero count via FIX_LIBRARY_COUNT', () => {
    expect(FIX_LIBRARY_COUNT).toBeGreaterThan(20);
    expect(FIX_LIBRARY_IDS.length).toBe(FIX_LIBRARY_COUNT);
  });
});
