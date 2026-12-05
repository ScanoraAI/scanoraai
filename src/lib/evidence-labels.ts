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


// ─────────────────────────────────────────────────────────────────────────────
// engineConfig — single source of truth for every repeated engine "fact"
// (v11 credibility hardening, 2026-06). Added here, in the existing truth
// anchor, so the source/signal math lives in exactly ONE module. Every page
// MUST import these instead of hardcoding counts/timings/prices/version.
//
// Contradictions this resolves: homepage "23 sources" vs /about "18-source
// engine"; signal counts 23/28/47+/60+; timing 30s–5min / 60s / 20s avg.
// GUARD: engineConfig.test.ts fails CI if banned literals reappear.
// ─────────────────────────────────────────────────────────────────────────────

/** Engine version — bump on every scoring change; mirror in CHANGELOG. */
export const ENGINE_VERSION = '6.0.0';

/** 18 signals = 15 verified sources (10 third-party + 5 in-house) + 3 probes. */
export const SIGNAL_COUNT = 18;
export const VERIFIED_SOURCE_COUNT = 15;
export const THIRD_PARTY_API_COUNT = 10;
export const IN_HOUSE_PARSER_COUNT = 5;
export const IN_PROCESS_PROBE_COUNT = 3;
/** The "60+ checks" claim. */
export const CHECK_COUNT_MIN = 60;

/**
 * Core Web Vitals — canonical metric set. Google replaced FID with INP in
 * March 2024, so FID must never appear. Use this list everywhere CWV are named.
 */
export const CORE_WEB_VITALS = ['LCP', 'INP', 'CLS', 'FCP', 'TTFB'] as const;
export type CoreWebVital = (typeof CORE_WEB_VITALS)[number];

/** One canonical timing statement — use verbatim wherever timing is stated. */
export const AUDIT_TIMING = {
  simpleSeconds: 30,
  complexMaxMinutes: 5,
  phrase: 'Simple sites in ~30 seconds; complex or large sites up to 5 minutes.',
} as const;

/**
 * PSI comparison honesty (§3.5). Until the 50-site benchmark harness proves a
 * tighter bound, describe real variance drivers instead of asserting "±5".
 */
export const PSI_COMPARISON = {
  medianRuns: 5,
  keyPoolSize: 4,
  variancePhrase:
    'We report the median of 5 Lighthouse runs. Scores can differ from a single PageSpeed Insights run due to device profile, CrUX field-data availability, and run-to-run variance.',
} as const;

/** Pricing — single source of truth. */
export const PRICING = {
  freeAudit: { price: 0, label: 'Free', note: 'forever' },
  proFixPdf: { price: 9, priceINR: 699, currency: 'USD', label: '$9', labelINR: '₹699', note: 'one-time' },
  weeklyAgencyShield: { price: 29, priceINR: 2499, currency: 'USD', label: '$29', labelINR: '₹2,499', note: 'monthly' },
  siteOptimization: { price: 499, currency: 'USD', label: '$499', note: 'one-time' },
  fullRebuild: { price: 1499, currency: 'USD', label: '$1,499', note: 'one-time' },
  growthPartner: { label: 'Custom', note: 'contact us' },
} as const;

export interface CartProduct {
  id: string;
  name: string;
  price: number;
  priceINR?: number;
  currency: string;
  priceId: string;
}

export const CART_PRODUCTS: Record<string, CartProduct> = {
  'pro-fix-pdf': {
    id: 'pro-fix-pdf',
    name: 'Full Fix Plan + White-Label PDF Export',
    price: 900,
    priceINR: 69900,
    currency: 'USD',
    priceId: 'price_pro_fix_pdf',
  },
  'weekly-agency-shield': {
    id: 'weekly-agency-shield',
    name: 'Weekly Score Shield + Agency White-Label Pass',
    price: 2900,
    priceINR: 249900,
    currency: 'USD',
    priceId: 'price_weekly_agency_shield',
  },
  'starter-rebuild': {
    id: 'starter-rebuild',
    name: 'Site Optimization',
    price: 49900,
    currency: 'USD',
    priceId: 'starter-rebuild',
  },
  'full-rebuild': {
    id: 'full-rebuild',
    name: 'Full Rebuild',
    price: 149900,
    currency: 'USD',
    priceId: 'full-rebuild',
  },
};

export const PRO_FIX_PDF_PRODUCT = CART_PRODUCTS['pro-fix-pdf'];
export const WEEKLY_AGENCY_SHIELD_PRODUCT = CART_PRODUCTS['weekly-agency-shield'];
export const STARTER_REBUILD_PRODUCT = CART_PRODUCTS['starter-rebuild'];
export const FULL_REBUILD_PRODUCT = CART_PRODUCTS['full-rebuild'];

/** Aggregate — convenient for JSON-LD / API responses. */
export const ENGINE_CONFIG = {
  version: ENGINE_VERSION,
  signalCount: SIGNAL_COUNT,
  verifiedSourceCount: VERIFIED_SOURCE_COUNT,
  thirdPartyApiCount: THIRD_PARTY_API_COUNT,
  inHouseParserCount: IN_HOUSE_PARSER_COUNT,
  inProcessProbeCount: IN_PROCESS_PROBE_COUNT,
  checkCountMin: CHECK_COUNT_MIN,
  coreWebVitals: CORE_WEB_VITALS,
  timing: AUDIT_TIMING,
  psi: PSI_COMPARISON,
  pricing: PRICING,
  cartProducts: CART_PRODUCTS,
  sourceHeadline: SOURCE_COUNT_HEADLINE,
  sourceBreakdown: SOURCE_COUNT_BREAKDOWN,
} as const;
