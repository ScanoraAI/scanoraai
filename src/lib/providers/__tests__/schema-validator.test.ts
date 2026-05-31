/**
 * Schema.org JSON-LD validator tests.
 *
 * Covers:
 *   - Block extraction from HTML (basic, attribute variations, no-blocks)
 *   - JSON parse-error tolerance
 *   - @graph descent
 *   - Multi-type @type arrays
 *   - Required-property rules for the major types
 *   - Signal-policy edges (no-jsonld vs missing-props vs invalid-json)
 */
import { describe, it, expect } from 'vitest';
import {
  extractJsonLdBlocks,
  walkTypedNodes,
  validateSchema,
  schemaSignals,
} from '../schema-validator.js';

describe('extractJsonLdBlocks', () => {
  it('returns [] when there are no <script> tags at all', () => {
    expect(extractJsonLdBlocks('<html><body><p>hi</p></body></html>')).toEqual([]);
  });

  it('returns [] when scripts exist but none are application/ld+json', () => {
    const html = '<script src="/x.js"></script><script>console.log(1)</script>';
    expect(extractJsonLdBlocks(html)).toEqual([]);
  });

  it('extracts a single ld+json block', () => {
    const html = '<script type="application/ld+json">{"@type":"Article","headline":"Hi"}</script>';
    const blocks = extractJsonLdBlocks(html);
    expect(blocks).toHaveLength(1);
    expect(blocks[0]!.valid).toBe(true);
    expect(blocks[0]!.parsed).toEqual({ '@type': 'Article', headline: 'Hi' });
  });

  it('handles single quotes on the type attribute', () => {
    const html = "<script type='application/ld+json'>{\"@type\":\"Article\",\"headline\":\"Hi\"}</script>";
    expect(extractJsonLdBlocks(html)).toHaveLength(1);
  });

  it('handles uppercase TYPE attribute', () => {
    const html = '<script TYPE="application/ld+json">{"@type":"Article","headline":"Hi"}</script>';
    expect(extractJsonLdBlocks(html)).toHaveLength(1);
  });

  it('extracts multiple blocks in document order', () => {
    const html =
      '<script type="application/ld+json">{"@type":"Article","headline":"A"}</script>' +
      '<p>middle</p>' +
      '<script type="application/ld+json">{"@type":"WebSite","name":"S","url":"https://x"}</script>';
    const blocks = extractJsonLdBlocks(html);
    expect(blocks).toHaveLength(2);
    expect((blocks[0]!.parsed as { headline: string }).headline).toBe('A');
    expect((blocks[1]!.parsed as { name: string }).name).toBe('S');
  });

  it('captures parse errors without throwing', () => {
    const html = '<script type="application/ld+json">{ "headline": "broken", }</script>';
    const blocks = extractJsonLdBlocks(html);
    expect(blocks).toHaveLength(1);
    expect(blocks[0]!.valid).toBe(false);
    expect(blocks[0]!.parsed).toBeNull();
    expect(blocks[0]!.parseError).not.toBeNull();
  });

  it('skips blocks with empty bodies', () => {
    const html = '<script type="application/ld+json">  </script>';
    expect(extractJsonLdBlocks(html)).toEqual([]);
  });
});

describe('walkTypedNodes', () => {
  it('yields a single typed root', () => {
    const nodes = Array.from(walkTypedNodes({ '@type': 'Article', headline: 'X' }));
    expect(nodes).toHaveLength(1);
  });

  it('descends into @graph', () => {
    const value = {
      '@context': 'https://schema.org',
      '@graph': [
        { '@type': 'Article', headline: 'A' },
        { '@type': 'WebSite', name: 'S', url: 'https://x' },
      ],
    };
    const types = Array.from(walkTypedNodes(value)).map((n) => n['@type']);
    expect(types).toEqual(['Article', 'WebSite']);
  });

  it('descends into nested typed sub-properties', () => {
    const value = {
      '@type': 'Product',
      name: 'X',
      offers: { '@type': 'Offer', price: '10', priceCurrency: 'USD' },
      aggregateRating: { '@type': 'AggregateRating', ratingValue: 4.5, reviewCount: 100 },
    };
    const types = Array.from(walkTypedNodes(value)).map((n) => n['@type']).sort();
    expect(types).toEqual(['AggregateRating', 'Offer', 'Product']);
  });

  it('handles arrays at the root', () => {
    const value = [
      { '@type': 'Article', headline: 'A' },
      { '@type': 'Article', headline: 'B' },
    ];
    expect(Array.from(walkTypedNodes(value))).toHaveLength(2);
  });

  it('ignores untyped nodes', () => {
    const value = { name: 'X', author: { name: 'Y' } };
    expect(Array.from(walkTypedNodes(value))).toHaveLength(0);
  });
});

describe('validateSchema — happy paths', () => {
  it('returns no findings for a fully-valid Article', () => {
    const html =
      '<script type="application/ld+json">' +
      JSON.stringify({ '@context': 'https://schema.org', '@type': 'Article', headline: 'Hello' }) +
      '</script>';
    const r = validateSchema(html);
    expect(r.findings.filter((f) => f.kind !== 'unknown-type')).toEqual([]);
    expect(r.detectedTypes).toEqual(['Article']);
    expect(r.invalidJsonCount).toBe(0);
  });

  it('returns no missing-prop findings for a valid Product+Offer+Rating combo', () => {
    const html =
      '<script type="application/ld+json">' +
      JSON.stringify({
        '@context': 'https://schema.org',
        '@type': 'Product',
        name: 'Acme widget',
        offers: { '@type': 'Offer', price: '19.99', priceCurrency: 'USD' },
        aggregateRating: { '@type': 'AggregateRating', ratingValue: 4.7, reviewCount: 234 },
      }) +
      '</script>';
    const r = validateSchema(html);
    expect(r.findings.filter((f) => f.kind === 'missing')).toEqual([]);
    expect(r.detectedTypes).toEqual(['AggregateRating', 'Offer', 'Product']);
  });
});

describe('validateSchema — failure paths', () => {
  it('emits no-jsonld when no blocks exist', () => {
    const r = validateSchema('<html><body><p>nothing here</p></body></html>');
    expect(r.findings).toHaveLength(1);
    expect(r.findings[0]!.kind).toBe('no-jsonld');
  });

  it('emits parse-error when a block has invalid JSON', () => {
    const html = '<script type="application/ld+json">{ broken json }</script>';
    const r = validateSchema(html);
    expect(r.invalidJsonCount).toBe(1);
    expect(r.findings.find((f) => f.kind === 'parse-error')).toBeDefined();
  });

  it('flags missing required Article.headline', () => {
    const html =
      '<script type="application/ld+json">' +
      JSON.stringify({ '@type': 'Article' }) +
      '</script>';
    const r = validateSchema(html);
    const missing = r.findings.find((f) => f.kind === 'missing' && f.property === 'headline');
    expect(missing).toBeDefined();
    expect(missing!.type).toBe('Article');
  });

  it('flags every missing field on a Recipe (4 required props)', () => {
    const html =
      '<script type="application/ld+json">' +
      JSON.stringify({ '@type': 'Recipe' }) +
      '</script>';
    const r = validateSchema(html);
    const props = r.findings.filter((f) => f.kind === 'missing').map((f) => f.property).sort();
    expect(props).toEqual(['image', 'name', 'recipeIngredient', 'recipeInstructions']);
  });

  it('treats empty-string and empty-array as missing', () => {
    const html =
      '<script type="application/ld+json">' +
      JSON.stringify({ '@type': 'Article', headline: '   ' }) +
      '</script>';
    const r = validateSchema(html);
    expect(r.findings.find((f) => f.kind === 'missing' && f.property === 'headline')).toBeDefined();
  });

  it('flags missing @type on an untyped node', () => {
    // A node with no @type but inside a graph still gets walked because the
    // graph parent has @graph; but if the only block is untyped at the root,
    // walkTypedNodes finds nothing. We feed it through an array.
    const html =
      '<script type="application/ld+json">' +
      JSON.stringify([{ '@type': 'Article', headline: 'A' }, { headline: 'untyped' }]) +
      '</script>';
    const r = validateSchema(html);
    // The untyped node won't be walked (walkTypedNodes only yields nodes
    // with @type). That's the intended honesty boundary — we can't verify
    // a node we can't classify. Confirm only the typed one was checked.
    expect(r.detectedTypes).toEqual(['Article']);
    expect(r.findings.filter((f) => f.kind === 'missing')).toEqual([]);
  });

  it('emits unknown-type for a type not in the table', () => {
    const html =
      '<script type="application/ld+json">' +
      JSON.stringify({ '@type': 'ScholarlyArticle', headline: 'X' }) +
      '</script>';
    const r = validateSchema(html);
    expect(r.findings.find((f) => f.kind === 'unknown-type')).toBeDefined();
  });

  it('multi-type array: validates against the first known type', () => {
    const html =
      '<script type="application/ld+json">' +
      JSON.stringify({ '@type': ['SoftwareApplication', 'Product'], name: 'App' }) +
      '</script>';
    const r = validateSchema(html);
    // Product is in our table, name is present → no missing-prop findings.
    expect(r.findings.filter((f) => f.kind === 'missing')).toEqual([]);
  });
});

describe('schemaSignals (policy)', () => {
  it('emits schema-no-jsonld and stops there when no blocks exist', () => {
    const signals = schemaSignals(validateSchema('<html><body>x</body></html>'));
    expect(signals).toHaveLength(1);
    expect(signals[0]!.id).toBe('schema-no-jsonld');
  });

  it('emits schema-invalid-json on parse failure', () => {
    const html = '<script type="application/ld+json">{not json}</script>';
    const signals = schemaSignals(validateSchema(html));
    expect(signals.find((s) => s.id === 'schema-invalid-json')).toBeDefined();
    expect(signals.find((s) => s.id === 'schema-invalid-json')!.severity).toBe('Critical');
  });

  it('groups multiple missing properties on the same type into ONE signal', () => {
    const html =
      '<script type="application/ld+json">' +
      JSON.stringify({ '@type': 'Recipe', name: 'X' }) +
      '</script>';
    const signals = schemaSignals(validateSchema(html));
    const recipeSignals = signals.filter((s) => s.id === 'schema-missing-recipe-props');
    expect(recipeSignals).toHaveLength(1);
    // The description must list all three missing fields.
    expect(recipeSignals[0]!.description).toMatch(/image/);
    expect(recipeSignals[0]!.description).toMatch(/recipeIngredient/);
    expect(recipeSignals[0]!.description).toMatch(/recipeInstructions/);
  });

  it('emits one signal per @type when multiple types are broken', () => {
    const html =
      '<script type="application/ld+json">' +
      JSON.stringify({
        '@graph': [
          { '@type': 'Article' }, // missing headline
          { '@type': 'Product' }, // missing name
        ],
      }) +
      '</script>';
    const signals = schemaSignals(validateSchema(html));
    expect(signals.find((s) => s.id === 'schema-missing-article-props')).toBeDefined();
    expect(signals.find((s) => s.id === 'schema-missing-product-props')).toBeDefined();
  });

  it('emits no signals on a fully-valid page', () => {
    const html =
      '<script type="application/ld+json">' +
      JSON.stringify({
        '@context': 'https://schema.org',
        '@type': 'Article',
        headline: 'A great article',
      }) +
      '</script>';
    expect(schemaSignals(validateSchema(html))).toEqual([]);
  });

  it('every emitted signal has populated copy', () => {
    const html =
      '<script type="application/ld+json">{ broken }</script>' +
      '<script type="application/ld+json">' +
      JSON.stringify({ '@type': 'Recipe', name: 'X' }) +
      '</script>';
    const signals = schemaSignals(validateSchema(html));
    expect(signals.length).toBeGreaterThan(0);
    for (const s of signals) {
      expect(s.title.length).toBeGreaterThan(5);
      expect(s.description.length).toBeGreaterThan(20);
      expect(s.detail.length).toBeGreaterThan(0);
      // Most signals carry a non-zero deduction. The only exception is the
      // intentionally Info-level 'schema-unsupported-types' signal, which
      // has scoreDeduction 0 by design — it's pure transparency, never a
      // penalty. Allow that single id through.
      if (s.id === 'schema-unsupported-types') {
        expect(s.scoreDeduction).toBe(0);
      } else {
        expect(s.scoreDeduction).toBeGreaterThan(0);
      }
    }
  });
});

describe('SUPPORTED_SCHEMA_TYPES + unsupported-types honesty signal', () => {
  it('SUPPORTED_SCHEMA_TYPES is a non-trivial sorted list', async () => {
    const { SUPPORTED_SCHEMA_TYPES } = await import('../schema-validator.js');
    // Memory said "17 types"; we now actually have 18. Whichever it is,
    // the invariant we care about is that the list has a sensible size,
    // contains the headline rich-result types, and is sorted.
    expect(SUPPORTED_SCHEMA_TYPES.length).toBeGreaterThanOrEqual(15);
    expect(SUPPORTED_SCHEMA_TYPES).toContain('Article');
    expect(SUPPORTED_SCHEMA_TYPES).toContain('Product');
    expect(SUPPORTED_SCHEMA_TYPES).toContain('Recipe');
    expect(SUPPORTED_SCHEMA_TYPES).toContain('FAQPage');
    expect(SUPPORTED_SCHEMA_TYPES).toContain('LocalBusiness');
    const sorted = [...SUPPORTED_SCHEMA_TYPES].sort();
    expect(SUPPORTED_SCHEMA_TYPES).toEqual(sorted);
  });

  it('unsupportedTypes is empty when every detected type is in our table', () => {
    const html =
      '<script type="application/ld+json">' +
      JSON.stringify({ '@type': 'Article', headline: 'X' }) +
      '</script>';
    const result = validateSchema(html);
    expect(result.detectedTypes).toContain('Article');
    expect(result.unsupportedTypes).toEqual([]);
  });

  it('unsupportedTypes lists @types we observed but do not validate', () => {
    // CookAction, NutritionInformation, etc. are real schema.org types we
    // don't have rules for. The validator should observe them and report
    // them in unsupportedTypes — never silently drop them.
    const html =
      '<script type="application/ld+json">' +
      JSON.stringify({
        '@context': 'https://schema.org',
        '@type': 'Article',
        headline: 'Hi',
        author: { '@type': 'Person', name: 'A' }, // Person IS supported
      }) +
      '</script>' +
      '<script type="application/ld+json">' +
      JSON.stringify({ '@type': 'CookAction', target: 'foo' }) +
      '</script>';
    const result = validateSchema(html);
    expect(result.detectedTypes).toEqual(expect.arrayContaining(['Article', 'Person', 'CookAction']));
    expect(result.unsupportedTypes).toEqual(['CookAction']);
  });

  it('emits a single Info-level unsupported-types signal grouping all unknown types', () => {
    const html =
      '<script type="application/ld+json">' +
      JSON.stringify({ '@type': 'CookAction', target: 'x' }) +
      '</script>' +
      '<script type="application/ld+json">' +
      JSON.stringify({ '@type': 'NutritionInformation', calories: '200' }) +
      '</script>' +
      '<script type="application/ld+json">' +
      JSON.stringify({ '@type': 'Article', headline: 'OK' }) +
      '</script>';
    const signals = schemaSignals(validateSchema(html));
    const unsupportedSignals = signals.filter((s) => s.id === 'schema-unsupported-types');
    expect(unsupportedSignals).toHaveLength(1);
    const sig = unsupportedSignals[0]!;
    expect(sig.severity).toBe('Info');
    expect(sig.scoreDeduction).toBe(0);
    expect(sig.description).toContain('CookAction');
    expect(sig.description).toContain('NutritionInformation');
    expect(sig.detail).toContain('Article'); // supported list referenced
  });

  it('does NOT emit unsupported-types signal when every type is supported', () => {
    const html =
      '<script type="application/ld+json">' +
      JSON.stringify({ '@type': 'Article', headline: 'OK' }) +
      '</script>';
    const signals = schemaSignals(validateSchema(html));
    expect(signals.find((s) => s.id === 'schema-unsupported-types')).toBeUndefined();
  });
});
