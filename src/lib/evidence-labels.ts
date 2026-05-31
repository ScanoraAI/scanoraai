/**
 * Evidence labels — the seven canonical confidence categories every
 * finding, score, and source claim in ScanoraAI must map to.
 *
 * Replaces ad-hoc phrases like "verified", "estimated", "AI-generated",
 * "never estimated" — those have known truthfulness problems flagged in
 * the v8.1 credibility review (2026-05-27).
 *
 * The label answers a single question: "How was this number produced?"
 *
 *   measured     Lab measurement we ran ourselves or fetched directly
 *                from a provider's measurement API (Lighthouse, axe-core
 *                rules, SSL Labs handshake, W3C parser). Reproducible.
 *
 *   field        Real-user data from a measurement service (CrUX origin
 *                summary, RUM aggregates). Sample-based, not synthetic.
 *
 *   lab          Synthetic/lab measurement under controlled conditions
 *                (Lighthouse simulated throttling). Reproducible but does
 *                not reflect real users.
 *
 *   observed     Direct parse of the page's bytes/headers/HTML/JSON-LD
 *                by our in-house parsers. Deterministic.
 *
 *   inferred     Derived from observed signals via published rules
 *                (e.g. "missing canonical tag" → indexability risk).
 *                Documented heuristics, not measurement.
 *
 *   ai_explained Generated text from an LLM that translates a measured
 *                or observed finding into prose. Never the source of a
 *                score — always cites a finding ID upstream.
 *
 *   unavailable  Provider failed, returned no data, or the signal does
 *                not apply (e.g. CrUX with insufficient traffic). Shown
 *                explicitly, never silently dropped.
 */

export type EvidenceLabel =
  | 'measured'
  | 'field'
  | 'lab'
  | 'observed'
  | 'inferred'
  | 'ai_explained'
  | 'unavailable';

export interface EvidenceLabelMeta {
  /** Short display name shown in chips and labels. */
  display: string;
  /** One-line tooltip / definition. */
  description: string;
  /** Hex color for the chip border/text. */
  color: string;
  /** Background tint hex (with alpha applied at render). */
  tint: string;
  /** Symbol — used as an inline glyph in dense layouts. */
  symbol: string;
}

export const EVIDENCE_LABELS: Record<EvidenceLabel, EvidenceLabelMeta> = {
  measured: {
    display: 'Measured',
    description: 'Lab measurement from a provider measurement API. Reproducible — re-run and compare.',
    color: '#10b981',
    tint: 'rgba(16,185,129,0.10)',
    symbol: '⊙',
  },
  field: {
    display: 'Field',
    description: 'Real-user data (CrUX, RUM). Sample-based — not synthetic.',
    color: '#22d3ee',
    tint: 'rgba(34,211,238,0.10)',
    symbol: '◈',
  },
  lab: {
    display: 'Lab',
    description: 'Synthetic measurement under controlled throttling. Reproducible; does not reflect real users.',
    color: '#818cf8',
    tint: 'rgba(129,140,248,0.10)',
    symbol: '▣',
  },
  observed: {
    display: 'Observed',
    description: 'Deterministic parse of page bytes, headers, HTML, or structured data by our in-house parsers.',
    color: '#a763f1',
    tint: 'rgba(167,99,241,0.10)',
    symbol: '◉',
  },
  inferred: {
    display: 'Inferred',
    description: 'Derived from observed signals via published rules. Documented heuristic, not measurement.',
    color: '#f59e0b',
    tint: 'rgba(245,158,11,0.10)',
    symbol: '↝',
  },
  ai_explained: {
    display: 'AI-explained',
    description: 'LLM-generated prose explaining a measured or observed finding. Never the source of a score.',
    color: '#a5b4fc',
    tint: 'rgba(165,180,252,0.10)',
    symbol: '✦',
  },
  unavailable: {
    display: 'Unavailable',
    description: 'Provider failed or signal does not apply. Shown explicitly, never silently dropped.',
    color: '#64748b',
    tint: 'rgba(100,116,139,0.10)',
    symbol: '∅',
  },
};

/**
 * Canonical phrases for the engine's signal/source counts.
 *
 * The engine emits 18 distinct audit signals, but they don't all come from
 * an external "data source" in the same sense — and the V-5 review
 * (2026-05-29) flagged the previous phrasing "18 evidence sources" as
 * sloppy. Three of the eighteen are in-process probes (JS-shell detection,
 * rendered-meta extraction, TLS certificate-chain inspection): things we
 * compute by inspecting the live page ourselves, not data fetched from a
 * third party or parsed from a downloaded artifact. Calling them "data
 * sources" overstates the independence of the evidence.
 *
 * Corrected breakdown (the math the methodology page now proves):
 *
 *   18 audit signals total
 *   ├─ 15 verified data sources (independent or parseable)
 *   │   ├─ 10 third-party APIs   (PSI/Lighthouse, axe-core, SSL Labs,
 *   │   │                          Mozilla Observatory, Safe Browsing,
 *   │   │                          W3C Validator, Website Carbon,
 *   │   │                          Wappalyzer, DNS health via DoH,
 *   │   │                          Wayback Machine)
 *   │   └─  5 in-house parsers   (content-SEO, schema.org JSON-LD,
 *   │                              robots/sitemap, image weight/format,
 *   │                              internal-link graph + orphan detector)
 *   └─  3 in-process probes      (JS-shell detection, rendered-meta
 *                                  extraction, TLS cert-chain inspection)
 *
 * `SOURCE_COUNT_HEADLINE` is the one phrase to use anywhere we make a
 * top-level claim about the engine. `SOURCE_COUNT_BREAKDOWN` spells the
 * math out for the methodology + transparency surfaces. Anything else
 * that shipped before this constant existed (marketing strings hard-coded
 * as "18 verified sources") stays as a brand shorthand — the reframe
 * lives where auditors land to verify the math.
 */
export const SOURCE_COUNT_HEADLINE =
  '18 audit signals from 15 verified data sources';
export const SOURCE_COUNT_BREAKDOWN =
  '10 third-party APIs + 5 in-house parsers (= 15 verified data sources), plus 3 in-process probes — 18 audit signals total';

/**
 * Legacy aliases — kept so callsites that imported the old names still
 * compile during the rolling reframe. New code should prefer
 * SOURCE_COUNT_HEADLINE / SOURCE_COUNT_BREAKDOWN.
 *
 * @deprecated Use SOURCE_COUNT_HEADLINE.
 */
export const SOURCE_COUNT_PHRASE = SOURCE_COUNT_BREAKDOWN;
/** @deprecated Use SOURCE_COUNT_HEADLINE. */
export const SOURCE_COUNT_SHORT = SOURCE_COUNT_HEADLINE;

/** Canonical phrase for accessibility scope. */
export const A11Y_SCOPE_PHRASE =
  'Automated WCAG 2.1 AA checks via axe-core. Manual review is still required for full accessibility conformance.';

/** Canonical phrase for ranking impact. */
export const RANKING_PHRASE =
  'Uses Google PageSpeed/Lighthouse diagnostics plus CrUX field data when available. Core Web Vitals and page experience can influence search performance — Lighthouse scores are diagnostic, not direct ranking signals.';

/** Canonical privacy statement. */
export const PRIVACY_PHRASE =
  'No account required for public scans. Shareable reports are retained for 90 days if you choose to create one. Raw provider payloads are stored only for verification and debugging, then deleted. We do not sell or share data.';

/** Helper: lookup with a safe default. */
export function getEvidenceMeta(label: EvidenceLabel): EvidenceLabelMeta {
  return EVIDENCE_LABELS[label] ?? EVIDENCE_LABELS.unavailable;
}
