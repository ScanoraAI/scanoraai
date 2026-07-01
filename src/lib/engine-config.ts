/**
 * Engine Configuration — Single Source of Truth
 *
 * EVERY repeated number across the site (source count, signal count,
 * timing, metric names, prices, engine version) MUST be imported from
 * this file. Never hardcode these values in pages or components.
 *
 * To update a number: change it HERE, and every surface updates
 * automatically. The grep acceptance test (Phase 0) verifies zero
 * stray literals remain.
 *
 * Canonical source-count math (verified against src/lib/providers/):
 *
 *   18 audit signals total
 *   ├─ 15 verified data sources
 *   │   ├─ 10 third-party APIs
 *   │   └─  5 in-house parsers
 *   └─  3 in-process probes
 */

export const engineConfig = {
  /** Current engine version — update on every release. */
  version: '11.0',

  // ─── Source & Signal Counts ─────────────────────────────────────────
  /** Total audit signals the engine emits per scan. */
  signalCount: 18,
  /** Independently verifiable data sources (third-party + in-house). */
  verifiedDataSources: 15,
  /** Third-party APIs called per scan. */
  thirdPartyAPIs: 10,
  /** In-house parsers that run per scan. */
  inHouseParsers: 5,
  /** In-process probes (JS-shell, rendered-meta, TLS cert). */
  inProcessProbes: 3,
  /** Issue categories the engine can detect. */
  issueCategoryCount: 60,

  // ─── Source List (canonical order) ──────────────────────────────────
  /** Full list of all audit signal sources. Keep in sync with providers/. */
  sourceList: [
    // Third-party APIs (10)
    'Google PageSpeed Insights / Lighthouse',
    'axe-core (WCAG 2.1 AA)',
    'SSL Labs',
    'Mozilla Observatory',
    'Google Safe Browsing',
    'W3C Validator',
    'Website Carbon',
    'Wappalyzer',
    'DNS health (DoH)',
    'Wayback Machine',
    // In-house parsers (5)
    'Content-SEO parser',
    'Schema.org JSON-LD validator',
    'Robots / Sitemap parser',
    'Image weight & format auditor',
    'Internal link-graph + orphan detector',
    // In-process probes (3)
    'JS-shell detector',
    'Rendered-meta extractor',
    'TLS cert-chain inspector',
  ] as const,

  /** Named sources shown in the trust strip (top 5 by brand recognition). */
  trustStripSources: ['PSI', 'axe-core', 'SSL Labs', 'CrUX', 'Wappalyzer'] as const,

  // ─── Core Web Vitals ───────────────────────────────────────────────
  /** Canonical CWV metric list. INP replaced FID in Sept 2024. */
  coreWebVitals: ['LCP', 'CLS', 'INP', 'FCP', 'TTFB'] as const,

  // ─── Audit Timing ──────────────────────────────────────────────────
  auditTiming: {
    /** Human-readable typical time for simple sites. */
    typical: '30 seconds',
    /** Seconds integer for structured data. */
    typicalSeconds: 30,
    /** Human-readable maximum for complex/large sites. */
    maximum: '5 minutes',
    /** Seconds integer for maximum. */
    maximumSeconds: 300,
  },

  // ─── Pricing ───────────────────────────────────────────────────────
  prices: {
    singleReport: 19,
    agencyPlan: 99,
    siteOptimization: 499,
    fullRebuild: 1499,
  },
} as const;

/**
 * Derived helpers — use these in JSX templates.
 */

/** e.g. "PSI · axe-core · SSL Labs · CrUX · Wappalyzer · 13 more" */
export const SOURCE_TRUST_STRIP = `${engineConfig.trustStripSources.join(' · ')} · ${engineConfig.signalCount - engineConfig.trustStripSources.length} more`;

/** e.g. "18-source engine" */
export const SOURCE_ENGINE_LABEL = `${engineConfig.signalCount}-source engine`;

/** e.g. "18 audit signals checked" */
export const SIGNAL_COUNT_LABEL = `${engineConfig.signalCount} audit signals checked`;

/** e.g. "60+ issue categories" */
export const ISSUE_CATEGORY_LABEL = `${engineConfig.issueCategoryCount}+ issue categories`;

/** CWV string for display: "LCP · CLS · INP · FCP · TTFB" */
export const CWV_DISPLAY = engineConfig.coreWebVitals.join(' · ');

/** CWV string for inline: "LCP, CLS, INP, FCP, TTFB" */
export const CWV_INLINE = engineConfig.coreWebVitals.join(', ');
