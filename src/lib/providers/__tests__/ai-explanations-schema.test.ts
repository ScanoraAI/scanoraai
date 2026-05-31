/**
 * Constrained-schema parser tests.
 *
 * These lock the discard contract that keeps the AI honest:
 *   - garbage in → discard, never ship
 *   - missing fields → discard
 *   - citation that isn't in the input JSON → discard
 *   - whatChanged with no number/tech/category anchor → discard
 *
 * If a discard rule regresses, audit explanations start hallucinating
 * again, so each rule has its own test.
 */
import { describe, it, expect } from 'vitest';
import { parseConstrainedExplanation } from '../ai-explanations-schema.js';
import type { DetectedTech } from '../tech-detector.js';

const TECH: DetectedTech[] = [
  { name: 'WordPress', category: 'cms', confidence: 'high', evidence: 'meta generator' },
  { name: 'jQuery', category: 'framework', confidence: 'high', evidence: 'global jQuery' },
];

const CONTEXT = JSON.stringify({
  signal: { id: 'slow-lcp', category: 'Performance' },
  site: { url: 'https://example.com', responseTimeMs: 850, imagesWithoutAlt: 12 },
  lighthouse: { lcpMs: 4200, performanceScore: 42 },
  detectedStack: ['WordPress (cms)', 'jQuery (framework)'],
});

describe('parseConstrainedExplanation', () => {
  it('accepts well-formed JSON with all three fields and a valid citation', () => {
    const raw = JSON.stringify({
      whatChanged: 'Lighthouse measured an LCP of 4200 ms, well above the 2.5s Good threshold.',
      whyItMatters: 'Slow LCP is a Core Web Vital and directly affects Google rankings on mobile.',
      citation: 'lighthouse.lcpMs',
    });
    const result = parseConstrainedExplanation(raw, CONTEXT, TECH, 'Performance');
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.value.whatChanged).toContain('4200');
      expect(result.value.citation).toBe('lighthouse.lcpMs');
    }
  });

  it('strips ```json fences before parsing', () => {
    const raw = '```json\n' + JSON.stringify({
      whatChanged: 'LCP is 4200 ms.',
      whyItMatters: 'It hurts rankings.',
      citation: 'lighthouse.lcpMs',
    }) + '\n```';
    const result = parseConstrainedExplanation(raw, CONTEXT, TECH, 'Performance');
    expect(result.ok).toBe(true);
  });

  it('strips ``` (no language) fences', () => {
    const raw = '```\n' + JSON.stringify({
      whatChanged: 'LCP is 4200 ms.',
      whyItMatters: 'Bad for rankings.',
      citation: 'lighthouse.lcpMs',
    }) + '\n```';
    const result = parseConstrainedExplanation(raw, CONTEXT, TECH, 'Performance');
    expect(result.ok).toBe(true);
  });

  it('tolerates leading prose before the JSON object', () => {
    const raw = 'Here is the JSON you asked for:\n' + JSON.stringify({
      whatChanged: 'WordPress is detected on the site.',
      whyItMatters: 'WordPress sites benefit from a different optimisation playbook.',
      citation: 'detectedStack',
    });
    const result = parseConstrainedExplanation(raw, CONTEXT, TECH, 'Performance');
    expect(result.ok).toBe(true);
  });

  it('discards on JSON parse failure', () => {
    const result = parseConstrainedExplanation('not json at all {{', CONTEXT, TECH, 'Performance');
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.reason).toMatch(/no JSON object found|JSON parse error/);
  });

  it('discards when whatChanged is missing', () => {
    const raw = JSON.stringify({
      whyItMatters: 'It hurts rankings.',
      citation: 'lighthouse.lcpMs',
    });
    const result = parseConstrainedExplanation(raw, CONTEXT, TECH, 'Performance');
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.reason).toMatch(/whatChanged/);
  });

  it('discards when whyItMatters is missing', () => {
    const raw = JSON.stringify({
      whatChanged: 'LCP is 4200 ms.',
      citation: 'lighthouse.lcpMs',
    });
    const result = parseConstrainedExplanation(raw, CONTEXT, TECH, 'Performance');
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.reason).toMatch(/whyItMatters/);
  });

  it('discards when citation is missing', () => {
    const raw = JSON.stringify({
      whatChanged: 'LCP is 4200 ms.',
      whyItMatters: 'Bad for rankings.',
    });
    const result = parseConstrainedExplanation(raw, CONTEXT, TECH, 'Performance');
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.reason).toMatch(/citation/);
  });

  it('discards when citation does not appear in input JSON', () => {
    const raw = JSON.stringify({
      whatChanged: 'LCP is 4200 ms.',
      whyItMatters: 'Bad for rankings.',
      citation: 'lighthouse.coreWebVitalsScore', // not in our context JSON
    });
    const result = parseConstrainedExplanation(raw, CONTEXT, TECH, 'Performance');
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.reason).toMatch(/citation.*not found/);
  });

  it('discards when whatChanged has no number, no tech, no category', () => {
    const raw = JSON.stringify({
      whatChanged: 'There appears to be a problem with your site.',
      whyItMatters: 'It is bad.',
      citation: 'lighthouse.lcpMs',
    });
    const result = parseConstrainedExplanation(raw, CONTEXT, TECH, 'Performance');
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.reason).toMatch(/grounded/);
  });

  it('accepts when whatChanged mentions a detected tech instead of a number', () => {
    const raw = JSON.stringify({
      whatChanged: 'WordPress is detected and the response is slower than recommended.',
      whyItMatters: 'WP sites benefit from object caching.',
      citation: 'detectedStack',
    });
    const result = parseConstrainedExplanation(raw, CONTEXT, TECH, 'Performance');
    expect(result.ok).toBe(true);
  });

  it('accepts when whatChanged contains the category keyword', () => {
    const raw = JSON.stringify({
      whatChanged: 'Performance signals on this page indicate room for improvement.',
      whyItMatters: 'Faster sites convert better.',
      citation: 'lighthouse.performanceScore',
    });
    const result = parseConstrainedExplanation(raw, CONTEXT, TECH, 'Performance');
    expect(result.ok).toBe(true);
  });

  it('discards when whatChanged exceeds 500 characters (model rambling)', () => {
    const raw = JSON.stringify({
      whatChanged: 'LCP is 4200 ms. ' + 'x'.repeat(600),
      whyItMatters: 'Bad for rankings.',
      citation: 'lighthouse.lcpMs',
    });
    const result = parseConstrainedExplanation(raw, CONTEXT, TECH, 'Performance');
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.reason).toMatch(/exceeds 500/);
  });

  it('discards on empty string input', () => {
    const result = parseConstrainedExplanation('', CONTEXT, TECH, 'Performance');
    expect(result.ok).toBe(false);
  });

  it('matches citation by last dotted segment when full path is not present', () => {
    // The model returns "perf.lcpMs" which isn't in the JSON, but "lcpMs"
    // is — fallback to the last segment match.
    const raw = JSON.stringify({
      whatChanged: 'LCP is 4200 ms.',
      whyItMatters: 'Bad for rankings.',
      citation: 'perf.lcpMs',
    });
    const result = parseConstrainedExplanation(raw, CONTEXT, TECH, 'Performance');
    expect(result.ok).toBe(true);
  });
});
