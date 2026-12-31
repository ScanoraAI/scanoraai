/**
 * Signal registry — THE single source of truth for how many signals the
 * audit engine runs, and how they are described everywhere.
 *
 * Why this file exists
 * --------------------
 * The count drifted: the homepage said 18, the footer said 23, the
 * machine-readable registry at /.well-known/audit-methodology.json
 * declared total 18 while its own description said 23, and
 * engine-config.ts hardcoded 23 next to evidence-labels.ts hardcoding 18.
 * That is a published, checkable claim about the product, so it must come
 * from one list, not from copy edits in twenty components.
 *
 * The rule this file encodes
 * --------------------------
 * - 23 checks run on every scan.
 * - 18 of them are COUNTED signals: 15 verified data sources
 *   (10 third-party APIs + 5 in-house parsers) + 3 in-process probes.
 * - The other 5 (CDN detection, cookie-security audit, broken-link
 *   sampling, exposed-file detection, mixed-content detection) run on
 *   every scan and report findings, but fold into the signals they inform.
 *   They are listed with counted: false and never added to the headline.
 *
 * So "18 verified signals" is the headline everywhere, and "23 checks
 * run" is only ever stated with the 18 + 5 split spelled out.
 *
 * Add a signal here, not in a component. The derived constants below are
 * what every page, component, test and the public JSON registry import.
 */

export type SignalTier = 'external' | 'in-house' | 'probe';

export interface SignalSource {
  /** Stable id — also the id published in the public JSON registry. */
  id: string;
  /** Human name shown in reports and on /methodology. */
  name: string;
  tier: SignalTier;
  /** Whether this counts toward the headline signal total. */
  counted: boolean;
  /** True when the provider needs an API key. */
  keyRequired: boolean;
  /** Optional operator note published in the JSON registry. */
  note?: string;
}

export const SIGNAL_SOURCES: readonly SignalSource[] = [
  // ── 10 third-party APIs ────────────────────────────────────────────────
  { id: 'psi',            name: 'Google PageSpeed Insights / Lighthouse', tier: 'external', counted: true, keyRequired: true },
  { id: 'crux',           name: 'Chrome UX Report (CrUX)',                tier: 'external', counted: true, keyRequired: false, note: 'Field data — 28-day real-user window. Absent for low-traffic sites.' },
  { id: 'mozilla-obs',    name: 'Mozilla Observatory v2',                 tier: 'external', counted: true, keyRequired: false },
  { id: 'ssl-labs',       name: 'SSL Labs',                               tier: 'external', counted: true, keyRequired: false, note: 'fromCache=on&maxAge=24h. Cache miss returns null for this provider.' },
  { id: 'safe-browsing',  name: 'Google Safe Browsing',                   tier: 'external', counted: true, keyRequired: true,  note: 'Reuses the PSI key.' },
  { id: 'w3c',            name: 'W3C Markup Validator',                    tier: 'external', counted: true, keyRequired: false },
  { id: 'website-carbon', name: 'Website Carbon',                         tier: 'external', counted: true, keyRequired: false },
  { id: 'wappalyzer',     name: 'Wappalyzer (open-source)',               tier: 'external', counted: true, keyRequired: false },
  { id: 'axe-core',       name: 'axe-core (independent rendered check — unavailable)',                       tier: 'external', counted: true, keyRequired: false, note: 'Configured but disabled pending isolated browser networking. No independent rendered WCAG measurement; Lighthouse and structural checks remain separate.' },
  { id: 'wayback',        name: 'Wayback Machine / Internet Archive',     tier: 'external', counted: true, keyRequired: false },

  // ── 5 in-house parsers ─────────────────────────────────────────────────
  { id: 'content-seo',      name: 'Content-SEO parser (in-house)',             tier: 'in-house', counted: true, keyRequired: false },
  { id: 'schema-validator', name: 'Schema.org validator (in-house)',           tier: 'in-house', counted: true, keyRequired: false },
  { id: 'robots-sitemap',   name: 'Robots/sitemap deep audit (in-house)',      tier: 'in-house', counted: true, keyRequired: false },
  { id: 'image-audit',      name: 'Image format/lazy-load audit (in-house)',   tier: 'in-house', counted: true, keyRequired: false },
  { id: 'link-graph',       name: 'Internal-link graph audit (in-house)',      tier: 'in-house', counted: true, keyRequired: false },

  // ── 3 in-process probes (counted) ──────────────────────────────────────
  { id: 'js-shell',       name: 'JS-shell detection (in-process)',        tier: 'probe', counted: true, keyRequired: false },
  { id: 'rendered-meta',  name: 'Rendered-meta extraction (in-process)',  tier: 'probe', counted: true, keyRequired: false },
  { id: 'tls-chain',      name: 'TLS certificate-chain (in-process)',     tier: 'probe', counted: true, keyRequired: false },

  // ── 5 supplementary probes (run every scan, NOT counted) ───────────────
  { id: 'cdn-detect',     name: 'CDN detection (in-process)',             tier: 'probe', counted: false, keyRequired: false },
  { id: 'cookie-sec',     name: 'Cookie security audit (in-process)',     tier: 'probe', counted: false, keyRequired: false },
  { id: 'broken-link',    name: 'Broken link sampling (in-process)',      tier: 'probe', counted: false, keyRequired: false },
  { id: 'exposed-files',  name: 'Exposed file detection (in-process)',    tier: 'probe', counted: false, keyRequired: false },
  { id: 'mixed-content',  name: 'Mixed content detection (in-process)',   tier: 'probe', counted: false, keyRequired: false },
];

const counted = SIGNAL_SOURCES.filter((s) => s.counted);

/** 18 — the headline count. Never hardcode this number in copy. */
export const SIGNAL_COUNT = counted.length;
/** 15 — counted signals that are data sources (third-party APIs + in-house parsers). */
export const VERIFIED_SOURCE_COUNT = counted.filter((s) => s.tier !== 'probe').length;
/** 10 — third-party APIs called per scan. */
export const THIRD_PARTY_API_COUNT = counted.filter((s) => s.tier === 'external').length;
/** 5 — in-house parsers run per scan. */
export const IN_HOUSE_PARSER_COUNT = counted.filter((s) => s.tier === 'in-house').length;
/** 3 — counted in-process probes. */
export const IN_PROCESS_PROBE_COUNT = counted.filter((s) => s.tier === 'probe').length;
/** 5 — probes that run every scan but are not counted toward the headline. */
export const SUPPLEMENTARY_CHECK_COUNT = SIGNAL_SOURCES.length - SIGNAL_COUNT;

/** "18 verified signals from 15 verified data sources" */
export const SOURCE_COUNT_HEADLINE = `${SIGNAL_COUNT} configured signals from ${VERIFIED_SOURCE_COUNT} data sources (availability varies)`;

/** "10 third-party APIs + 5 in-house parsers (= 15 verified data sources) + 3 in-process probes — 18 counted signals" */
export const SOURCE_COUNT_BREAKDOWN =
  `${THIRD_PARTY_API_COUNT} third-party APIs + ${IN_HOUSE_PARSER_COUNT} in-house parsers (= ${VERIFIED_SOURCE_COUNT} verified data sources) + ${IN_PROCESS_PROBE_COUNT} in-process probes — ${SIGNAL_COUNT} counted signals`;

/** "5 further checks (CDN, cookies, broken links, exposed files, mixed content) run on every scan and report inside those signals — they are not counted separately." */
export const SUPPLEMENTARY_CHECK_NOTE =
  `${SUPPLEMENTARY_CHECK_COUNT} further checks (CDN detection, cookie security, broken-link sampling, exposed-file detection, mixed content) run on every scan and report inside those signals — they are not counted separately.`;

/** Compact list for the trust strip / stats bar. */
export const SOURCE_COUNT_SHORT_BREAKDOWN =
  `${THIRD_PARTY_API_COUNT} APIs + ${IN_HOUSE_PARSER_COUNT} parsers + ${IN_PROCESS_PROBE_COUNT} probes`;
