/**
 * GET /.well-known/audit-methodology.json
 *
 * Machine-readable counterpart to /methodology. Publishes the canonical
 * engine version, signal inventory, scoring weights, and data-source list
 * so third parties can verify our claims programmatically.
 *
 * The payload is intentionally stable — field names and the signals array
 * are versioned. Consumers should key off `engine.version` to detect changes.
 */
import type { Request, Response } from 'express';
import {
  SIGNAL_SOURCES,
  SIGNAL_COUNT,
  VERIFIED_SOURCE_COUNT,
  THIRD_PARTY_API_COUNT,
  IN_HOUSE_PARSER_COUNT,
  IN_PROCESS_PROBE_COUNT,
  SUPPLEMENTARY_CHECK_COUNT,
} from '../../../../lib/signal-registry.js';

/**
 * The signal inventory published here is generated from the same registry
 * the site copy imports (src/lib/signal-registry.ts), so the public JSON,
 * /methodology and every component can never disagree about the count.
 */
const METHODOLOGY = {
  $schema: 'https://scanoraai.com/.well-known/audit-methodology.json',
  engine: {
    version: 'v10.0',
    releaseDate: '2026-06',
    description:
      `ScanoraAI audit engine — ${SIGNAL_COUNT} counted signals from ${VERIFIED_SOURCE_COUNT} verified data sources (${THIRD_PARTY_API_COUNT} third-party APIs + ${IN_HOUSE_PARSER_COUNT} in-house parsers + ${IN_PROCESS_PROBE_COUNT} in-process probes), plus ${SUPPLEMENTARY_CHECK_COUNT} supplementary checks that report inside those signals without being counted. 5-run PSI median, AI-ranked fix list.`,
  },
  signalInventory: {
    total: SIGNAL_COUNT,
    breakdown: {
      externalProviders: THIRD_PARTY_API_COUNT,
      inHouseParsers: IN_HOUSE_PARSER_COUNT,
      inProcessProbes: IN_PROCESS_PROBE_COUNT,
    },
    verifiedDataSources: VERIFIED_SOURCE_COUNT,
    additionalProbes: SUPPLEMENTARY_CHECK_COUNT,
    checksRunPerScan: SIGNAL_COUNT + SUPPLEMENTARY_CHECK_COUNT,
    note:
      `${SIGNAL_COUNT} = ${THIRD_PARTY_API_COUNT} third-party APIs (PSI/Lighthouse, CrUX, Mozilla Observatory, SSL Labs, Safe Browsing, W3C Validator, Website Carbon, Wappalyzer, axe-core, Wayback Machine) + ${IN_HOUSE_PARSER_COUNT} in-house parsers (content-SEO, schema validator, robots/sitemap, image audit, internal-link graph) + ${IN_PROCESS_PROBE_COUNT} in-process probes (JS-shell detection, rendered-meta extraction, TLS certificate-chain inspection). The ${THIRD_PARTY_API_COUNT} external providers + ${IN_HOUSE_PARSER_COUNT} in-house parsers are the ${VERIFIED_SOURCE_COUNT} verified data sources. ${SUPPLEMENTARY_CHECK_COUNT} further security/quality probes (CDN detection, cookie security audit, broken link sampling, exposed file detection, mixed content detection) also run on every scan and report findings, but fold into the signals they inform rather than counting toward the headline ${SIGNAL_COUNT} — they are listed below with counted=false.`,
  },
  dataSources: SIGNAL_SOURCES.map((s) => ({
    id: s.id,
    name: s.name,
    tier: s.tier,
    keyRequired: s.keyRequired,
    counted: s.counted,
    ...(s.id === 'psi' ? { runs: 5, strategy: 'median' } : {}),
    ...(s.note ? { note: s.note } : {}),
  })),
  scoring: {
    categories: [
      { id: 'performance', weight: 0.35, primarySource: 'psi' },
      { id: 'seo',         weight: 0.30, primarySource: 'psi+content-seo' },
      { id: 'ux',          weight: 0.20, primarySource: 'psi+axe-core' },
      { id: 'design',      weight: 0.15, primarySource: 'psi+mozilla-obs' },
    ],
    overallFormula: 'weighted_sum(category_scores, weights)',
    penaltyFormula: 'priority = penalty × severityMultiplier × confidenceBoost ÷ effortMultiplier',
    severityMultipliers: { critical: 1.5, medium: 1.0, low: 0.5 },
    confidenceBoosts:    { verified: 1.0, estimated: 0.85, inferred: 0.7 },
    effortMultipliers:   { quick: 0.8, medium: 1.0, hard: 1.3 },
    categoryFloor: 8,
    note: 'Penalties are additive within a category and capped at the category floor (8 points minimum per category).',
  },
  reliability: {
    psiRuns: 5,
    psiStrategy: 'median',
    keyPool: 4,
    circuitBreaker: true,
    backoff: 'exponential with jitter',
    psiFailureBehavior: 'continue with psiUnavailable=true — never fabricate a score',
  },
  aiExplanations: {
    primaryModel: 'gemini-2.5-flash-lite',
    fallbackModel: 'gpt-4o-mini',
    groundingCheck: true,
    groundingCheckDescription:
      'Explanation must reference at least one number or technology name from the input context. Generic explanations are discarded.',
    labeled: true,
    labelDescription: 'Every AI explanation carries aiGenerated=true and cites the model used.',
  },
  evidenceLabels: [
    { id: 'measured',    description: 'Directly measured from a live HTTP response or API call.' },
    { id: 'field',       description: 'Real-user data from CrUX (28-day Chrome opted-in window).' },
    { id: 'lab',         description: 'Synthetic lab data from Lighthouse (throttled CPU, simulated 4G).' },
    { id: 'observed',    description: 'Observed from static analysis of HTML/CSS/JS without execution.' },
    { id: 'inferred',    description: 'Inferred from indirect signals — not directly observable.' },
    { id: 'ai_explained', description: 'AI-generated explanation of a verified finding. Never a score.' },
    { id: 'unavailable', description: 'Provider returned null or timed out. Score not affected.' },
  ],
  knownLimitations: [
    'Lab data vs real-user experience: Lighthouse runs in a controlled environment. CrUX field data is shown alongside when available.',
    'Single-page scan: we audit the URL you provide. Internal pages may have different scores.',
    'Server location bias: probe runs from a single region. Lighthouse/CrUX run on Google infrastructure.',
    'Login-gated pages: we cannot audit pages behind authentication.',
    'Score variance: Lighthouse scores can vary ±5 points between runs. We run 5 and take the median.',
    'axe-core CSS limitation: colour-contrast violations not detected in jsdom. Lighthouse accessibility audit is the complement.',
    'SSL Labs cache: always uses fromCache=on&maxAge=24h. Cache miss returns null for this provider in the current audit.',
    'WP Stack Health scope: only reports on what is provably detectable from served HTML. Inactive/premium plugins not on wordpress.org will not appear.',
  ],
  links: {
    humanReadable: 'https://scanoraai.com/methodology',
    transparency:  'https://scanoraai.com/transparency',
    reliability:   'https://scanoraai.com/reliability',
    selfAudit:     'https://scanoraai.com/self-audit',
  },
  generatedAt: new Date().toISOString(),
};

export default function handler(_req: Request, res: Response): void {
  res
    .set('Content-Type', 'application/json; charset=utf-8')
    .set('Cache-Control', 'public, max-age=86400')
    .set('Access-Control-Allow-Origin', '*')
    .json({ ...METHODOLOGY, generatedAt: new Date().toISOString() });
}
