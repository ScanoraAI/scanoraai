/**
 * Provider: Content-level SEO checks
 * ──────────────────────────────────
 * Runs the pure-function content-SEO analyzer (content-seo.ts) against
 * the HTML the probe already fetched, and emits AuditSignals for the
 * findings that warrant a deduction.
 *
 * Scope (covered by content-seo.ts):
 *   1. Thin content (< 300 words)
 *   2. Multiple H1 tags
 *   3. Heading hierarchy skips (h1 → h3 with no h2)
 *   4. Primary keyword absent from H1 and H2
 *   5. Generic anchor text ("click here", "read more")
 *
 * Why a separate provider rather than baking it into the probe?
 *   - The probe is already a 1.4k-line file. Splitting content-SEO out
 *     keeps it independently testable and lets us iterate on the rules
 *     without touching the request-handler hot path.
 *   - Other audit modes (multi-page audit, scheduled re-audits) can
 *     reuse the analyzer without duplicating regex.
 *
 * Honesty contract:
 *   - Every signal cites the field it was derived from.
 *   - The keyword-extraction step is a heuristic; we say so in the
 *     signal `detail` so users can ignore false positives.
 *   - When rawHtml is unavailable (probe didn't capture it), we return
 *     null — never invent findings.
 */
import type { Provider, ProviderResult } from './types.js';
import type { AuditSignal, RealProbeData } from '../ai-engine.js';
import { analyzeContentSeo, contentSeoSignals, type ContentSeoSignalPayload } from './content-seo.js';

/** Map a raw payload to a fully-populated AuditSignal. */
function toSignal(p: ContentSeoSignalPayload): AuditSignal {
  return {
    id: p.id,
    category: 'seo',
    title: p.title,
    description: p.description,
    severity: p.severity,
    impact: p.severity === 'Critical' ? 'High' : p.severity === 'Medium' ? 'Medium' : 'Low',
    detail: p.detail,
    fixTime: p.fixTime,
    scoreDeduction: p.scoreDeduction,
    confidence: 'verified',
    confidenceLabel: 'VERIFIED',
    confidenceReason: 'Computed from the rendered HTML the probe fetched.',
    impactScore: p.impactScore,
    effortScore: p.effortScore,
    priorityScore: (p.impactScore * 3 + (10 - p.effortScore) * 2) / 5,
    sourceUrl: 'https://developers.google.com/search/docs/fundamentals/seo-starter-guide',
    sourceLabel: 'On-page SEO checks',
  };
}

export const contentSeoProvider: Provider = {
  id: 'content-seo',
  name: 'Content-level SEO checks',
  defaultTimeoutMs: 2_000, // pure regex — should always finish in <50ms

  async run(_url: string, probe: RealProbeData | undefined): Promise<ProviderResult | null> {
    const start = Date.now();
    const observedAt = new Date().toISOString();
    const extProbe = probe as (RealProbeData & { rawHtml?: string }) | undefined;
    const html = extProbe?.rawHtml ?? '';
    const pageTitle = probe?.pageTitle ?? null;

    // Need real HTML to do anything. Returning null is the honest answer
    // when rawHtml is missing (as opposed to inventing pass/fail signals).
    if (!html || html.length < 100) return null;

    let result;
    try {
      result = analyzeContentSeo(html, pageTitle);
    } catch {
      return null;
    }

    const payloads = contentSeoSignals(result);
    const signals: AuditSignal[] = payloads.map(toSignal);

    return {
      signals,
      facts: [
        { label: 'Word count', value: result.wordCount, observedAt },
        { label: 'H1 count', value: result.h1Count, observedAt },
        { label: 'H2 count', value: result.h2Count, observedAt },
        { label: 'Total links', value: result.totalAnchorCount, observedAt },
        { label: 'Generic-text links', value: result.genericAnchorCount, observedAt },
        { label: 'Primary keyword (heuristic)', value: result.primaryKeyword || '(none extracted)', observedAt },
      ],
      raw: result,
      category: 'seo',
      source: {
        name: 'On-page SEO checks',
        homepage: 'https://developers.google.com/search/docs/fundamentals/seo-starter-guide',
        citationUrl: 'https://developers.google.com/search/docs/fundamentals/seo-starter-guide',
        licenseNote: 'In-process · Pure HTML inspection',
      },
      durationMs: Date.now() - start,
    };
  },
};
