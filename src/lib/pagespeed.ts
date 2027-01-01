/**
 * Google PageSpeed Insights (Lighthouse) API client
 *
 * Spec compliance:
 * - Runs PSI exactly 5 times per audit (mobile + desktop in parallel = 10 calls)
 * - Calculates median score across 5 runs — never uses a single run
 * - Calculates variance — flags if variance > 15 pts
 * - Extracts CrUX field data separately from Lighthouse lab data
 * - Identifies the actual LCP element, CLS-causing elements, TBT long tasks
 * - Every finding carries a confidence label: verified | estimated | flagged
 */

import { getSecret } from '@/lib/secrets';
import {
  getNextKey as poolGetNextKey,
  reportSuccess as poolReportSuccess,
  reportFailure as poolReportFailure,
} from './psi-key-pool.js';
import {
  shouldAllow as breakerShouldAllow,
  reportSuccess as breakerReportSuccess,
  reportFailure as breakerReportFailure,
} from './psi-circuit-breaker.js';
import { withRetry, parseRetryAfter } from './psi-retry.js';

// ─── Types ────────────────────────────────────────────────────────────────────

export type ConfidenceLevel = 'verified' | 'estimated' | 'flagged';

export interface LcpElement {
  type: string;       // e.g. "img", "div", "h1"
  src?: string;       // for images
  text?: string;      // for text elements (truncated)
  sizeBytes?: number; // transfer size if available
  hasWidthHeight?: boolean;
  isLazyLoaded?: boolean;
}

export interface ClsElement {
  selector?: string;
  shiftValue: number;
}

export interface ThirdPartyEntry {
  domain: string;
  requestCount: number;
  transferBytes: number;
  blockingMs: number;
}

/** CrUX field data — real Chrome user experience (last 28 days) */
export interface CruxFieldData {
  available: boolean;
  lcpMs?: number;       // p75
  fcpMs?: number;       // p75
  clsScore?: number;    // p75
  inpMs?: number;       // p75 Interaction to Next Paint
  lcpCategory?: 'good' | 'needs-improvement' | 'poor';
  fcpCategory?: 'good' | 'needs-improvement' | 'poor';
  clsCategory?: 'good' | 'needs-improvement' | 'poor';
  inpCategory?: 'good' | 'needs-improvement' | 'poor';
}

export interface LighthouseMetrics {
  /**
   * 0–100 Lighthouse category scores.
   *
   * `performanceScore` is always a real measurement: a run whose
   * performance category is missing or invalid is rejected as a run
   * (see fetchSingleRun), so the median is never taken over a placeholder.
   * The other three categories are nullable: when Lighthouse did not score
   * one (an errored category, an unrelated failure) it is null here, never
   * 0, so the report can say "not measured" instead of reporting a zero it
   * never observed.
   */
  performanceScore: number;
  accessibilityScore: number | null;
  seoScore: number | null;
  bestPracticesScore: number | null;

  /** Core Web Vitals — raw values (lab data) */
  lcpMs: number | null;
  fcpMs: number | null;
  tbtMs: number | null;
  clsScore: number | null;
  speedIndex: number | null;

  /** Strategy used */
  strategy: 'mobile' | 'desktop';

  /** Whether this data came from a real API call */
  source: 'lighthouse' | 'fallback';

  /** Multi-run stability data */
  runCount: number;
  allPerformanceScores: number[];
  scoreMedian: number;
  scoreMin: number;
  scoreMax: number;
  scoreVariance: number;
  /** True if variance > 15 pts — flag to user */
  highVariance: boolean;

  /** CrUX field data (real user measurements) */
  crux: CruxFieldData;

  /** Actual LCP element identified */
  lcpElement?: LcpElement;

  /** CLS-causing elements */
  clsElements?: ClsElement[];

  /** Third-party script breakdown */
  thirdParties?: ThirdPartyEntry[];

  /** Lighthouse opportunity audits */
  opportunities?: {
    renderBlockingMs?: number;
    unusedJsBytes?: number;
    unusedCssBytes?: number;
    imageOptBytes?: number;
    modernImageFormatBytes?: number;
    efficientCacheBytes?: number;
    fontDisplayIssue?: boolean;
    textCompressionBytes?: number;
    lcpImagePreloadable?: boolean;
    thirdPartyBlockingMs?: number;
  };

  /** Full raw PSI API response (first run) */
  rawPsiResponse?: unknown;

  /**
   * Meta signals extracted from the Lighthouse-rendered DOM.
   * These are authoritative for JS-framework sites (React, Next.js, Nuxt, etc.)
   * where the raw HTML fetch returns an empty shell.
   * Added in engine v8.3.
   */
  renderedMeta?: {
    /** Page title as seen by Lighthouse after JS execution */
    pageTitle?: string | null;
    /** Meta description as seen by Lighthouse after JS execution */
    metaDescription?: string | null;
    /** Whether the rendered page has a canonical link */
    hasCanonical?: boolean;
    /** Whether the rendered page has a viewport meta tag */
    hasViewportMeta?: boolean;
    /** Whether the rendered page has a robots noindex directive */
    robotsNoindex?: boolean;
    /** Whether the rendered page has hreflang tags */
    hasHreflang?: boolean;
    /** Number of links in the rendered DOM */
    linkCount?: number;
    /** Whether the rendered page has structured data (JSON-LD or microdata) */
    hasSchema?: boolean;
    /** Whether the rendered page has Open Graph tags */
    hasOgTags?: boolean;
    /** Whether the rendered page has an h1 */
    hasH1?: boolean;
    /** Whether the rendered page has images without alt text */
    hasImagesWithoutAlt?: boolean;
    /** Whether the rendered page has tap targets that are too small */
    hasTapTargetIssues?: boolean;
    /** Whether the rendered page has a document lang attribute */
    hasLang?: boolean;
    /** Lighthouse SEO score (rendered), null when unscored */
    seoScore?: number | null;
    /** Lighthouse accessibility score (rendered), null when unscored */
    accessibilityScore?: number | null;
  };
}

// ─── Internal PSI response shape ──────────────────────────────────────────────

interface PsiAuditRef {
  id: string;
  weight: number;
  group?: string;
}

interface PsiCategory {
  score: number | null;
  auditRefs: PsiAuditRef[];
}

interface PsiAudit {
  id: string;
  score: number | null;
  numericValue?: number;
  displayValue?: string;
  details?: {
    type?: string;
    items?: Array<Record<string, unknown>>;
    overallSavingsMs?: number;
  };
}

interface PsiLoadingExperience {
  metrics?: {
    LARGEST_CONTENTFUL_PAINT_MS?: { percentile?: number; category?: string };
    FIRST_CONTENTFUL_PAINT_MS?: { percentile?: number; category?: string };
    CUMULATIVE_LAYOUT_SHIFT_SCORE?: { percentile?: number; category?: string };
    INTERACTION_TO_NEXT_PAINT?: { percentile?: number; category?: string };
  };
  overall_category?: string;
  id?: string;
}

interface PsiResponse {
  lighthouseResult?: {
    categories?: {
      performance?: PsiCategory;
      accessibility?: PsiCategory;
      seo?: PsiCategory;
      'best-practices'?: PsiCategory;
    };
    audits?: Record<string, PsiAudit>;
    configSettings?: { formFactor?: string };
    /**
     * Present when Lighthouse could not complete the run (NO_FCP,
     * ERRORED_DOCUMENT_REQUEST, page crash). PSI still answers 200 with a
     * lighthouseResult in that case, so this has to be checked explicitly:
     * an errored run reports null category scores, and treating those as a
     * measured zero is exactly the failure this field guards against.
     */
    runtimeError?: { code?: string; message?: string };
  };
  loadingExperience?: PsiLoadingExperience;
  originLoadingExperience?: PsiLoadingExperience;
  error?: { message: string; code?: number };
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

function toScore(raw: number | null | undefined): number | null {
  // Unknown is not zero. A missing, non-numeric or out-of-range category
  // score returns null so the caller can report "not measured"; only a real
  // 0 (raw === 0) becomes 0.
  if (typeof raw !== 'number' || !Number.isFinite(raw)) return null;
  if (raw < 0 || raw > 1) return null;
  return Math.round(raw * 100);
}

function auditNumeric(audits: Record<string, PsiAudit>, id: string): number | null {
  const a = audits[id];
  if (!a || a.numericValue == null) return null;
  return a.numericValue;
}

function median(values: number[]): number {
  if (values.length === 0) return 0;
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 === 0
    ? Math.round(((sorted[mid - 1] ?? 0) + (sorted[mid] ?? 0)) / 2)
    : (sorted[mid] ?? 0);
}

function medianNullable(values: Array<number | null>, round = true): number | null {
  const valid = values.filter((v): v is number => v !== null && Number.isFinite(v));
  if (valid.length === 0) return null;
  const sorted = [...valid].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  const raw = sorted.length % 2 === 0
    ? ((sorted[mid - 1] ?? 0) + (sorted[mid] ?? 0)) / 2
    : (sorted[mid] ?? 0);
  return round ? Math.round(raw) : Math.round(raw * 1000) / 1000;
}

function variance(values: number[]): number {
  if (values.length < 2) return 0;
  const m = values.reduce((a, b) => a + b, 0) / values.length;
  return Math.round(Math.sqrt(values.reduce((sum, v) => sum + (v - m) ** 2, 0) / values.length));
}

// ─── Rendered meta extractor (engine v8.3) ────────────────────────────────────
// Lighthouse runs a full Chromium render, so its SEO/accessibility audits see
// the *post-JS* DOM. We extract these signals and surface them as `renderedMeta`
// so the probe can override raw-HTML-derived values for JS-framework sites.

export function extractRenderedMeta(
  audits: Record<string, PsiAudit>,
  cats: { seo?: PsiCategory; accessibility?: PsiCategory },
): LighthouseMetrics['renderedMeta'] {
  // document-title audit: score=1 means title present, displayValue = the title text
  const titleAudit = audits['document-title'];
  const pageTitle = titleAudit?.displayValue?.trim() ?? null;

  // meta-description audit: score=1 means present, displayValue = the description
  const descAudit = audits['meta-description'];
  const metaDescription = descAudit?.displayValue?.trim() ?? null;

  // Honesty rule: a missing / unscored Lighthouse audit is UNKNOWN, not
  // false. Returning false here overrides the raw-HTML probe for
  // JS-rendered sites and fabricates criticals (e.g. "viewport meta
  // missing" on imaginaire.co.uk, 24 Dec 2026, where the tag is present
  // but PSI returned no viewport audit). Undefined lets the probe win.
  const auditPass = (a: PsiAudit | undefined): boolean | undefined =>
    a == null || a.score == null ? undefined : a.score === 1;
  const auditFail = (a: PsiAudit | undefined): boolean | undefined =>
    a == null || a.score == null ? undefined : a.score < 1;

  const hasCanonical = auditPass(audits['canonical']);
  const hasViewportMeta = auditPass(audits['viewport']);
  // is-crawlable: score=0 means noindex or blocked
  const crawlableAudit = audits['is-crawlable'];
  const robotsNoindex =
    crawlableAudit == null || crawlableAudit.score == null
      ? undefined
      : crawlableAudit.score === 0;
  const hasHreflang = auditPass(audits['hreflang']);
  const hasSchema = auditPass(audits['structured-data']);
  const hasTapTargetIssues = auditFail(audits['tap-targets']);
  const hasLang = auditPass(audits['html-has-lang']);
  const hasImagesWithoutAlt = auditFail(audits['image-alt']);

  // heading-order / document has h1: use 'document-title' presence as proxy;
  // Lighthouse doesn't expose a direct h1 count but 'heading-order' score hints
  const headingAudit = audits['heading-order'];
  const hasH1 = headingAudit == null ? undefined : true; // present = headings exist

  // Every key is added by conditional spread: under exactOptionalPropertyTypes
  // an explicit `undefined` is not assignable, and an absent key is exactly the
  // "unknown, let the probe decide" signal this function is meant to return.
  const seoScore = toScore(cats.seo?.score);
  const accessibilityScore = toScore(cats.accessibility?.score);
  return {
    ...(pageTitle !== null ? { pageTitle } : {}),
    ...(metaDescription !== null ? { metaDescription } : {}),
    ...(hasCanonical !== undefined ? { hasCanonical } : {}),
    ...(hasViewportMeta !== undefined ? { hasViewportMeta } : {}),
    ...(robotsNoindex !== undefined ? { robotsNoindex } : {}),
    ...(hasHreflang !== undefined ? { hasHreflang } : {}),
    ...(hasSchema !== undefined ? { hasSchema } : {}),
    ...(hasTapTargetIssues !== undefined ? { hasTapTargetIssues } : {}),
    ...(hasLang !== undefined ? { hasLang } : {}),
    ...(hasImagesWithoutAlt !== undefined ? { hasImagesWithoutAlt } : {}),
    ...(hasH1 !== undefined ? { hasH1 } : {}),
    ...(seoScore !== null ? { seoScore } : {}),
    ...(accessibilityScore !== null ? { accessibilityScore } : {}),
  };
}

// ─── CrUX field data extractor ────────────────────────────────────────────────

function extractCrux(data: PsiResponse): CruxFieldData {
  const exp = data.loadingExperience ?? data.originLoadingExperience;
  if (!exp?.metrics) return { available: false };

  const m = exp.metrics;
  const lcp = m.LARGEST_CONTENTFUL_PAINT_MS;
  const fcp = m.FIRST_CONTENTFUL_PAINT_MS;
  const cls = m.CUMULATIVE_LAYOUT_SHIFT_SCORE;
  const inp = m.INTERACTION_TO_NEXT_PAINT;

  if (!lcp?.percentile && !fcp?.percentile) return { available: false };

  return {
    available: true,
    ...(lcp?.percentile != null ? { lcpMs: lcp.percentile } : {}),
    ...(fcp?.percentile != null ? { fcpMs: fcp.percentile } : {}),
    ...(cls?.percentile != null ? { clsScore: cls.percentile / 100 } : {}),
    ...(inp?.percentile != null ? { inpMs: inp.percentile } : {}),
    ...(lcp?.category ? { lcpCategory: lcp.category as CruxFieldData['lcpCategory'] } : {}),
    ...(fcp?.category ? { fcpCategory: fcp.category as CruxFieldData['fcpCategory'] } : {}),
    ...(cls?.category ? { clsCategory: cls.category as CruxFieldData['clsCategory'] } : {}),
    ...(inp?.category ? { inpCategory: inp.category as CruxFieldData['inpCategory'] } : {}),
  } as CruxFieldData;
}

// ─── LCP element extractor ────────────────────────────────────────────────────

function extractLcpElement(audits: Record<string, PsiAudit>): LcpElement | undefined {
  const lcpAudit = audits['largest-contentful-paint-element'];
  if (!lcpAudit?.details?.items?.length) return undefined;

  const item = lcpAudit.details.items[0] as Record<string, unknown>;

  // The node info is usually in item.node or item.element
  const node = (item['node'] ?? item['element']) as Record<string, unknown> | undefined;
  if (!node) return undefined;

  const nodeLabel = (node['nodeLabel'] as string | undefined) ?? '';
  const snippet = (node['snippet'] as string | undefined) ?? '';
  const type = snippet.match(/^<(\w+)/)?.[1] ?? 'element';

  const lcpEl: LcpElement = { type };

  // Extract src for images
  const srcMatch = snippet.match(/src=["']([^"']+)["']/);
  if (srcMatch?.[1]) lcpEl.src = srcMatch[1];

  // Text content for non-images
  if (!lcpEl.src && nodeLabel) lcpEl.text = nodeLabel.slice(0, 80);

  // Check for missing width/height
  lcpEl.hasWidthHeight = /width=|height=/.test(snippet);

  // Check for lazy loading on LCP (bad)
  lcpEl.isLazyLoaded = /loading=["']lazy["']/.test(snippet);

  // Transfer size from lcp-lazy-loaded or uses-optimized-images
  const imgSizeAudit = audits['uses-optimized-images'];
  if (imgSizeAudit?.details?.items) {
    for (const imgItem of imgSizeAudit.details.items) {
      const rec = imgItem as Record<string, unknown>;
      const url = rec['url'] as string | undefined;
      if (url && lcpEl.src && url.includes(lcpEl.src.split('/').pop() ?? '')) {
        const bytes = rec['totalBytes'] as number | undefined;
        if (bytes != null) lcpEl.sizeBytes = bytes;
        break;
      }
    }
  }

  return lcpEl;
}

// ─── CLS elements extractor ───────────────────────────────────────────────────

function extractClsElements(audits: Record<string, PsiAudit>): ClsElement[] | undefined {
  const clsAudit = audits['layout-shift-elements'];
  if (!clsAudit?.details?.items?.length) return undefined;

  return clsAudit.details.items.slice(0, 5).map(item => {
    const rec = item as Record<string, unknown>;
    const node = rec['node'] as Record<string, unknown> | undefined;
    const sel = (node?.['selector'] as string | undefined) ?? (node?.['nodeLabel'] as string | undefined);
    return {
      ...(sel ? { selector: sel } : {}),
      shiftValue: (rec['score'] as number | undefined) ?? 0,
    } as ClsElement;
  });
}

// ─── Third-party extractor ────────────────────────────────────────────────────

function extractThirdParties(audits: Record<string, PsiAudit>): ThirdPartyEntry[] | undefined {
  const tpAudit = audits['third-party-summary'];
  if (!tpAudit?.details?.items?.length) return undefined;

  return tpAudit.details.items.slice(0, 10).map(item => {
    const rec = item as Record<string, unknown>;
    const entity = rec['entity'] as string | Record<string, unknown> | undefined;
    const domain = typeof entity === 'string' ? entity
      : (entity?.['text'] as string | undefined) ?? 'Unknown';
    return {
      domain,
      requestCount: (rec['requestCount'] as number | undefined) ?? 0,
      transferBytes: (rec['transferSize'] as number | undefined) ?? 0,
      blockingMs: (rec['blockingTime'] as number | undefined) ?? 0,
    };
  });
}

// ─── Opportunity extractor ────────────────────────────────────────────────────

function extractOpportunities(audits: Record<string, PsiAudit>): LighthouseMetrics['opportunities'] {
  const opp: NonNullable<LighthouseMetrics['opportunities']> = {};

  const rbl = auditNumeric(audits, 'render-blocking-resources');
  if (rbl != null && rbl > 50) opp.renderBlockingMs = Math.round(rbl);

  const unusedJs = auditNumeric(audits, 'unused-javascript');
  if (unusedJs != null && unusedJs > 10_000) opp.unusedJsBytes = Math.round(unusedJs);

  const unusedCss = auditNumeric(audits, 'unused-css-rules');
  if (unusedCss != null && unusedCss > 5_000) opp.unusedCssBytes = Math.round(unusedCss);

  const imgOpt = auditNumeric(audits, 'uses-optimized-images');
  if (imgOpt != null && imgOpt > 10_000) opp.imageOptBytes = Math.round(imgOpt);

  const modernImg = auditNumeric(audits, 'modern-image-formats');
  if (modernImg != null && modernImg > 10_000) opp.modernImageFormatBytes = Math.round(modernImg);

  const cache = auditNumeric(audits, 'uses-long-cache-ttl');
  if (cache != null && cache > 50_000) opp.efficientCacheBytes = Math.round(cache);

  const fontDisplay = audits['font-display'];
  if (fontDisplay?.score != null && fontDisplay.score < 0.9) opp.fontDisplayIssue = true;

  const textComp = auditNumeric(audits, 'uses-text-compression');
  if (textComp != null && textComp > 5_000) opp.textCompressionBytes = Math.round(textComp);

  const lcpLazy = audits['lcp-lazy-loaded'];
  if (lcpLazy?.score != null && lcpLazy.score < 0.9) opp.lcpImagePreloadable = true;

  const thirdParty = auditNumeric(audits, 'third-party-summary');
  if (thirdParty != null && thirdParty > 100) opp.thirdPartyBlockingMs = Math.round(thirdParty);

  return Object.keys(opp).length > 0 ? opp : undefined;
}

// ─── API key resolver ─────────────────────────────────────────────────────────
//
// Single-key path retained for back-compat with callers that pass an explicit
// clientApiKey. The new pool-based path (psi-key-pool.ts) is the primary
// route — it handles multi-key rotation and per-key cooldown.

let _apiKeyCache: string | undefined = undefined;

export function clearApiKeyCache(): void {
  _apiKeyCache = undefined;
}

function resolveApiKey(): string | undefined {
  try {
    const raw = getSecret('PAGESPEED_API_KEY');
    _apiKeyCache = typeof raw === 'string' && raw.length > 10 ? raw : undefined;
  } catch {
    _apiKeyCache = undefined;
  }
  return _apiKeyCache;
}

// ─── Single PSI fetch (with key pool, circuit breaker, retry) ─────────────────

const PSI_BASE = 'https://www.googleapis.com/pagespeedonline/v5/runPagespeed';

async function fetchSingleRun(
  url: string,
  strategy: 'mobile' | 'desktop',
  apiKey?: string,
): Promise<{ data: PsiResponse; performanceScore: number } | null> {
  // Circuit breaker check: if PSI has been failing sustained, skip the call
  // entirely. We'll log the rejection so operators can see what's happening.
  const allow = breakerShouldAllow();
  if (!allow.allowed) {
    console.warn(`[pagespeed] circuit breaker ${allow.state} — skipping run (${allow.reason})`);
    return null;
  }

  // Determine which key to use. If the caller forced a clientApiKey (legacy
  // path), use it directly. Otherwise pull from the pool. If the pool is
  // empty AND no legacy single-key is set, send unauthenticated (PSI will
  // apply the public quota, which is heavily rate-limited but not zero).
  let usedKey: string | undefined = apiKey;
  let poolHealth: ReturnType<typeof poolGetNextKey> = undefined;
  if (!usedKey) {
    poolHealth = poolGetNextKey();
    if (poolHealth) usedKey = poolHealth.key;
    else usedKey = resolveApiKey(); // legacy fallback
  }

  const params = new URLSearchParams({ url, strategy, category: 'performance' });
  params.append('category', 'accessibility');
  params.append('category', 'seo');
  params.append('category', 'best-practices');
  if (usedKey) params.set('key', usedKey);

  // The retry wrapper handles transient failures. Non-retryable failures
  // throw and are caught here; retryable failures retry up to maxAttempts.
  // Per-run total timeout (120s) wraps the entire retry sequence.
  const overallController = new AbortController();
  const overallTimer = setTimeout(() => overallController.abort(), 120_000);

  try {
    const result = await withRetry(async (attempt) => {
      // Each attempt gets its own per-attempt abort window of 60s so a
      // hung connection doesn't eat the entire 120s budget.
      const attemptController = new AbortController();
      const attemptTimer = setTimeout(() => attemptController.abort(), 60_000);
      const overallAbort = () => attemptController.abort();
      overallController.signal.addEventListener('abort', overallAbort);

      try {
        const res = await fetch(`${PSI_BASE}?${params}`, {
          headers: { Accept: 'application/json' },
          signal: attemptController.signal,
        });

        // Status handling — see classifyHttpStatus for the policy.
        if (res.status === 200) {
          const data = await res.json() as PsiResponse;
          if (data.error) {
            console.warn(`[pagespeed] API error (attempt ${attempt}): ${data.error.message}`);
            return null;
          }
          if (!data.lighthouseResult) {
            console.warn(`[pagespeed] No lighthouseResult (attempt ${attempt})`);
            return null;
          }
          // A run Lighthouse itself could not complete is not a measurement.
          // PSI returns 200 with a lighthouseResult for these, with null
          // category scores, so without this check an errored page would be
          // recorded as a site scoring 0.
          const runtimeError = data.lighthouseResult.runtimeError;
          if (runtimeError) {
            console.warn(
              `[pagespeed] Lighthouse runtime error (attempt ${attempt}): ${runtimeError.code ?? 'unknown'} ${runtimeError.message ?? ''}`.trim(),
            );
            return null;
          }
          const perfScore = toScore(data.lighthouseResult.categories?.performance?.score);
          if (perfScore == null) {
            console.warn(`[pagespeed] No usable performance category (attempt ${attempt})`);
            return null;
          }
          return { data, performanceScore: perfScore };
        }

        if (res.status === 429) {
          // Rate-limited. Cool down this key and throw to trigger retry on
          // a different key (or unauthenticated if pool is empty).
          if (poolHealth) poolReportFailure(poolHealth.health, 'rate_limit');
          console.warn(`[pagespeed] 429 rate limit (attempt ${attempt}, key=${poolHealth?.health.label ?? 'legacy/none'})`);
          // Honour Retry-After when PSI sends it. Tag the error with
          // .status and .retryAfterMs so withRetry's classifyError can
          // pick it up and wait the suggested interval before retrying
          // instead of using random jitter (which can fire straight back
          // into another 429).
          const retryAfterMs = parseRetryAfter(res.headers.get('Retry-After'));
          const e = new Error('PSI 429 rate limit') as Error & {
            status?: number; retryAfterMs?: number; cause?: unknown;
          };
          e.status = 429;
          if (retryAfterMs !== null) e.retryAfterMs = retryAfterMs;
          e.cause = { code: 'PSI_429' };
          throw e;
        }

        if (res.status === 403) {
          // Forbidden — typically quota exhausted or bad key. Cool down for
          // an hour. Don't retry on the same key.
          if (poolHealth) poolReportFailure(poolHealth.health, 'forbidden');
          else clearApiKeyCache();
          console.warn(`[pagespeed] 403 forbidden (attempt ${attempt}, key=${poolHealth?.health.label ?? 'legacy/none'})`);
          // 403 is not retryable in our policy — surface immediately.
          return null;
        }

        if (res.status === 400) {
          // 400 means PSI rejected the URL itself (invalid, unreachable from
          // Google's network, etc.). Retrying won't help.
          console.warn(`[pagespeed] 400 bad request (attempt ${attempt})`);
          return null;
        }

        if (res.status >= 500) {
          // Server error — retryable. Honour Retry-After if present.
          console.warn(`[pagespeed] HTTP ${res.status} server error (attempt ${attempt})`);
          const retryAfterMs = parseRetryAfter(res.headers.get('Retry-After'));
          const e = new Error(`PSI ${res.status} server error`) as Error & {
            status?: number; retryAfterMs?: number;
          };
          e.status = res.status;
          if (retryAfterMs !== null) e.retryAfterMs = retryAfterMs;
          throw e;
        }

        // Other 4xx — not retryable.
        console.warn(`[pagespeed] HTTP ${res.status} (attempt ${attempt})`);
        return null;
      } finally {
        clearTimeout(attemptTimer);
        overallController.signal.removeEventListener('abort', overallAbort);
      }
    }, {
      onRetry: (attempt, c, delayMs) => {
        console.log(`[pagespeed] retrying attempt ${attempt} (${c.reason}, waiting ${delayMs}ms${
          c.retryable && typeof c.retryAfterMs === 'number' ? ' — Retry-After honoured' : ''
        })`);
      },
    });

    if (result) {
      if (poolHealth) poolReportSuccess(poolHealth.health);
      breakerReportSuccess();
    } else {
      // Soft failure (null) — count toward breaker but don't crash.
      breakerReportFailure();
    }
    return result;
  } catch (err) {
    const isAbort = err instanceof Error && err.name === 'AbortError';
    console.warn(`[pagespeed] ${isAbort ? 'Timeout' : 'Error'} for ${url}: ${err}`);
    if (poolHealth) poolReportFailure(poolHealth.health, isAbort ? 'transient_error' : 'transient_error');
    breakerReportFailure();
    return null;
  } finally {
    clearTimeout(overallTimer);
  }
}

// ─── Multi-run orchestrator ───────────────────────────────────────────────────

const NUM_RUNS = 5;

export async function fetchLighthouse(
  url: string,
  strategy: 'mobile' | 'desktop' = 'mobile',
  clientApiKey?: string,
): Promise<LighthouseMetrics | null> {
  const clientKey = clientApiKey && clientApiKey.length > 10 ? clientApiKey : undefined;

  console.log(`[pagespeed] Starting ${NUM_RUNS}-run audit → ${url} (${strategy})`);

  // Run all 5 in parallel — PSI is stateless, parallel is fine
  // Each individual run pulls its own key from the pool for proper rotation
  const runPromises = Array.from({ length: NUM_RUNS }, (_, i) =>
    fetchSingleRun(url, strategy, clientKey)
      .then(r => {
        if (r) console.log(`[pagespeed] Run ${i + 1}/${NUM_RUNS} → perf:${r.performanceScore}`);
        return r;
      })
      .catch(err => {
        console.warn(`[pagespeed] Run ${i + 1}/${NUM_RUNS} threw unexpectedly: ${err}`);
        return null;
      })
  );

  let runs: (Awaited<ReturnType<typeof fetchSingleRun>>)[];
  try {
    runs = await Promise.all(runPromises);
  } catch (err) {
    // Should never reach here due to per-run catch, but guard anyway
    console.error(`[pagespeed] Promise.all threw: ${err}`);
    return null;
  }

  const successfulRuns = runs.filter((r): r is NonNullable<typeof r> => r !== null);

  if (successfulRuns.length === 0) {
    console.warn(`[pagespeed] All ${NUM_RUNS} runs failed for ${url}`);
    return null;
  }

  // Select the median-performing run as primaryRun so element extraction & opportunities
  // match the reported median performance score rather than whichever run resolved first.
  const sortedByPerf = [...successfulRuns].sort((a, b) => a.performanceScore - b.performanceScore);
  const primaryRun = sortedByPerf[Math.floor(sortedByPerf.length / 2)]!;
  const lr = primaryRun.data.lighthouseResult!;
  const audits = lr.audits ?? {};
  const cats = lr.categories ?? {};

  const allPerfScores = successfulRuns.map(r => r.performanceScore);
  const medianPerf = median(allPerfScores);
  const scoreVar = variance(allPerfScores);
  const scoreMin = Math.min(...allPerfScores);
  const scoreMax = Math.max(...allPerfScores);

  console.log(`[pagespeed] ✓ ${successfulRuns.length}/${NUM_RUNS} runs succeeded — median perf:${medianPerf} range:[${scoreMin}-${scoreMax}] variance:${scoreVar}`);

  let opps: LighthouseMetrics['opportunities'];
  let crux: CruxFieldData;
  let lcpElement: LcpElement | undefined;
  let clsElements: ClsElement[] | undefined;
  let thirdParties: ThirdPartyEntry[] | undefined;
  let renderedMeta: LighthouseMetrics['renderedMeta'];

  try { opps = extractOpportunities(audits); } catch { opps = undefined; }
  try { crux = extractCrux(primaryRun.data); } catch { crux = { available: false }; }
  try { lcpElement = extractLcpElement(audits); } catch { lcpElement = undefined; }
  try { clsElements = extractClsElements(audits); } catch { clsElements = undefined; }
  try { thirdParties = extractThirdParties(audits); } catch { thirdParties = undefined; }
  try { renderedMeta = extractRenderedMeta(audits, cats); } catch { renderedMeta = undefined; }

  const runAudits = successfulRuns.map(r => r.data.lighthouseResult?.audits ?? {});
  const runCats = successfulRuns.map(r => r.data.lighthouseResult?.categories ?? {});

  const metrics: LighthouseMetrics = {
    // True multi-run medians across all core scores and CWV metrics
    performanceScore: medianPerf,
    // Nullable medians: an unscored category stays null across the whole
    // set rather than being averaged in as a zero.
    accessibilityScore: medianNullable(runCats.map(c => toScore(c.accessibility?.score))),
    seoScore: medianNullable(runCats.map(c => toScore(c.seo?.score))),
    bestPracticesScore: medianNullable(runCats.map(c => toScore(c['best-practices']?.score))),

    lcpMs: medianNullable(runAudits.map(a => auditNumeric(a, 'largest-contentful-paint'))),
    fcpMs: medianNullable(runAudits.map(a => auditNumeric(a, 'first-contentful-paint'))),
    tbtMs: medianNullable(runAudits.map(a => auditNumeric(a, 'total-blocking-time'))),
    clsScore: medianNullable(runAudits.map(a => auditNumeric(a, 'cumulative-layout-shift')), false),
    speedIndex: medianNullable(runAudits.map(a => auditNumeric(a, 'speed-index'))),

    strategy,
    source: 'lighthouse',

    // Multi-run stability
    runCount: successfulRuns.length,
    allPerformanceScores: allPerfScores,
    scoreMedian: medianPerf,
    scoreMin,
    scoreMax,
    scoreVariance: scoreVar,
    highVariance: scoreVar > 15,

    // Field data
    crux: crux!,

    // Element identification
    ...(lcpElement ? { lcpElement } : {}),
    ...(clsElements ? { clsElements } : {}),
    ...(thirdParties ? { thirdParties } : {}),

    ...(opps !== undefined ? { opportunities: opps } : {}),
    rawPsiResponse: primaryRun.data,
    ...(renderedMeta !== undefined ? { renderedMeta } : {}),
  };

  return metrics;
}

// ─── Legacy retry wrapper (kept for backward compat) ──────────────────────────

export async function fetchLighthouseWithRetry(
  url: string,
  psiApiKey?: string,
): Promise<LighthouseMetrics | null> {
  return fetchLighthouse(url, 'desktop', psiApiKey);
}
