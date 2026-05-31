/**
 * Provider: Schema.org JSON-LD validation
 * ──────────────────────────────────────
 * Wraps the pure schema-validator.ts module so the orchestrator can run it
 * alongside the other 9 providers. Mirrors content-seo-provider.ts in shape
 * — it operates entirely on the rawHtml the probe already captured, makes
 * no network calls, and returns null when html is unavailable.
 *
 * Honesty contract:
 *   - When rawHtml is missing or trivially short, we return null. We never
 *     report "no JSON-LD found" without having actually inspected the page.
 *   - Unknown @types emit an "unknown-type" finding (Info severity), not a
 *     pass or fail — we want the user to know we observed the type but
 *     didn't validate it against our hard-coded rules.
 *   - Required-property rules trace to specific Google Rich Results doc
 *     pages, cited in the signal `detail` field.
 */
import type { Provider, ProviderResult } from './types.js';
import type { AuditSignal, RealProbeData } from '../ai-engine.js';
import {
  validateSchema,
  schemaSignals,
  type SchemaSignalPayload,
  SUPPORTED_SCHEMA_TYPES,
} from './schema-validator.js';

function toSignal(p: SchemaSignalPayload): AuditSignal {
  // Map our internal 'Info' severity (used for transparency-only signals
  // like "we observed these types but didn't validate them") onto the
  // engine's canonical Severity union, which only knows Critical/Medium/
  // Low/Pass. 'Info' becomes 'Low' at the boundary so dashboards that
  // group by severity render it in the lowest-noise bucket — combined
  // with scoreDeduction:0 it can never penalise the score.
  const engineSeverity: AuditSignal['severity'] =
    p.severity === 'Info' ? 'Low' : p.severity;
  return {
    id: p.id,
    category: 'seo',
    title: p.title,
    description: p.description,
    severity: engineSeverity,
    impact: p.severity === 'Critical' ? 'High' : p.severity === 'Medium' ? 'Medium' : 'Low',
    detail: p.detail,
    fixTime: p.fixTime,
    scoreDeduction: p.scoreDeduction,
    confidence: 'verified',
    confidenceLabel: 'VERIFIED',
    confidenceReason: 'Computed from JSON-LD blocks in the rendered HTML.',
    impactScore: p.impactScore,
    effortScore: p.effortScore,
    priorityScore: (p.impactScore * 3 + (10 - p.effortScore) * 2) / 5,
    sourceUrl: 'https://developers.google.com/search/docs/appearance/structured-data/intro-structured-data',
    sourceLabel: 'Schema.org / Google Rich Results',
  };
}

export const schemaValidatorProvider: Provider = {
  id: 'schema-validator',
  name: 'Schema.org JSON-LD validation',
  defaultTimeoutMs: 2_000, // pure regex + JSON.parse — milliseconds in practice

  async run(_url: string, probe: RealProbeData | undefined): Promise<ProviderResult | null> {
    const start = Date.now();
    const observedAt = new Date().toISOString();
    const extProbe = probe as (RealProbeData & { rawHtml?: string }) | undefined;
    const html = extProbe?.rawHtml ?? '';

    // Honest null: if we don't have HTML, we have nothing to validate.
    // Do NOT emit a "no JSON-LD found" signal in that case — that would
    // imply we looked when we didn't.
    if (!html || html.length < 100) return null;

    let result;
    try {
      result = validateSchema(html);
    } catch {
      return null;
    }

    const signals: AuditSignal[] = schemaSignals(result).map(toSignal);

    return {
      signals,
      facts: [
        { label: 'JSON-LD blocks found', value: result.blocks.length, observedAt },
        { label: 'Blocks with parse errors', value: result.invalidJsonCount, observedAt },
        {
          label: 'Detected schema types',
          value: result.detectedTypes.length > 0 ? result.detectedTypes.join(', ') : '(none)',
          observedAt,
        },
        {
          // Honesty fact: list every @type we have hand-coded required-property
          // rules for. Pairs with the schema-unsupported-types signal so users
          // can see scope at a glance, not just by reading our methodology page.
          label: `Schema types validated (${SUPPORTED_SCHEMA_TYPES.length})`,
          value: SUPPORTED_SCHEMA_TYPES.join(', '),
          observedAt,
        },
        {
          label: 'Detected types not in our validation table',
          value: result.unsupportedTypes.length > 0 ? result.unsupportedTypes.join(', ') : '(none)',
          observedAt,
        },
        { label: 'Validation findings', value: result.findings.length, observedAt },
      ],
      raw: {
        blockCount: result.blocks.length,
        invalidJsonCount: result.invalidJsonCount,
        detectedTypes: result.detectedTypes,
        unsupportedTypes: result.unsupportedTypes,
        supportedTypes: SUPPORTED_SCHEMA_TYPES,
        findings: result.findings,
      },
      category: 'seo',
      source: {
        name: 'Schema.org / Google Rich Results',
        homepage: 'https://schema.org/',
        citationUrl: 'https://search.google.com/test/rich-results',
        licenseNote: `In-process · Validates ${SUPPORTED_SCHEMA_TYPES.length} schema types against Google Rich Results required-property rules`,
      },
      durationMs: Date.now() - start,
    };
  },
};
