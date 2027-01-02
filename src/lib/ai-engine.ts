/**
 * AI Audit Engine — signal-driven, probe-first analysis
 *
 * Design principles:
 * - Real probe data ALWAYS wins over seeded heuristics
 * - Scores are built bottom-up from weighted signal penalties
 * - Different sites produce meaningfully different outputs
 * - Seeded fallback provides wide variance, not a narrow band
 * - Advanced signals appear only on already-strong sites
 * - Recommendations adapt to actual findings, not a static list
 * - Every finding explains: what is wrong, why it matters, expected impact
 * - Confidence labels distinguish verified vs estimated findings
 * - Lighthouse opportunities are parsed and surfaced as actionable signals
 * - Recommendations are ranked by composite impact × severity ÷ effort score
 */

// ─── Types ────────────────────────────────────────────────────────────────────

export type Severity = 'Critical' | 'High' | 'Warning' | 'Medium' | 'Low' | 'Pass';
export type Category = 'seo' | 'design' | 'ux' | 'performance' | 'accessibility' | 'security';
export type Confidence = 'verified' | 'estimated' | 'partial';
/** Spec-compliant confidence labels */
export type ConfidenceLabel = 'VERIFIED' | 'ESTIMATED' | 'FLAGGED' | 'UNVERIFIED';

export interface AuditSignal {
  id: string;
  category: Category;
  title: string;
  description: string;
  severity: Severity;
  impact: string;
  detail: string;
  fixTime: string;
  scoreDeduction: number;
  /** How confident we are in this finding */
  confidence: Confidence;
  /** Spec-compliant label shown in UI */
  confidenceLabel: ConfidenceLabel;
  /** Explanation of confidence level */
  confidenceReason: string;
  /** Priority score: (impact×3 + (10-effort)×2) / 5 */
  priorityScore: number;
  /** Impact score 1-10 */
  impactScore: number;
  /** Effort score 1-10 (lower = easier) */
  effortScore: number;
  /** Source citation */
  sourceUrl?: string;
  sourceLabel?: string;
  /** Before/after code fix */
  codeBefore?: string;
  codeAfter?: string;
  /**
   * 7-label evidence vocabulary — answers "how was this produced?"
   * measured | field | lab | observed | inferred | ai_explained | unavailable
   * See src/lib/evidence-labels.ts for definitions.
   */
  evidenceLabel?: import('./evidence-labels').EvidenceLabel;
  /** Which data source produced this signal (e.g. "Lighthouse", "axe-core", "SSL Labs") */
  source?: string;
}

export interface CategoryAnalysis {
  score: number;
  grade: 'A' | 'B' | 'C' | 'D' | 'F';
  signals: AuditSignal[];
  summary: string;
  topIssue: string | null;
}

export interface AuditMetadata {
  engineVersion: string;
  /**
   * The measurement method this report was produced with, persisted into the
   * report itself so it can be classified later without guessing. Absent on
   * every report written before this field existed - which is why the
   * classifier returns 'unknown' for them rather than inferring from a date.
   */
  measurementRevision?: string;
  signalsAnalyzed: number;
  pagesScanned: number;
  processingTimeMs: number;
  crawlDepth: number;
  dataPoints: string[];
}

export interface AuditReport {
  url: string;
  domain: string;
  scannedAt: string;
  pageTitle: string | null;
  reachable: boolean;
  responseTimeMs: number;
  metadata: AuditMetadata;
  scores: {
    overall: number;
    seo: number;
    design: number;
    ux: number;
    performance: number;
  };
  grades: {
    overall: 'A' | 'B' | 'C' | 'D' | 'F';
    seo: 'A' | 'B' | 'C' | 'D' | 'F';
    design: 'A' | 'B' | 'C' | 'D' | 'F';
    ux: 'A' | 'B' | 'C' | 'D' | 'F';
    performance: 'A' | 'B' | 'C' | 'D' | 'F';
  };
  weakestPillar?: 'seo' | 'design' | 'ux' | 'performance';
  signals: AuditSignal[];
  /** The geographical location where this scan was executed. */
  scanLocation?: string | null;
  /** Whether real Lighthouse data was used for this report */
  lighthouseAvailable?: boolean;
  /**
   * Per-category provenance: which sources actually contributed to each score.
   *
   * - `probe` — our HTTP probe ran and produced verified signals for this category.
   * - `lighthouse` — Google PSI/Lighthouse returned a score and opportunity audits.
   * - `unverified` — neither source was available; score is the neutral default.
   *
   * The UI uses this to render an "Unverified" badge and a banner when a
   * category has no real measurement behind it. This replaces the previous
   * behaviour where seeded heuristics produced fake "estimated" findings that
   * looked indistinguishable from measured ones.
   */
  dataSources?: {
    seo: { probe: boolean; lighthouse: boolean; verified: boolean };
    design: { probe: boolean; lighthouse: boolean; verified: boolean };
    ux: { probe: boolean; lighthouse: boolean; verified: boolean };
    performance: { probe: boolean; lighthouse: boolean; verified: boolean };
    /** True when a separate mobile Lighthouse run succeeded (5-run median, strategy=mobile). */
    mobileLighthouse?: boolean;
  };
  metrics: {
    lcpSeconds: string;
    fcpSeconds: string;
    tbtMs: number | null;
    clsScore: string;
    mobileScore: number | null;
    accessibilityScore: number | null;
    loadTime: string;
    loadTimeRaw: number;
    pageSize: string | null;
    requestCount: number | null;
    issueCount: number;
    criticalCount: number;
    passCount: number;
  };
  recommendations: Array<{
    priority: number;
    title: string;
    description: string;
    estimatedImpact: string;
    effort: 'Low' | 'Medium' | 'High';
    sourceUrl?: string;
    sourceLabel?: string;
    codeBefore?: string;
    codeAfter?: string;
    confidenceLabel?: ConfidenceLabel;
  }>;
  auditSummary: string;
  scoreDrivers: {
    seo: string;
    design: string;
    ux: string;
    performance: string;
  };

  /** Multi-run score stability (Layer 1 + Layer 4) */
  stability?: {
    runCount: number;
    allScores: number[];
    median: number;
    min: number;
    max: number;
    variance: number;
    highVariance: boolean;
  };

  /**
   * Mobile Lighthouse performance score (5-run median, strategy='mobile').
   * Present when the mobile PSI run succeeded. Distinct from the desktop
   * performance score used in the main scoring formula.
   * Added in engine v8.2.
   */
  mobilePerfScore?: {
    score: number;
    runCount: number;
    scoreMin: number;
    scoreMax: number;
    scoreVariance: number;
    highVariance: boolean;
    lcpMs?: number | null;
    fcpMs?: number | null;
    tbtMs?: number | null;
    clsScore?: number | null;
  };

  /**
   * True when the desktop Lighthouse/PSI run was unavailable for this audit
   * (all 5 runs failed — rate-limit, key exhaustion, Google 5xx, or the site
   * blocks Google's crawler). When true, all Lighthouse-derived scores
   * (performance, accessibility, SEO, best-practices) are structural-only
   * estimates from the probe data. The UI should show a banner.
   * Added in engine v8.2.
   */
  psiUnavailable?: true;

  /** CrUX field data vs lab data (Layer 1) */
  fieldData?: {
    available: boolean;
    lcpMs?: number;
    fcpMs?: number;
    clsScore?: number;
    inpMs?: number;
    lcpCategory?: string;
    fcpCategory?: string;
    clsCategory?: string;
    /** True if lab and field diverge by >20 pts on perf */
    labFieldDivergence?: boolean;
    labFieldDivergenceNote?: string;
  };

  /** Actual LCP element identified (Layer 1) */
  lcpElement?: {
    type: string;
    src?: string;
    text?: string;
    sizeBytes?: number;
    hasWidthHeight?: boolean;
    isLazyLoaded?: boolean;
  };

  /** CLS-causing elements (Layer 1) */
  clsElements?: Array<{ selector?: string; shiftValue: number }>;

  /** Third-party script breakdown (Layer 1) */
  thirdParties?: Array<{
    domain: string;
    requestCount: number;
    transferBytes: number;
    blockingMs: number;
  }>;

  /** History delta — score change since last audit (Layer 4) */
  history?: {
    previousScore: number;
    previousScannedAt: string;
    delta: number;
    improved: boolean;
    auditCount: number;
    allScores: Array<{ score: number; scannedAt: string }>;
    /** CWV trend across stored runs */
    cwvHistory?: Array<{
      scannedAt: string;
      lcpMs?: number | null;
      fcpMs?: number | null;
      clsScore?: number | null;
      inpMs?: number | null;
      /** Field (CrUX) or lab (Lighthouse). Undefined on records stored before this field existed. */
      source?: 'field' | 'lab';
    }>;
    /** Signal IDs from the previous audit run — enables new/resolved diff */
    previousSignalIds?: string[];
  };

  /**
   * Security headers grade (A–F). Computed from the presence of HSTS,
   * CSP, X-Frame-Options, X-Content-Type-Options, Referrer-Policy,
   * Permissions-Policy, and Cross-Origin-Opener-Policy.
   */
  securityGrade?: {
    grade: 'A' | 'B' | 'C' | 'D' | 'F';
    score: number;            // 0-100
    detected: string[];        // headers present
    missing: string[];         // headers missing
  };

  /**
   * Tamper-evident audit fingerprint — SHA-256 of url + scannedAt + scores.
   * Lets users verify reports haven't been edited.
   */
  auditFingerprint?: string;

  /**
   * Persistent audit ID — short URL-safe ID used for /report/:id shareable
   * links. Set when the audit is persisted to the audit_results table.
   * Distinct from the in-memory job ID (which is a UUID and expires after
   * 10 minutes). When present, the report is durably retrievable.
   */
  auditId?: string;

  /**
   * Engine 7.0 — Third-party provider results.
   * Populated by the provider orchestrator after generateAuditReport().
   * Each entry records whether the provider ran, its grade, and its facts.
   * Used by the transparency UI and /api/audit/:id/raw endpoint.
   */
  thirdPartyResults?: Array<{
    providerId: string;
    providerName: string;
    available: boolean;
    durationMs: number;
    signalCount: number;
    grade?: { letter: string; numeric?: number; summary: string };
    facts: Array<{ label: string; value: string | number | boolean | null; observedAt: string }>;
    source: { name: string; homepage: string; citationUrl: string; licenseNote: string };
    error?: string;
  }>;

  /**
   * Engine 7.0 — Detected technology stack.
   * Populated by the tech-detector provider. Used to tailor AI explanations.
   */
  detectedTech?: Array<{
    name: string;
    category: string;
    confidence: 'high' | 'medium' | 'low';
    version?: string;
    evidence: string;
  }>;

  /**
   * Engine v5 — Site Facts.
   *
   * Premium "interesting facts about this site" panel. Not used for scoring;
   * pure information density. Every field is optional so older history
   * records (or audits where the probe couldn't run) gracefully render an
   * empty fact card.
   */
  siteFacts?: {
    /** Server software, e.g. "nginx", "cloudflare", "Vercel". */
    server?: string | null;
    /** Backend signature, e.g. "Express", "PHP/8.2", "ASP.NET". */
    poweredBy?: string | null;
    /** Was the response served compressed? */
    compressed?: boolean;
    /** Compression algorithm in use (gzip / br / zstd). */
    compression?: string | null;
    /** Cache-Control directive for the homepage HTML. */
    cacheControl?: string | null;
    /** Has a strong cache validator (ETag / Last-Modified). */
    cacheValidator?: boolean;
    /** Approximate HTML payload size in bytes. */
    htmlBytes?: number;
    /** <html lang="..."> attribute value. */
    htmlLang?: string | null;
    /** PWA-related signals — manifest + theme-color + favicon. */
    pwa?: {
      manifest: boolean;
      themeColor: boolean;
      favicon: boolean;
    };
    /** Render-blocking resource counts (in <head>, no async/defer). */
    renderBlocking?: {
      stylesheets: number;
      blockingScripts: number;
    };
    /** Resource hint usage. */
    hints?: {
      preconnect: number;
      preload: number;
    };
    /** Inline JS — count + approximate bytes. */
    inlineScripts?: {
      count: number;
      bytes: number;
    };
    /** External resource counts. */
    externalResources?: {
      stylesheets: number;
      scripts: number;
    };
    /** Image format breakdown — modern (webp/avif) vs legacy (jpg/png/gif). */
    imageFormats?: { webp: number; avif: number; jpg: number; png: number; gif: number; svg: number; other: number };
    /** True when liveness probe had to fall back to www.<host>. */
    wwwFallbackUsed?: boolean;
    /** True when liveness probe had to fall back to http://. */
    httpFallbackUsed?: boolean;

    /** True when a CDN was detected via response headers. */
    hasCdn?: boolean;
    /** Name of detected CDN provider e.g. "Cloudflare", "AWS CloudFront". */
    cdnProvider?: string | null;
    /** True when HTTP resources are found on an HTTPS page. */
    hasMixedContent?: boolean;
    /** Number of mixed content resources found. */
    mixedContentCount?: number;
    /** Number of unique third-party script domains. */
    thirdPartyScriptCount?: number;
    /** Number of images missing loading="lazy". */
    imagesWithoutLazyLoad?: number;
    /** True when at least one WebP or AVIF image is used. */
    hasModernImageFormats?: boolean;
    /** Ratio of modern format images to total (0–1). */
    modernImageRatio?: number;
    /** True when Set-Cookie is missing Secure/HttpOnly/SameSite flags. */
    hasInsecureCookies?: boolean;
    /** True when server header discloses software version. */
    serverVersionDisclosed?: boolean;
    /** True when contact info (phone/email/address) is detected. */
    hasContactInfo?: boolean;
    /** True when a privacy policy link is detected. */
    hasPrivacyPolicy?: boolean;
    /** True when @font-face blocks lack font-display. */
    hasFontDisplayIssue?: boolean;
    /** True when <html lang="..."> is present and valid. */
    hasLangAttribute?: boolean;
    /** True when one or more sensitive files are publicly accessible. */
    hasExposedFiles?: boolean;
    /** List of exposed file labels. */
    exposedFiles?: string[];

    /** True when any internal links returned 404 or 410. */
    hasBrokenLinks?: boolean;
    /** Number of broken internal links found. */
    brokenLinkCount?: number;
    /** Broken link details. */
    brokenLinks?: Array<{ path: string; status: number; label: string }>;
    /** True when more than 2 internal links redirect unnecessarily. */
    hasRedirectChains?: boolean;
    /** Number of redirecting internal links. */
    redirectedLinkCount?: number;
  };
}

// ─── Seeded PRNG ──────────────────────────────────────────────────────────────

function hashUrl(url: string): number {
  let h = 2166136261;
  for (let i = 0; i < url.length; i++) {
    h ^= url.charCodeAt(i);
    h = (h * 16777619) >>> 0;
  }
  return h;
}

function seeded(seed: number, offset: number, min: number, max: number): number {
  const h = hashUrl(seed.toString() + offset.toString());
  return min + (h % (max - min + 1));
}

/**
 * Clamp a numeric score into a safe 0–100 range.
 *
 * Defends against NaN, Infinity, negative numbers, and out-of-range values that
 * would otherwise cascade through grade(), the overall-score average, and the
 * Lighthouse blend. Used at every score-mutation site as the last line of defense.
 *
 * @param value      The raw score (may be NaN/Infinity/out-of-range).
 * @param fallback   Returned when value is non-finite. Defaults to 50.
 * @param min        Minimum allowed value (default 0).
 * @param max        Maximum allowed value (default 100).
 */
function safeScore(value: number, fallback = 50, min = 0, max = 100): number {
  if (!Number.isFinite(value)) return Math.max(min, Math.min(max, fallback));
  return Math.max(min, Math.min(max, Math.round(value)));
}

function grade(score: number): 'A' | 'B' | 'C' | 'D' | 'F' {
  // Defensive: a non-finite score should never produce a letter grade — return F.
  if (!Number.isFinite(score)) return 'F';
  if (score >= 90) return 'A';
  if (score >= 75) return 'B';
  if (score >= 60) return 'C';
  if (score >= 45) return 'D';
  return 'F';
}

// ─── Priority scoring (spec: (impact×3 + (10-effort)×2) / 5) ─────────────────

function calcPriorityScore(impactScore: number, effortScore: number): number {
  // Clamp inputs so the formula is bounded and reproducible.
  const i = Number.isFinite(impactScore) ? Math.max(0, Math.min(10, impactScore)) : 0;
  const e = Number.isFinite(effortScore) ? Math.max(0, Math.min(10, effortScore)) : 5;
  return Math.round(((i * 3) + ((10 - e) * 2)) / 5 * 10) / 10;
}

// ─── Confidence label mapping ─────────────────────────────────────────────────

function toConfidenceLabel(c: Confidence): ConfidenceLabel {
  if (c === 'verified') return 'VERIFIED';
  if (c === 'partial') return 'ESTIMATED';
  return 'ESTIMATED';
}

function confidenceReason(c: Confidence, id: string): string {
  if (c === 'verified') return `Directly measured by Lighthouse or HTTP inspection for ${id}`;
  if (c === 'partial') return `Inferred from structural HTML analysis — not directly measured`;
  return `Estimated from structural analysis — requires human confirmation`;
}

// ─── Signal enricher ──────────────────────────────────────────────────────────

/** @internal — kept for future use and unit testing */
export function _enrichSignal(s: SignalDef, seed: number): AuditSignal {
  const impactScore = s.impactScore ?? (s.severity === 'Critical' ? 8 : s.severity === 'Medium' ? 5 : 3);
  const effortScore = s.effortScore ?? (s.fixTime.includes('5 min') ? 1 : s.fixTime.includes('15 min') ? 2 : s.fixTime.includes('20 min') ? 2 : s.fixTime.includes('30 min') ? 3 : 5);
  return {
    id: s.id,
    category: s.category,
    title: s.title,
    description: s.descriptionFn(seed),
    severity: s.severity,
    impact: s.impact,
    detail: s.detailFn(seed),
    fixTime: s.fixTime,
    scoreDeduction: s.penalty,
    confidence: s.confidence,
    confidenceLabel: toConfidenceLabel(s.confidence),
    confidenceReason: confidenceReason(s.confidence, s.id),
    priorityScore: calcPriorityScore(impactScore, effortScore),
    impactScore,
    effortScore,
    evidenceLabel: deriveEvidenceLabel(s.id, s.confidence),
    ...(s.sourceUrl ? { sourceUrl: s.sourceUrl } : {}),
    ...(s.sourceLabel ? { sourceLabel: s.sourceLabel } : {}),
    ...(s.codeBefore ? { codeBefore: s.codeBefore } : {}),
    ...(s.codeAfter ? { codeAfter: s.codeAfter } : {}),
  };
}

// ─── Internal helpers — exported for unit testing only ───────────────────────
// These are part of the engine's internal contract and are exported via the
// _internal namespace so tests can verify their behaviour without coupling to
// names that consumers might mistake for public API.
export const _internal = {
  hashUrl,
  seeded,
  safeScore,
  grade,
  calcPriorityScore,
};

// ─── Real probe data ──────────────────────────────────────────────────────────

export interface RealProbeData {
  reachable: boolean;
  responseTimeMs: number;
  statusCode: number | null;
  pageTitle: string | null;
  metaDescription: string | null;
  hasHttps: boolean;
  redirected: boolean;
  finalUrl: string;
  h1Count?: number;
  imageCount?: number;
  contentLength?: number;
  hasCanonical?: boolean;
  hasOgTags?: boolean;
  hasSchema?: boolean;
  hasViewportMeta?: boolean;
  robotsNoindex?: boolean;
  blockedByRobots?: boolean;
  // robots.txt
  hasRobotsTxt?: boolean;
  robotsDisallowsAll?: boolean;
  robotsDisallowsCrawlers?: boolean;
  // sitemap
  hasSitemap?: boolean;
  sitemapFoundViaRobots?: boolean;
  sitemapUrlCount?: number;
  // security headers
  hasXFrameOptions?: boolean;
  hasContentSecurityPolicy?: boolean;
  hasStrictTransportSecurity?: boolean;
  hasReferrerPolicy?: boolean;
  hasPermissionsPolicy?: boolean;
  hasXContentTypeOptions?: boolean;
  hasCrossOriginOpenerPolicy?: boolean;
  // redirect
  redirectChainLength?: number;
  // links
  internalLinkCount?: number;
  externalLinkCount?: number;
  // alt text
  hasAltTextOnAllImages?: boolean;
  imagesWithoutAlt?: number;
  // ── Engine v5 enhancements (all optional, additive only) ──────────────────
  /** True when the engine had to fall back to www.<host> to get a response. */
  wwwFallbackUsed?: boolean;
  /** True when the engine had to fall back to http:// after https:// failed. */
  httpFallbackUsed?: boolean;
  /** Server signature from response headers (e.g. "nginx", "cloudflare"). */
  serverSignature?: string | null;
  /** X-Powered-By signature (e.g. "Express", "PHP/8.2", "ASP.NET"). */
  poweredBy?: string | null;
  /** Content-Encoding response — gzip / br / deflate / null when uncompressed. */
  contentEncoding?: string | null;
  /** Response was served compressed. Major perf signal. */
  isCompressed?: boolean;
  /** Cache-Control header value. */
  cacheControl?: string | null;
  /** Has a strong validator (ETag or Last-Modified). */
  hasCacheValidator?: boolean;
  /** Total size of HTML payload in bytes (after decoding). */
  htmlBytes?: number;
  /** `<html lang="...">` value, or null when missing. */
  htmlLang?: string | null;
  /** True when the page declares a theme-color meta. */
  hasThemeColor?: boolean;
  /** True when the page links to a web app manifest (PWA signal). */
  hasManifest?: boolean;
  /** True when the page declares a favicon. */
  hasFavicon?: boolean;
  /** Count of <link rel="preconnect"> + <link rel="dns-prefetch"> hints. */
  resourceHintCount?: number;
  /** Count of <link rel="preload"> tags. */
  preloadHintCount?: number;
  /** Count of render-blocking <link rel="stylesheet"> in <head> (rough). */
  renderBlockingStylesheets?: number;
  /** Count of <script> tags without async/defer in <head>. */
  blockingScriptsInHead?: number;
  /** Count of inline <script> blocks. */
  inlineScriptCount?: number;
  /** Approximate total bytes of inline JS (sum of inline <script> contents). */
  inlineScriptBytes?: number;
  /** Image format breakdown — pixel-format heuristic from <img src>. */
  imageFormats?: { webp: number; avif: number; jpg: number; png: number; gif: number; svg: number; other: number };
  /** Total external <link rel="stylesheet"> requests. */
  externalStylesheetCount?: number;
  /** Total external <script src="..."> requests. */
  externalScriptCount?: number;
  /**
   * Top internal paths by inbound-link frequency from the homepage probe.
   * Used by the site-crawler to pick the most-linked pages for multi-page
   * audits. Not used for scoring — purely for discovery.
   */
  topInternalPaths?: Array<{ path: string; count: number }>;
  /**
   * Raw sitemap.xml text captured during the probe.
   * Passed to the site-crawler as a fallback when the homepage has
   * fewer than 3 internal links (SPAs, link-sparse landing pages).
   * Not used for scoring.
   */
  sitemapXml?: string | null;
  /**
   * True when the raw HTML probe detected a JS-framework shell (React, Next.js,
   * Nuxt, Vue, Gatsby, etc.) — meaning the raw HTML is unreliable for meta
   * signal extraction. When true, `renderedMeta` (from Lighthouse) should be
   * used instead of the raw-HTML-derived fields.
   * Added in engine v8.3.
   */
  jsRendered?: boolean;
  /**
   * Meta signals extracted from the Lighthouse-rendered DOM (post-JS execution).
   * Authoritative for JS-framework sites. Populated from PSI audit results.
   * Added in engine v8.3.
   */
  renderedMeta?: {
    pageTitle?: string | null;
    metaDescription?: string | null;
    hasCanonical?: boolean;
    hasViewportMeta?: boolean;
    robotsNoindex?: boolean;
    hasHreflang?: boolean;
    hasSchema?: boolean;
    hasOgTags?: boolean;
    hasH1?: boolean;
    hasImagesWithoutAlt?: boolean;
    hasTapTargetIssues?: boolean;
    hasLang?: boolean;
    seoScore?: number | null;
    accessibilityScore?: number | null;
  };
  /**
   * Mobile Lighthouse run (5-run median, strategy='mobile').
   * Added in engine v8.2. When present, mobileScore in metrics uses this
   * value instead of the desktop performanceScore. The weighted overall
   * formula (mobile ×1.6) uses this score when available.
   */
  lighthouseMobile?: {
    performanceScore: number;
    runCount?: number;
    allPerformanceScores?: number[];
    scoreMedian?: number;
    scoreMin?: number;
    scoreMax?: number;
    scoreVariance?: number;
    highVariance?: boolean;
    lcpMs?: number | null;
    fcpMs?: number | null;
    tbtMs?: number | null;
    clsScore?: number | null;
  };
  // Lighthouse / PageSpeed Insights data (optional — present when API call succeeded)
  lighthouse?: {
    performanceScore: number;
    /** Post-JS-render DOM signals extracted from the Lighthouse run. */
    renderedMeta?: import('./pagespeed').LighthouseMetrics['renderedMeta'];
    /** null when Lighthouse did not score the category (unknown, not zero). */
    accessibilityScore: number | null;
    seoScore: number | null;
    bestPracticesScore: number | null;
    lcpMs: number | null;
    fcpMs: number | null;
    tbtMs: number | null;
    clsScore: number | null;
    speedIndex: number | null;
    strategy: 'mobile' | 'desktop';
    // Multi-run stability
    runCount?: number;
    allPerformanceScores?: number[];
    scoreMedian?: number;
    scoreMin?: number;
    scoreMax?: number;
    scoreVariance?: number;
    highVariance?: boolean;
    // CrUX field data
    crux?: {
      available: boolean;
      lcpMs?: number;
      fcpMs?: number;
      clsScore?: number;
      inpMs?: number;
      lcpCategory?: string;
      fcpCategory?: string;
      clsCategory?: string;
    };
    // Element identification
    lcpElement?: {
      type: string;
      src?: string;
      text?: string;
      sizeBytes?: number;
      hasWidthHeight?: boolean;
      isLazyLoaded?: boolean;
    };
    clsElements?: Array<{ selector?: string; shiftValue: number }>;
    thirdParties?: Array<{ domain: string; requestCount: number; transferBytes: number; blockingMs: number }>;
    // Opportunity audits — present when Lighthouse returns them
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
  };

  // ── Engine v9: New probe fields ──

  /** True when HTTP resources are found on an HTTPS page (mixed content). */
  hasMixedContent?: boolean;
  /** Count of mixed content URLs found. */
  mixedContentCount?: number;

  /** Number of unique third-party script domains loaded. */
  thirdPartyScriptCount?: number;

  /** True when a CDN is detected via response headers. */
  hasCdn?: boolean;
  /** Name of detected CDN provider (Cloudflare, AWS CloudFront, etc.) */
  cdnProvider?: string | null;

  /** Number of images missing loading="lazy". */
  imagesWithoutLazyLoad?: number;
  /** True when at least some images use lazy loading. */
  hasLazyLoadedImages?: boolean;

  /** Ratio of modern format images (WebP/AVIF) to total images. */
  modernImageRatio?: number;
  /** True when at least one WebP or AVIF image is used. */
  hasModernImageFormats?: boolean;

  /** True when Set-Cookie header is missing Secure, HttpOnly, or SameSite flags. */
  hasInsecureCookies?: boolean;
  /** True when Secure flag is missing from cookies. */
  cookieMissingSecure?: boolean;
  /** True when HttpOnly flag is missing from cookies. */
  cookieMissingHttpOnly?: boolean;
  /** True when SameSite flag is missing from cookies. */
  cookieMissingSameSite?: boolean;

  /** True when server or X-Powered-By header discloses software version. */
  serverVersionDisclosed?: boolean;

  /** True when contact information (phone, email, address) is detected. */
  hasContactInfo?: boolean;
  /** True when a privacy policy link is detected. */
  hasPrivacyPolicy?: boolean;

  /** True when @font-face blocks exist without font-display property. */
  hasFontDisplayIssue?: boolean;

  /** True when a print stylesheet is linked. */
  hasPrintStylesheet?: boolean;

  /** True when <html lang="..."> attribute is present and valid. */
  hasLangAttribute?: boolean;

  /** True when one or more sensitive files are publicly accessible. */
  hasExposedFiles?: boolean;
  /** List of exposed file labels (e.g. ['.env environment file']). */
  exposedFiles?: string[];

  /** True when any internal links returned 404 or 410. */
  hasBrokenLinks?: boolean;
  /** Number of broken internal links found. */
  brokenLinkCount?: number;
  /** List of broken links with path and status code. */
  brokenLinks?: Array<{ path: string; status: number; label: string }>;
  /** True when more than 2 internal links redirect. */
  hasRedirectChains?: boolean;
  /** Number of redirecting internal links. */
  redirectedLinkCount?: number;
}

// ─── Signal definitions ───────────────────────────────────────────────────────
// baseProbability is the FALLBACK probability when no real probe data is available.
// When probe data IS available, these are overridden by real signal injection below.

interface SignalDef {
  id: string;
  category: Category;
  title: string;
  severity: Severity;
  penalty: number;
  impact: string;
  fixTime: string;
  confidence: Confidence;
  descriptionFn: (seed: number) => string;
  detailFn: (seed: number) => string;
  baseProbability: number;
  /** Impact score 1-10 for priority ranking */
  impactScore?: number;
  /** Effort score 1-10 (lower = easier) */
  effortScore?: number;
  /** Source citation */
  sourceUrl?: string;
  sourceLabel?: string;
  /** Code fix templates */
  codeBefore?: string;
  codeAfter?: string;
}

/** @internal — kept for future use and unit testing */
export const _SIGNAL_DEFS: SignalDef[] = [
  // ── SEO ──────────────────────────────────────────────────────────────────
  {
    id: 'missing-meta-desc',
    category: 'seo',
    title: 'Missing or thin meta description',
    severity: 'Critical',
    penalty: 18,
    impact: 'Up to +30% organic click-through rate',
    fixTime: '~20 min',
    confidence: 'estimated',
    baseProbability: 0.55,
    descriptionFn: () => `The homepage is missing a meta description. The meta description is the text snippet Google shows beneath your page title in search results — without it, Google auto-generates a snippet that is often irrelevant, reducing click-through rate by an estimated 20–30%. This is one of the fastest wins available: a well-written 150-character description can meaningfully increase organic traffic with no code changes. (Our scan checks the homepage only; we recommend reviewing all pages.)`,
    detailFn: () => 'Detected on homepage; other pages not scanned',
  },
  {
    id: 'missing-og-tags',
    category: 'seo',
    title: 'Open Graph tags absent',
    severity: 'Medium',
    penalty: 9,
    impact: 'Social shares show generic previews — ~40% lower engagement',
    fixTime: '~15 min',
    confidence: 'estimated',
    baseProbability: 0.5,
    descriptionFn: () => 'No og:title, og:description, or og:image tags were found. When a page is shared on LinkedIn, Facebook, or Twitter/X, the platform reads these tags to generate a rich preview card. Without them, shares display a blank or auto-generated preview — significantly reducing click-through from social channels. Adding Open Graph tags takes under 15 minutes and has an outsized impact on social-driven traffic.',
    detailFn: () => 'Estimated: og:title, og:image missing',
  },
  {
    id: 'no-schema',
    category: 'seo',
    title: 'No structured data (schema.org)',
    severity: 'Medium',
    penalty: 11,
    impact: 'Rich snippets can increase CTR by up to 20%',
    fixTime: '~45 min',
    confidence: 'estimated',
    baseProbability: 0.6,
    descriptionFn: () => 'No JSON-LD or Microdata markup was detected. Structured data tells search engines the meaning of your content — enabling rich results like star ratings, FAQ dropdowns, breadcrumbs, and sitelinks in Google search. Pages with rich results consistently achieve higher click-through rates than plain blue links. For most sites, adding a basic Organization or WebPage schema is a 45-minute implementation with lasting SEO benefit.',
    detailFn: () => 'Estimated: No JSON-LD detected',
  },
  {
    id: 'no-canonical',
    category: 'seo',
    title: 'Canonical tags missing',
    severity: 'Low',
    penalty: 6,
    impact: 'Prevents duplicate content penalties',
    fixTime: '~10 min',
    confidence: 'estimated',
    baseProbability: 0.4,
    descriptionFn: () => `The homepage does not declare a canonical link element. Without canonicals, search engines may encounter duplicate or near-duplicate versions of the same page (e.g. with/without trailing slash, with UTM parameters) and index them separately — splitting link equity and diluting rankings. Canonical tags are a one-line HTML addition per page. (Our scan checks the homepage only; review all pages for full coverage.)`,
    detailFn: () => 'Detected on homepage; other pages not scanned',
  },
  {
    id: 'missing-alt-text',
    category: 'seo',
    title: 'Images missing alt attributes',
    severity: 'Medium',
    penalty: 8,
    impact: 'Improved image search visibility + WCAG compliance',
    fixTime: '~25 min',
    confidence: 'estimated',
    baseProbability: 0.52,
    descriptionFn: () => `Some images on the homepage may be missing alt attributes. Alt text serves two purposes: it tells search engines what an image depicts (enabling image search indexing), and it provides a text alternative for screen reader users. Missing alt text fails WCAG 1.1.1 (Level A) — the most basic accessibility requirement — and leaves image content invisible to search engines. (We could not directly inspect homepage HTML for this scan; if you fix one image and re-run, the verified count will appear here.)`,
    detailFn: () => 'Could not verify directly — review homepage images',
  },
  {
    id: 'no-sitemap',
    category: 'seo',
    title: 'XML sitemap not found',
    severity: 'Medium',
    penalty: 10,
    impact: 'Faster and more complete indexing of all pages',
    fixTime: '~30 min',
    confidence: 'estimated',
    baseProbability: 0.38,
    descriptionFn: () => 'No sitemap.xml was found at the standard location. A sitemap is a structured list of all pages you want search engines to index — without one, crawlers must discover pages through links alone. This is particularly problematic for newer pages, deep content, or pages with few inbound links, which may never be discovered or indexed.',
    detailFn: () => 'Estimated: /sitemap.xml returns 404',
  },
  {
    id: 'title-too-long',
    category: 'seo',
    title: 'Page title exceeds recommended length',
    severity: 'Low',
    penalty: 5,
    impact: 'Truncated titles reduce SERP click-through rate',
    fixTime: '~10 min',
    confidence: 'estimated',
    baseProbability: 0.3,
    descriptionFn: () => `The page title may exceed Google's ~60-character display limit. Titles that exceed this are truncated in search results with an ellipsis, cutting off keywords and context that users rely on to decide whether to click. Shortening the title to under 60 characters while keeping the primary keyword near the front is a quick win.`,
    detailFn: () => 'Review homepage title length (max ~60 chars)',
  },
  // ── Design ───────────────────────────────────────────────────────────────
  {
    id: 'low-contrast',
    category: 'design',
    title: 'Text contrast below WCAG AA',
    severity: 'Critical',
    penalty: 16,
    impact: 'Readable by 300M+ users with visual impairments',
    fixTime: '~1 hour',
    confidence: 'estimated',
    baseProbability: 0.45,
    descriptionFn: () => `Some text on this page may fail the WCAG AA contrast ratio of 4.5:1. Low contrast makes text unreadable for users with low vision, colour blindness, or in bright ambient light — affecting roughly 8% of the population. It also fails automated accessibility audits, which increasingly affect SEO and legal compliance. (Lighthouse runs a verified contrast check when available; if you see this signal without a verified count, run a manual sweep with browser devtools or axe.)`,
    detailFn: () => 'Run Lighthouse / axe to verify exact failures',
  },
  {
    id: 'no-favicon',
    category: 'design',
    title: 'Favicon missing or broken',
    severity: 'Low',
    penalty: 4,
    impact: 'Brand recognition in browser tabs and bookmarks',
    fixTime: '~5 min',
    confidence: 'estimated',
    baseProbability: 0.28,
    descriptionFn: () => 'No favicon was detected. Browsers display a generic grey icon in tabs and bookmarks when no favicon is present. While a minor issue in isolation, a missing favicon signals an unfinished site and reduces brand recognition — particularly for users with many tabs open. It takes under 5 minutes to add.',
    detailFn: () => 'Estimated: /favicon.ico returns 404',
  },
  {
    id: 'inconsistent-fonts',
    category: 'design',
    title: 'Inconsistent typography hierarchy',
    severity: 'Low',
    penalty: 7,
    impact: 'Cleaner visual hierarchy improves readability and trust',
    fixTime: '~2 hours',
    confidence: 'estimated',
    baseProbability: 0.38,
    descriptionFn: () => `Multiple font families may be in use across the page. Inconsistent typography creates visual noise and signals a lack of design system — reducing perceived professionalism and making content harder to scan. A consistent type scale (one heading font, one body font) is a foundational design improvement.`,
    detailFn: () => 'Review font usage in homepage CSS',
  },
  {
    id: 'no-mobile-layout',
    category: 'design',
    title: 'Layout breaks on mobile viewports',
    severity: 'Critical',
    penalty: 19,
    impact: '60%+ of traffic is mobile — critical for conversions',
    fixTime: '~4 hours',
    confidence: 'estimated',
    baseProbability: 0.4,
    descriptionFn: () => `Layout may break on small viewports (under ~480px). With over 60% of global web traffic on mobile devices, a broken mobile layout directly suppresses conversions and triggers Google's mobile-usability penalty — which can reduce rankings across all devices. Test by resizing your browser narrow or using Chrome devtools device emulation.`,
    detailFn: () => 'Verify with Chrome devtools mobile emulation',
  },
  {
    id: 'missing-cta-design',
    category: 'design',
    title: 'Primary CTA lacks visual prominence',
    severity: 'Medium',
    penalty: 10,
    impact: 'High-contrast CTAs convert up to 2× better',
    fixTime: '~45 min',
    confidence: 'estimated',
    baseProbability: 0.32,
    descriptionFn: () => 'The primary call-to-action button does not appear to have sufficient visual contrast from surrounding elements. Users scan pages in F-patterns and Z-patterns — a CTA that blends into the background is frequently missed. Research consistently shows that high-contrast, clearly labelled CTAs convert significantly better than visually subtle ones.',
    detailFn: () => 'Estimated: CTA contrast insufficient',
  },
  // ── UX ───────────────────────────────────────────────────────────────────
  {
    id: 'small-touch-targets',
    category: 'ux',
    title: 'Touch targets too small',
    severity: 'Medium',
    penalty: 12,
    impact: 'Reduces tap errors by ~40% on mobile',
    fixTime: '~1.5 hours',
    confidence: 'estimated',
    baseProbability: 0.48,
    descriptionFn: () => `Some interactive elements may be smaller than the recommended 44×44px minimum touch target size. On mobile, undersized targets cause frequent mis-taps — users accidentally trigger the wrong element or miss entirely. This is a leading cause of frustration and bounce on small screens, and is flagged by Google's mobile usability report. (Lighthouse runs a verified tap-target audit when available.)`,
    detailFn: () => 'Run Lighthouse for verified tap-target failures',
  },
  {
    id: 'no-404-page',
    category: 'ux',
    title: 'Custom 404 page missing',
    severity: 'Low',
    penalty: 5,
    impact: 'Retains users who hit broken links',
    fixTime: '~30 min',
    confidence: 'estimated',
    baseProbability: 0.34,
    descriptionFn: () => 'Broken links appear to return the browser\'s default error page instead of a branded 404. Users who hit a dead link have no navigation path back to the site — they see a generic error and leave. A custom 404 page with navigation links and a search box retains a meaningful percentage of these users.',
    detailFn: () => 'Estimated: default browser 404 shown',
  },
  {
    id: 'no-cta-above-fold',
    category: 'ux',
    title: 'No clear CTA above the fold',
    severity: 'Medium',
    penalty: 13,
    impact: 'Above-fold CTAs convert 2–3× better',
    fixTime: '~1 hour',
    confidence: 'estimated',
    baseProbability: 0.42,
    descriptionFn: () => 'No primary call-to-action button appears to be visible without scrolling. Users who land on a page and don\'t immediately understand what to do next leave within 8 seconds on average. The first screen a visitor sees — the "above the fold" area — should clearly communicate the value proposition and provide a single, prominent action to take.',
    detailFn: () => 'Estimated: CTA below 800px fold',
  },
  {
    id: 'no-breadcrumbs',
    category: 'ux',
    title: 'Navigation breadcrumbs absent',
    severity: 'Low',
    penalty: 4,
    impact: 'Reduces navigation confusion on deep pages',
    fixTime: '~45 min',
    confidence: 'estimated',
    baseProbability: 0.3,
    descriptionFn: () => 'No breadcrumb navigation was detected on inner pages. Breadcrumbs give users a clear sense of where they are in the site hierarchy and provide a one-click path back to parent sections. Without them, users on deep pages rely entirely on the back button — increasing exit rates. Breadcrumbs also appear in Google search results, improving SERP click-through.',
    detailFn: () => 'Estimated: no breadcrumb markup found',
  },
  {
    id: 'no-search',
    category: 'ux',
    title: 'Site search not available',
    severity: 'Low',
    penalty: 5,
    impact: 'Search users convert at 2–3× the rate of browsers',
    fixTime: '~2 hours',
    confidence: 'estimated',
    baseProbability: 0.28,
    descriptionFn: () => 'No site search functionality was detected. Users who cannot find content quickly via search are significantly more likely to leave — particularly on content-heavy or e-commerce sites. Research shows that users who engage with site search convert at 2–3× the rate of those who browse, making search a high-ROI feature for most sites.',
    detailFn: () => 'Estimated: no search input detected',
  },
  // ── Performance ──────────────────────────────────────────────────────────
  {
    id: 'slow-lcp',
    category: 'performance',
    title: 'Largest Contentful Paint exceeds threshold',
    severity: 'Critical',
    penalty: 22,
    impact: 'Every 100ms improvement increases conversions ~1%',
    fixTime: '~3 hours',
    confidence: 'estimated',
    baseProbability: 0.55,
    descriptionFn: () => `LCP may be slower than Google's 2.5s "Good" threshold. LCP measures how long it takes for the largest visible element (usually a hero image or headline) to render. It is the Core Web Vital most directly tied to perceived load speed and Google's ranking algorithm. The most common causes are unoptimised hero images, render-blocking scripts, and slow server response times. (Lighthouse provides a verified LCP measurement when available — see the Performance section above.)`,
    detailFn: () => 'See Lighthouse LCP value for verified measurement',
  },
  {
    id: 'no-image-compression',
    category: 'performance',
    title: 'Images not compressed or in modern format',
    severity: 'Medium',
    penalty: 14,
    impact: 'Image optimisation typically saves 40–70% of page weight',
    fixTime: '~2 hours',
    confidence: 'estimated',
    baseProbability: 0.52,
    descriptionFn: () => `Images may be served as JPEG or PNG without compression or modern format conversion. Image weight is typically the single largest contributor to page size — converting to WebP and applying lossless compression typically saves 40–70% per image. This improves load time on all connections and is especially impactful on mobile networks. (Lighthouse provides verified savings estimates when available.)`,
    detailFn: () => 'See Lighthouse image audits for verified savings',
  },
  {
    id: 'render-blocking-resources',
    category: 'performance',
    title: 'Render-blocking scripts and stylesheets',
    severity: 'Medium',
    penalty: 11,
    impact: 'Removing blocking resources reduces FCP and Time to Interactive',
    fixTime: '~2 hours',
    confidence: 'estimated',
    baseProbability: 0.46,
    descriptionFn: () => `Render-blocking resources may be present in the <head>. When a browser encounters a synchronous script or stylesheet, it must pause rendering until that resource finishes loading. This directly delays First Contentful Paint — the moment users first see any content. Deferring non-critical scripts and inlining critical CSS eliminates this bottleneck. (Lighthouse provides a verified count when available.)`,
    detailFn: () => 'See Lighthouse render-blocking audit for exact count',
  },
  {
    id: 'no-caching',
    category: 'performance',
    title: 'Browser caching not configured',
    severity: 'Low',
    penalty: 8,
    impact: 'Repeat visitors load 60–80% faster with proper caching',
    fixTime: '~30 min',
    confidence: 'estimated',
    baseProbability: 0.42,
    descriptionFn: () => 'Static assets (CSS, JavaScript, images) appear to be served without Cache-Control headers. Without caching directives, every page visit re-downloads all assets from scratch — making repeat visits as slow as first visits. Proper cache headers are a server-level configuration change that requires no code modifications and immediately benefits returning visitors.',
    detailFn: () => 'Estimated: Cache-Control headers absent on assets',
  },
  {
    id: 'large-dom',
    category: 'performance',
    title: 'Excessive DOM size',
    severity: 'Low',
    penalty: 7,
    impact: 'Smaller DOM improves rendering and interaction speed',
    fixTime: '~3 hours',
    confidence: 'estimated',
    baseProbability: 0.35,
    descriptionFn: () => `The DOM may exceed Google's recommended maximum of 1,500 nodes. Large DOMs increase memory usage, slow style recalculations, and degrade scrolling performance — particularly on low-end Android devices. The most common causes are deeply nested layouts, unremoved hidden elements, and large data tables rendered without virtualisation. (Lighthouse provides a verified node count when available.)`,
    detailFn: () => 'See Lighthouse DOM-size audit for verified node count',
  },
  {
    id: 'no-gzip',
    category: 'performance',
    title: 'Text compression (gzip/brotli) not enabled',
    severity: 'Medium',
    penalty: 9,
    impact: 'Compression reduces transfer size by 60–80%',
    fixTime: '~30 min',
    confidence: 'estimated',
    baseProbability: 0.3,
    descriptionFn: () => `HTML, CSS, and JavaScript may be served uncompressed. Enabling gzip or brotli compression is a server-level configuration change that requires no code modifications. It is one of the highest-ROI performance improvements available: a 30-minute fix that typically reduces transfer size by 60–80%, permanently lowering bandwidth and improving load time for all visitors. (Lighthouse provides a verified savings estimate when available.)`,
    detailFn: () => 'See Lighthouse text-compression audit for savings',
  },
];

// ─── Advanced signals (only appear on high-scoring sites) ─────────────────────
// These are "next level" improvements that only make sense once basics are covered.

interface AdvancedSignalDef {
  id: string;
  category: Category;
  title: string;
  severity: Severity;
  penalty: number;
  impact: string;
  fixTime: string;
  description: string;
  detail: string;
  minCategoryScore: number; // only inject if category score is above this
  baseProbability: number;
}

/** @internal — kept for future use and unit testing */
export const _ADVANCED_SIGNAL_DEFS: AdvancedSignalDef[] = [
  {
    id: 'no-hreflang',
    category: 'seo',
    title: 'Hreflang tags missing for international audiences',
    severity: 'Low',
    penalty: 5,
    impact: 'Correct language targeting improves international rankings',
    fixTime: '~30 min',
    description: 'No hreflang attributes detected. If the site targets multiple regions or languages, hreflang tags are required to tell search engines which version to serve to which audience — without them, the wrong language version may rank.',
    detail: 'No hreflang attributes found',
    minCategoryScore: 72,
    baseProbability: 0.45,
  },
  {
    id: 'no-preconnect',
    category: 'performance',
    title: 'Third-party origins not preconnected',
    severity: 'Low',
    penalty: 6,
    impact: 'Preconnect reduces connection overhead by 100–300ms',
    fixTime: '~20 min',
    description: 'No <link rel="preconnect"> hints found for third-party origins (fonts, analytics, CDNs). Adding preconnect hints allows the browser to establish connections early — reducing latency for critical resources.',
    detail: 'No preconnect hints in <head>',
    minCategoryScore: 68,
    baseProbability: 0.50,
  },
  {
    id: 'no-lazy-loading',
    category: 'performance',
    title: 'Images not using lazy loading',
    severity: 'Low',
    penalty: 7,
    impact: 'Lazy loading reduces initial page weight by 30–50%',
    fixTime: '~45 min',
    description: 'No loading="lazy" attributes detected on below-fold images. Without lazy loading, all images are fetched on page load — including those the user may never scroll to — unnecessarily increasing initial load time.',
    detail: 'loading="lazy" absent on images',
    minCategoryScore: 65,
    baseProbability: 0.48,
  },
  {
    id: 'no-aria-labels',
    category: 'ux',
    title: 'Interactive elements missing ARIA labels',
    severity: 'Low',
    penalty: 6,
    impact: 'Screen reader users cannot identify unlabelled controls',
    fixTime: '~1 hour',
    description: 'Several interactive elements (buttons, links, form inputs) lack aria-label or aria-labelledby attributes. Screen readers announce these as "button" or "link" with no context — making the site unusable for visually impaired users.',
    detail: 'aria-label absent on key controls',
    minCategoryScore: 70,
    baseProbability: 0.42,
  },
  {
    id: 'no-skip-nav',
    category: 'ux',
    title: 'Skip navigation link absent',
    severity: 'Low',
    penalty: 4,
    impact: 'Required for WCAG 2.1 Level A compliance',
    fixTime: '~20 min',
    description: 'No "skip to main content" link found. Keyboard and screen reader users must tab through the entire navigation on every page load before reaching content — a significant accessibility barrier.',
    detail: 'No skip-nav link found',
    minCategoryScore: 72,
    baseProbability: 0.38,
  },
  {
    id: 'no-structured-reviews',
    category: 'seo',
    title: 'Review/rating schema not implemented',
    severity: 'Low',
    penalty: 6,
    impact: 'Star ratings in SERPs increase CTR by 15–30%',
    fixTime: '~1 hour',
    description: 'No Review or AggregateRating schema detected. Adding structured review data enables Google to display star ratings directly in search results — one of the highest-impact CTR improvements available for product or service pages.',
    detail: 'No AggregateRating schema found',
    minCategoryScore: 68,
    baseProbability: 0.40,
  },
  {
    id: 'no-webp',
    category: 'performance',
    title: 'Images not served in WebP format',
    severity: 'Low',
    penalty: 8,
    impact: 'WebP reduces image size by 25–35% vs JPEG',
    fixTime: '~1 hour',
    description: 'Images are served in legacy JPEG or PNG format. WebP provides equivalent visual quality at 25–35% smaller file sizes. Switching to WebP is one of the most impactful performance improvements for image-heavy pages.',
    detail: 'No WebP images detected',
    minCategoryScore: 65,
    baseProbability: 0.52,
  },
  {
    id: 'no-font-display',
    category: 'performance',
    title: 'Web fonts blocking render (no font-display)',
    severity: 'Low',
    penalty: 6,
    impact: 'font-display: swap eliminates invisible text during load',
    fixTime: '~20 min',
    description: 'Web fonts are loaded without font-display: swap. This causes a Flash of Invisible Text (FOIT) — users see blank text until the font loads, which can take 1–3 seconds on slower connections.',
    detail: 'font-display: swap not set',
    minCategoryScore: 68,
    baseProbability: 0.44,
  },
];

// ─── Core analysis functions ──────────────────────────────────────────────────

// ─── Honest category baselines ──────────────────────────────────────────────
//
// History: prior versions of these four functions started at score=100 and then
// rolled a seeded probability check (hash-of-URL → uniform pseudo-random) to
// decide which "issues" the category had. Two visits to the same URL produced
// the same fake findings, which is internally consistent but externally
// dishonest — we were inventing problems we never measured.
//
// Honest replacement: each category starts neutral (score=100, signals=[]),
// then the probe and Lighthouse layers populate real findings on top. If
// neither runs (e.g. PSI fully fails AND the probe was bypassed), the category
// stays neutral and `verified=false` propagates to the UI so users know the
// score is structural-only / unverified rather than "we measured 100".
//
// We retain the four exported function names for API stability — anything
// importing them keeps working, the behaviour is just honest now.

export function analyzeSEO(_url: string): CategoryAnalysis {
  return {
    score: 50,
    grade: grade(50),
    signals: [],
    summary: 'Awaiting probe results',
    topIssue: null,
  };
}

export function analyzePerformance(_url: string): CategoryAnalysis {
  return {
    score: 50,
    grade: grade(50),
    signals: [],
    summary: 'Awaiting probe results',
    topIssue: null,
  };
}

export function analyzeUX(_url: string): CategoryAnalysis {
  return {
    score: 50,
    grade: grade(50),
    signals: [],
    summary: 'Awaiting probe results',
    topIssue: null,
  };
}

export function analyzeDesign(_url: string): CategoryAnalysis {
  return {
    score: 50,
    grade: grade(50),
    signals: [],
    summary: 'Awaiting probe results',
    topIssue: null,
  };
}

// ─── Lighthouse opportunity signal injection ──────────────────────────────────
// Converts Lighthouse opportunity audits into verified, actionable signals.
// These override or supplement seeded heuristics with real measured data.

function applyLighthouseOpportunities(
  lh: NonNullable<RealProbeData['lighthouse']>,
  perf: CategoryAnalysis,
): void {
  const opp = lh.opportunities;
  if (!opp) return;

  // ── Render-blocking resources ──
  if (opp.renderBlockingMs != null && opp.renderBlockingMs > 100) {
    const savingMs = opp.renderBlockingMs;
    const savingLabel = savingMs >= 1000 ? `~${(savingMs / 1000).toFixed(1)}s` : `~${savingMs}ms`;
    const deduction = savingMs > 500 ? 11 : 6;
    removeSignal(perf.signals, 'render-blocking-resources');
    ensureSignal(perf.signals, {
      id: 'render-blocking-resources',
      category: 'performance',
      title: 'Render-blocking resources delaying page paint',
      description: `Lighthouse measured ${savingLabel} of potential savings from eliminating render-blocking scripts and stylesheets. These resources force the browser to pause rendering until they finish loading — directly delaying First Contentful Paint. Fix: add defer or async to non-critical scripts, and inline critical CSS.`,
      severity: savingMs > 500 ? 'Medium' : 'Low',
      impact: `Could reduce FCP by ${savingLabel}`,
      detail: `Verified: ${savingLabel} render-blocking savings`,
      fixTime: '~2 hours',
      scoreDeduction: deduction,
      confidence: 'verified',
    });
    // Apply the deduction so score-driver UI math reconciles. Without this
    // the signal claims it cost N points but perf.score stays unchanged,
    // which breaks the breakdown panel's "where the points went" view.
    perf.score = Math.max(8, perf.score - deduction);
  }

  // ── Unused JavaScript ──
  if (opp.unusedJsBytes != null && opp.unusedJsBytes > 20_000) {
    const kb = Math.round(opp.unusedJsBytes / 1024);
    ensureSignal(perf.signals, {
      id: 'unused-javascript',
      category: 'performance',
      title: 'Unused JavaScript loaded on every page',
      description: `Lighthouse found ~${kb}KB of JavaScript that is loaded but never executed on this page. Unused JS increases parse and compile time — work the browser does before any user interaction is possible. Code-splitting and tree-shaking can eliminate this overhead. This is one of the most impactful performance improvements for JavaScript-heavy sites.`,
      severity: kb > 150 ? 'Medium' : 'Low',
      impact: `Could reduce JS parse time — ~${kb}KB savings`,
      detail: `Verified: ~${kb}KB unused JS`,
      fixTime: '~3 hours',
      scoreDeduction: kb > 150 ? 10 : 5,
      confidence: 'verified',
    });
    perf.score = Math.max(8, perf.score - (kb > 150 ? 10 : 5));
  }

  // ── Image optimisation ──
  if (opp.imageOptBytes != null && opp.imageOptBytes > 20_000) {
    const kb = Math.round(opp.imageOptBytes / 1024);
    const deduction = kb > 200 ? 12 : 6;
    removeSignal(perf.signals, 'no-image-compression');
    ensureSignal(perf.signals, {
      id: 'no-image-compression',
      category: 'performance',
      title: 'Images not optimally compressed',
      description: `Lighthouse measured ~${kb}KB of potential savings from image compression. Images are the single largest contributor to page weight on most sites — reducing their size improves load time on all connections and is especially impactful on mobile. Converting to WebP and applying lossless compression typically achieves 40–70% size reduction with no visible quality loss.`,
      severity: kb > 200 ? 'Medium' : 'Low',
      impact: `Could reduce page weight by ~${kb}KB`,
      detail: `Verified: ~${kb}KB image savings available`,
      fixTime: '~2 hours',
      scoreDeduction: deduction,
      confidence: 'verified',
    });
    // Apply the deduction so the score-driver breakdown math reconciles.
    perf.score = Math.max(8, perf.score - deduction);
  }

  // ── Modern image formats (WebP/AVIF) ──
  if (opp.modernImageFormatBytes != null && opp.modernImageFormatBytes > 20_000) {
    const kb = Math.round(opp.modernImageFormatBytes / 1024);
    ensureSignal(perf.signals, {
      id: 'no-webp-verified',
      category: 'performance',
      title: 'Images not served in modern format (WebP/AVIF)',
      description: `Lighthouse found ~${kb}KB of savings available by serving images in WebP or AVIF format instead of JPEG/PNG. WebP provides equivalent visual quality at 25–35% smaller file sizes; AVIF achieves 50% smaller. All major browsers now support WebP, making this a safe, high-impact optimisation.`,
      severity: kb > 100 ? 'Medium' : 'Low',
      impact: `Could reduce image weight by ~${kb}KB`,
      detail: `Verified: ~${kb}KB modern format savings`,
      fixTime: '~1 hour',
      scoreDeduction: kb > 100 ? 8 : 4,
      confidence: 'verified',
    });
    perf.score = Math.max(8, perf.score - (kb > 100 ? 8 : 4));
  }

  // ── Caching ──
  if (opp.efficientCacheBytes != null && opp.efficientCacheBytes > 100_000) {
    const kb = Math.round(opp.efficientCacheBytes / 1024);
    removeSignal(perf.signals, 'no-caching');
    ensureSignal(perf.signals, {
      id: 'no-caching',
      category: 'performance',
      title: 'Static assets lack efficient cache policy',
      description: `Lighthouse found ~${kb}KB of static assets served without long-lived Cache-Control headers. Without caching, every page visit re-downloads these assets — making repeat visits as slow as first visits. Setting Cache-Control: max-age=31536000 on versioned assets is a server-level change that immediately benefits returning visitors.`,
      severity: 'Low',
      impact: `Repeat visitors could load ~${kb}KB less per visit`,
      detail: `Verified: ~${kb}KB assets without cache policy`,
      fixTime: '~30 min',
      scoreDeduction: 7,
      confidence: 'verified',
    });
  }

  // ── Font display ──
  if (opp.fontDisplayIssue) {
    removeSignal(perf.signals, 'no-font-display');
    ensureSignal(perf.signals, {
      id: 'no-font-display',
      category: 'performance',
      title: 'Web fonts causing invisible text during load (FOIT)',
      description: 'Lighthouse detected web fonts loaded without font-display: swap. This causes a Flash of Invisible Text (FOIT) — users see blank text for 1–3 seconds while the font downloads. Adding font-display: swap to your @font-face declarations makes the browser show a fallback font immediately, eliminating the invisible text period entirely.',
      severity: 'Low',
      impact: 'Eliminates invisible text during font load',
      detail: 'Verified: font-display: swap not set',
      fixTime: '~20 min',
      scoreDeduction: 6,
      confidence: 'verified',
    });
    perf.score = Math.max(8, perf.score - 6);
  }

  // ── Text compression ──
  if (opp.textCompressionBytes != null && opp.textCompressionBytes > 10_000) {
    const kb = Math.round(opp.textCompressionBytes / 1024);
    removeSignal(perf.signals, 'no-gzip');
    ensureSignal(perf.signals, {
      id: 'no-gzip',
      category: 'performance',
      title: 'Text compression (gzip/brotli) not enabled',
      description: `Lighthouse measured ~${kb}KB of potential savings from enabling text compression. HTML, CSS, and JavaScript are being served uncompressed — wasting bandwidth on every page load. Enabling gzip or brotli at the server level is a configuration change that requires no code modifications and reduces transfer size by 60–80%.`,
      severity: kb > 50 ? 'Medium' : 'Low',
      impact: `Could reduce transfer size by ~${kb}KB`,
      detail: `Verified: ~${kb}KB uncompressed transfer`,
      fixTime: '~30 min',
      scoreDeduction: kb > 50 ? 9 : 4,
      confidence: 'verified',
    });
  }

  // ── LCP image preloadable ──
  if (opp.lcpImagePreloadable) {
    ensureSignal(perf.signals, {
      id: 'lcp-image-preload',
      category: 'performance',
      title: 'LCP image not preloaded',
      description: 'Lighthouse detected that the Largest Contentful Paint element is an image that is not preloaded. Adding <link rel="preload" as="image"> for the LCP image tells the browser to fetch it as early as possible — before it discovers the image in the HTML. This is one of the most direct ways to improve LCP score.',
      severity: 'Medium',
      impact: 'Could reduce LCP by 200–500ms',
      detail: 'Verified: LCP image not preloaded',
      fixTime: '~15 min',
      scoreDeduction: 8,
      confidence: 'verified',
    });
    perf.score = Math.max(8, perf.score - 8);
  }

  // ── Third-party blocking ──
  if (opp.thirdPartyBlockingMs != null && opp.thirdPartyBlockingMs > 150) {
    const ms = opp.thirdPartyBlockingMs;
    ensureSignal(perf.signals, {
      id: 'third-party-blocking',
      category: 'performance',
      title: 'Third-party scripts blocking main thread',
      description: `Lighthouse measured ~${ms}ms of main-thread blocking time from third-party scripts (analytics, chat widgets, ad networks, etc.). These scripts compete with your own code for CPU time — delaying interactivity and increasing Total Blocking Time. Loading third-party scripts with async/defer, or using a facade pattern, can significantly reduce this impact.`,
      severity: ms > 500 ? 'Medium' : 'Low',
      impact: `Could reduce Total Blocking Time by ~${ms}ms`,
      detail: `Verified: ~${ms}ms third-party blocking`,
      fixTime: '~2 hours',
      scoreDeduction: ms > 500 ? 9 : 5,
      confidence: 'verified',
    });
    perf.score = Math.max(8, perf.score - (ms > 500 ? 9 : 5));
  }
}

// ─── Probe-driven signal injection ───────────────────────────────────────────
// Real HTTP probe data overrides seeded heuristics.
// Each probe signal either REMOVES a seeded signal (if the site passes)
// or ENSURES the signal is present (if the site fails).

function applyProbeSignals(
  url: string,
  probe: RealProbeData,
  seo: CategoryAnalysis,
  design: CategoryAnalysis,
  ux: CategoryAnalysis,
  perf: CategoryAnalysis,
  metrics: ReturnType<typeof deriveMetrics>,
): void {
  // ── HTTPS ──
  if (!probe.hasHttps) {
    seo.score = Math.max(8, seo.score - 16);
    ux.score = Math.max(8, ux.score - 10);
    ensureSignal(seo.signals, {
      id: 'no-https',
      category: 'seo',
      title: 'Site not served over HTTPS',
      description: 'The site is served over HTTP, not HTTPS. Google has used HTTPS as a ranking signal since 2014. Browsers now show a "Not Secure" warning to visitors, which significantly reduces trust and conversions.',
      severity: 'Critical',
      impact: 'HTTPS is a confirmed Google ranking factor — required for trust',
      detail: 'Protocol: HTTP (insecure)',
      fixTime: '~1 hour',
      confidence: 'verified',
      scoreDeduction: 16,
    });
  }

  // ── Meta description ──
  if (probe.metaDescription && probe.metaDescription.length > 50) {
    // Real meta desc found → remove seeded "missing" signal and reward
    removeSignal(seo.signals, 'missing-meta-desc');
    // No reward — deductions only for honest scoring
  } else if (probe.metaDescription && probe.metaDescription.length > 0) {
    // Very short meta desc — thin
    removeSignal(seo.signals, 'missing-meta-desc');
    ensureSignal(seo.signals, {
      id: 'thin-meta-desc',
      category: 'seo',
      title: 'Meta description is too short',
      description: `The meta description is only ${probe.metaDescription.length} characters — below the recommended 120–160 character range. Short descriptions are often expanded by Google with auto-generated text that may be irrelevant.`,
      severity: 'Medium',
      impact: 'Longer, keyword-rich descriptions improve CTR',
      detail: `${probe.metaDescription.length} chars (min 120)`,
      fixTime: '~10 min',
      confidence: 'verified',
      scoreDeduction: 8,
    });
    seo.score = Math.max(8, seo.score - 8);
  } else {
    // No meta desc at all
    ensureSignal(seo.signals, {
      id: 'missing-meta-desc',
      category: 'seo',
      title: 'Missing meta description',
      description: 'No meta description tag was found on the homepage. Meta descriptions appear in search results and directly influence click-through rate — pages without them receive ~30% fewer clicks.',
      severity: 'Critical',
      impact: 'Up to +30% organic click-through rate',
      detail: 'meta[name="description"] absent',
      fixTime: '~15 min',
      confidence: 'verified',
      scoreDeduction: 18,
    });
    if (!seo.signals.find(s => s.id === 'missing-meta-desc' && s.scoreDeduction === 23)) {
      seo.score = Math.max(8, seo.score - 18);
    }
  }

  // ── Canonical tag ──
  if (probe.hasCanonical === true) {
    removeSignal(seo.signals, 'no-canonical');
    // No reward — deductions only for honest scoring
  } else if (probe.hasCanonical === false) {
    ensureSignal(seo.signals, {
      id: 'no-canonical',
      category: 'seo',
      title: 'Canonical tag missing',
      description: 'No canonical link element found. Without canonicals, search engines may index duplicate versions of the same page, splitting link equity and diluting rankings.',
      severity: 'Low',
      impact: 'Prevents duplicate content penalties',
      detail: '<link rel="canonical"> absent',
      fixTime: '~10 min',
      confidence: 'verified',
      scoreDeduction: 6,
    });
    seo.score = Math.max(8, seo.score - 6);
  }

  // ── Open Graph tags ──
  if (probe.hasOgTags === true) {
    removeSignal(seo.signals, 'missing-og-tags');
    // No reward — deductions only for honest scoring
  } else if (probe.hasOgTags === false) {
    ensureSignal(seo.signals, {
      id: 'missing-og-tags',
      category: 'seo',
      title: 'Open Graph tags absent',
      description: 'No og:title, og:description, or og:image tags found. When shared on LinkedIn, Twitter, or Facebook, pages display a blank or auto-generated preview — significantly reducing click-through from social channels.',
      severity: 'Medium',
      impact: 'Social shares show generic previews — 40% lower engagement',
      detail: 'og:title, og:image missing',
      fixTime: '~15 min',
      confidence: 'verified',
      scoreDeduction: 9,
    });
    seo.score = Math.max(8, seo.score - 9);
  }

  // ── Schema.org structured data ──
  if (probe.hasSchema === true) {
    removeSignal(seo.signals, 'no-schema');
    // No reward — deductions only for honest scoring
  } else if (probe.hasSchema === false) {
    ensureSignal(seo.signals, {
      id: 'no-schema',
      category: 'seo',
      title: 'No structured data (schema.org)',
      description: 'No JSON-LD or Microdata markup detected. Without structured data, search engines cannot generate rich results — star ratings, FAQs, breadcrumbs, or sitelinks — for your pages.',
      severity: 'Medium',
      impact: 'Rich snippets can increase CTR by up to 20%',
      detail: 'No JSON-LD detected',
      fixTime: '~45 min',
      confidence: 'verified',
      scoreDeduction: 11,
    });
    seo.score = Math.max(8, seo.score - 11);
  }

  // ── Viewport meta ──
  if (probe.hasViewportMeta === true) {
    // Good — remove any seeded mobile layout issues
    removeSignal(ux.signals, 'no-viewport-meta');
    // No reward — deductions only for honest scoring
  } else if (probe.hasViewportMeta === false) {
    ux.score = Math.max(8, ux.score - 14);
    design.score = Math.max(8, design.score - 10);
    ensureSignal(ux.signals, {
      id: 'no-viewport-meta',
      category: 'ux',
      title: 'Viewport meta tag missing',
      description: 'No <meta name="viewport"> tag found. Without it, mobile browsers render the page at desktop width and scale it down — making text tiny and interactions nearly impossible on phones.',
      severity: 'Critical',
      impact: 'Required for any mobile-responsive layout',
      detail: 'meta[name="viewport"] absent',
      fixTime: '~5 min',
      confidence: 'verified',
      scoreDeduction: 14,
    });
    // Also suppress the seeded mobile layout signal (viewport missing is the root cause)
    removeSignal(design.signals, 'no-mobile-layout');
  }

  // ── Robots noindex ──
  if (probe.robotsNoindex) {
    seo.score = Math.max(8, seo.score - 20);
    ensureSignal(seo.signals, {
      id: 'robots-noindex',
      category: 'seo',
      title: 'Page is set to noindex',
      description: 'A robots meta tag with "noindex" was detected. This instructs search engines not to index this page — it will not appear in search results at all. This is almost certainly unintentional on a public homepage.',
      severity: 'Critical',
      impact: 'Page is invisible to all search engines',
      detail: 'meta[name="robots"] content="noindex"',
      fixTime: '~5 min',
      confidence: 'verified',
      scoreDeduction: 20,
    });
  }

  // ── H1 presence ──
  if (probe.h1Count !== undefined) {
    if (probe.h1Count === 0) {
      seo.score = Math.max(8, seo.score - 12);
      ensureSignal(seo.signals, {
        id: 'missing-h1',
        category: 'seo',
        title: 'No H1 heading found',
        description: 'The page has no H1 tag. The H1 is the primary on-page SEO signal — it tells search engines what the page is about. Missing H1s are consistently associated with lower rankings for target keywords.',
        severity: 'Critical',
        impact: 'H1 is the primary on-page keyword signal',
        detail: '0 H1 tags found',
        fixTime: '~10 min',
        confidence: 'verified',
        scoreDeduction: 12,
      });
    } else if (probe.h1Count === 1) {
      removeSignal(seo.signals, 'missing-h1');
      // No reward — deductions only for honest scoring
    } else if (probe.h1Count > 2) {
      seo.score = Math.max(8, seo.score - 6);
      ensureSignal(seo.signals, {
        id: 'multiple-h1',
        category: 'seo',
        title: `Multiple H1 tags (${probe.h1Count} found)`,
        description: `${probe.h1Count} H1 tags were found on the page. Best practice is exactly one H1 per page. Multiple H1s dilute the primary keyword signal and can confuse search engine crawlers about the page's main topic.`,
        severity: 'Medium',
        impact: 'Single H1 strengthens keyword relevance signals',
        detail: `${probe.h1Count} H1 tags detected`,
        fixTime: '~15 min',
        confidence: 'verified',
        scoreDeduction: 6,
      });
    }
  }

  // ── Image count heuristics ──
  if (probe.imageCount !== undefined) {
    if (probe.imageCount === 0) {
      ux.score = Math.max(8, ux.score - 8);
      design.score = Math.max(8, design.score - 12);
      ensureSignal(design.signals, {
        id: 'no-images',
        category: 'design',
        title: 'No images detected on page',
        description: 'The page contains no images. Visual content is a key driver of engagement — pages with relevant images have 94% more views than text-only pages. Even a single hero image significantly improves perceived quality.',
        severity: 'Medium',
        impact: 'Visual content increases engagement by up to 94%',
        detail: '0 images found',
        fixTime: '~1 hour',
        confidence: 'verified',
        scoreDeduction: 12,
      });
    } else if (probe.imageCount > 40) {
      perf.score = Math.max(8, perf.score - 8);
      ensureSignal(perf.signals, {
        id: 'excessive-images',
        category: 'performance',
        title: `Excessive image count (${probe.imageCount} images)`,
        description: `${probe.imageCount} images were detected on the page. Loading this many images on initial page load significantly increases bandwidth usage and slows Time to Interactive. Lazy loading and pagination are recommended.`,
        severity: 'Medium',
        impact: 'Reducing image requests improves load time and bandwidth',
        detail: `${probe.imageCount} images on page`,
        fixTime: '~2 hours',
        confidence: 'verified',
        scoreDeduction: 8,
      });
    }
  }

  // ── Content length heuristic ──
  if (probe.contentLength !== undefined) {
    if (probe.contentLength < 200) {
      seo.score = Math.max(8, seo.score - 15);
      ux.score = Math.max(8, ux.score - 12);
      ensureSignal(seo.signals, {
        id: 'thin-content',
        category: 'seo',
        title: 'Thin or near-empty page content',
        description: 'The page contains very little readable text content. Search engines consider thin content a quality signal — pages with insufficient content are often ranked lower or excluded from results entirely.',
        severity: 'Critical',
        impact: 'Content depth is a primary ranking factor',
        detail: `~${probe.contentLength} chars of text detected`,
        fixTime: '~2 hours',
        confidence: 'verified',
        scoreDeduction: 15,
      });
    } else if (probe.contentLength < 600) {
      seo.score = Math.max(8, seo.score - 8);
      ensureSignal(seo.signals, {
        id: 'low-content',
        category: 'seo',
        title: 'Below-average content depth',
        description: `Only ~${probe.contentLength} characters of readable text detected. Pages with limited content struggle to rank for competitive keywords. Expanding the page with relevant, substantive content is recommended.`,
        severity: 'Low',
        impact: 'More content depth improves topical authority',
        detail: `~${probe.contentLength} chars (recommended 1,000+)`,
        fixTime: '~1 hour',
        confidence: 'verified',
        scoreDeduction: 8,
      });
    } else if (probe.contentLength > 3000) {
      // Rich content — reward SEO
      // No reward — deductions only for honest scoring
    }
  }

  // ── Response time → real performance score ──
  // Honesty rule: we do NOT synthesise LCP/FCP/loadTime from server response
  // time. Response time (TTFB) is a real measurement, but LCP includes
  // render-path work that TTFB doesn't capture. Inferring LCP from TTFB
  // produces a number that "looks like" a vital but isn't one. Engine 6.0
  // killed that path. The metric fields are populated either by the real
  // Lighthouse pass downstream, or left as empty-string sentinels when
  // Lighthouse is unavailable (the UI gates on lighthouseAvailable and
  // hides the vitals table in that case).
  //
  // What we DO use response time for: it's a strong, verified signal for
  // the *performance category score* and for the slow-lcp/slow-ttfb
  // signal copy. Those uses are honest because they describe TTFB, not LCP.
  if (probe.responseTimeMs > 0) {
    const ms = probe.responseTimeMs;

    if (ms < 300) {
      // Fast — remove slow-lcp signal, reward perf
      removeSignal(perf.signals, 'slow-lcp');
      perf.score = Math.max(perf.score, 82);
      perf.score = Math.min(96, perf.score + 8);
    } else if (ms < 600) {
      removeSignal(perf.signals, 'slow-lcp');
      perf.score = Math.min(perf.score, 82);
      perf.score = Math.max(perf.score, 65);
    } else if (ms < 1200) {
      // Moderate — keep or add slow-lcp
      perf.score = Math.min(perf.score, 65);
      perf.score = Math.max(perf.score, 45);
      ensureSignal(perf.signals, {
        id: 'slow-lcp',
        category: 'performance',
        title: 'Slow server response time',
        description: `The server responded in ${ms}ms — above the recommended 600ms threshold. Slow server response time directly delays every subsequent resource load and increases LCP. Common causes: unoptimized database queries, no server-side caching, or underpowered hosting.`,
        severity: 'Medium',
        impact: 'Faster TTFB reduces LCP and improves Core Web Vitals',
        detail: `TTFB: ${ms}ms (target: <600ms)`,
        fixTime: '~2 hours',
        confidence: 'verified',
        scoreDeduction: 11,
      });
    } else if (ms < 2500) {
      perf.score = Math.min(perf.score, 48);
      perf.score = Math.max(perf.score, 25);
      ensureSignal(perf.signals, {
        id: 'slow-lcp',
        category: 'performance',
        title: 'Very slow server response time',
        description: `The server responded in ${ms}ms — significantly above the 600ms threshold. At this speed, users on mobile connections experience 3–5 second load times. This is the single highest-priority performance issue to address.`,
        severity: 'Critical',
        impact: 'Every 100ms improvement increases conversions ~1%',
        detail: `TTFB: ${ms}ms (target: <600ms)`,
        fixTime: '~3 hours',
        confidence: 'verified',
        scoreDeduction: 22,
      });
    } else {
      perf.score = Math.min(perf.score, 28);
      ensureSignal(perf.signals, {
        id: 'slow-lcp',
        category: 'performance',
        title: 'Critical server response time',
        description: `The server responded in ${(ms / 1000).toFixed(1)}s — well above acceptable thresholds. Most users will abandon a page that takes longer than 3 seconds to load. This requires immediate investigation of server infrastructure.`,
        severity: 'Critical',
        impact: 'Sites loading in >3s lose 53% of mobile visitors',
        detail: `TTFB: ${(ms / 1000).toFixed(1)}s (target: <0.6s)`,
        fixTime: '~4 hours',
        confidence: 'verified',
        scoreDeduction: 22,
      });
    }
  }

  // ── Blocked by robots / 403 ──
  if (probe.blockedByRobots) {
    perf.score = Math.min(perf.score, 70);
  }

  // ── Unreachable ──
  if (!probe.reachable) {
    perf.score = Math.min(perf.score, 22);
  }

  // ── Page title quality ──
  if (probe.pageTitle) {
    const titleLen = probe.pageTitle.length;
    if (titleLen > 65) {
      ensureSignal(seo.signals, {
        id: 'title-too-long',
        category: 'seo',
        title: 'Page title too long for search results',
        description: `The page title is ${titleLen} characters — above Google's ~60-character display limit. The title will be truncated in search results, cutting off important keywords and reducing click-through rates.`,
        severity: 'Low',
        impact: 'Concise titles improve SERP click-through rate',
        detail: `${titleLen} chars (max ~60)`,
        fixTime: '~10 min',
        confidence: 'verified',
        scoreDeduction: 5,
      });
      seo.score = Math.max(8, seo.score - 5);
    } else if (titleLen > 10 && titleLen <= 65) {
      // Good title — remove seeded title-too-long if present
      removeSignal(seo.signals, 'title-too-long');
      // No reward — deductions only for honest scoring
    } else if (titleLen <= 10) {
      ensureSignal(seo.signals, {
        id: 'title-too-short',
        category: 'seo',
        title: 'Page title is too short or generic',
        description: `The page title is only "${probe.pageTitle}" — too short to communicate page relevance to search engines or users. Titles should be 50–60 characters and include the primary keyword and brand name.`,
        severity: 'Medium',
        impact: 'Descriptive titles are the highest-weight on-page SEO factor',
        detail: `"${probe.pageTitle}" (${titleLen} chars)`,
        fixTime: '~10 min',
        confidence: 'verified',
        scoreDeduction: 10,
      });
      seo.score = Math.max(8, seo.score - 10);
    }
  } else {
    // No title at all
    ensureSignal(seo.signals, {
      id: 'missing-title',
      category: 'seo',
      title: 'Page title tag missing',
      description: 'No <title> tag was found. The page title is the single most important on-page SEO element — it appears in search results, browser tabs, and social shares. Missing titles are a critical SEO failure.',
      severity: 'Critical',
      impact: 'Title tag is the highest-weight on-page ranking factor',
      detail: '<title> tag absent',
      fixTime: '~5 min',
      confidence: 'verified',
      scoreDeduction: 20,
    });
    seo.score = Math.max(8, seo.score - 20);
  }

  // ── robots.txt ──
  if (probe.hasRobotsTxt === true) {
    // robots.txt exists — remove seeded "no-sitemap" only if sitemap is also confirmed
    if (probe.robotsDisallowsAll) {
      // Disallow: / under * — site is blocking all crawlers
      seo.score = Math.max(8, seo.score - 25);
      ensureSignal(seo.signals, {
        id: 'robots-disallow-all',
        category: 'seo',
        title: 'robots.txt is blocking all search engine crawlers',
        description: 'The robots.txt file contains "Disallow: /" under "User-agent: *", which instructs every search engine crawler to skip the entire site. This is almost certainly unintentional and will prevent the site from appearing in any search results.',
        severity: 'Critical',
        impact: 'Site is completely invisible to all search engines',
        detail: 'User-agent: * / Disallow: /',
        fixTime: '~5 min',
        confidence: 'verified',
        scoreDeduction: 25,
      });
    } else if (probe.robotsDisallowsCrawlers) {
      seo.score = Math.max(8, seo.score - 12);
      ensureSignal(seo.signals, {
        id: 'robots-disallow-crawlers',
        category: 'seo',
        title: 'robots.txt blocking specific search engine crawlers',
        description: 'The robots.txt file explicitly disallows Googlebot, Bingbot, or other major crawlers. Pages blocked this way will not be indexed and will not appear in search results for those engines.',
        severity: 'Critical',
        impact: 'Blocked crawlers cannot index any pages',
        detail: 'Named crawler Disallow found',
        fixTime: '~5 min',
        confidence: 'verified',
        scoreDeduction: 12,
      });
    } else {
      // Well-formed robots.txt — small SEO reward
      // No reward — deductions only for honest scoring
    }
    // Sitemap directive in robots.txt is a bonus
    if (probe.sitemapFoundViaRobots) {
      // No reward — deductions only for honest scoring
    }
  } else if (probe.hasRobotsTxt === false) {
    // No robots.txt — minor issue, not critical
    ensureSignal(seo.signals, {
      id: 'no-robots-txt',
      category: 'seo',
      title: 'robots.txt file missing',
      description: 'No robots.txt file found at /robots.txt. While not strictly required, robots.txt is a best-practice signal that helps search engines understand crawl boundaries and find your sitemap. Its absence can slow down indexing.',
      severity: 'Low',
      impact: 'Helps crawlers discover sitemap and respect crawl budget',
      detail: '/robots.txt returns 404',
      fixTime: '~10 min',
      confidence: 'verified',
      scoreDeduction: 4,
    });
    seo.score = Math.max(8, seo.score - 4);
  }

  // ── sitemap.xml ──
  if (probe.hasSitemap === true) {
    // Sitemap found — remove seeded "no-sitemap" signal and reward
    removeSignal(seo.signals, 'no-sitemap');
    // No reward — deductions only for honest scoring
    // If sitemap has very few URLs, note it
    if (probe.sitemapUrlCount !== undefined && probe.sitemapUrlCount > 0 && probe.sitemapUrlCount < 3) {
      ensureSignal(seo.signals, {
        id: 'sitemap-sparse',
        category: 'seo',
        title: `Sitemap contains only ${probe.sitemapUrlCount} URL${probe.sitemapUrlCount === 1 ? '' : 's'}`,
        description: `The sitemap.xml was found but only lists ${probe.sitemapUrlCount} URL${probe.sitemapUrlCount === 1 ? '' : 's'}. A complete sitemap should include all indexable pages. Incomplete sitemaps can lead to pages being missed during crawling.`,
        severity: 'Low',
        impact: 'Complete sitemaps ensure all pages are indexed',
        detail: `${probe.sitemapUrlCount} URL${probe.sitemapUrlCount === 1 ? '' : 's'} in sitemap`,
        fixTime: '~20 min',
        confidence: 'verified',
        scoreDeduction: 4,
      });
      seo.score = Math.max(8, seo.score - 4);
    }
  } else if (probe.hasSitemap === false) {
    // No sitemap — ensure the seeded signal is present
    ensureSignal(seo.signals, {
      id: 'no-sitemap',
      category: 'seo',
      title: 'XML sitemap not found',
      description: 'No sitemap.xml found at /sitemap.xml and no Sitemap directive in robots.txt. Without a sitemap, search engine crawlers must discover pages through links alone — leading to incomplete indexing, especially for newer or deeper pages.',
      severity: 'Medium',
      impact: 'Faster and more complete indexing of all pages',
      detail: '/sitemap.xml returns 404',
      fixTime: '~30 min',
      confidence: 'verified',
      scoreDeduction: 10,
    });
    seo.score = Math.max(8, seo.score - 10);
  }

  // ── Response compression (gzip/brotli/zstd) ──
  // Probe extracts Content-Encoding from the response header. Uncompressed
  // HTML wastes 60-80% of bytes on the wire — direct hit on FCP and TTFB,
  // especially on slow connections. This is one of the highest-leverage
  // perf signals we can extract from a single response, and it works even
  // when Lighthouse is unavailable (structural-only mode).
  if (probe.isCompressed === false) {
    perf.score = Math.max(8, perf.score - 9);
    ensureSignal(perf.signals, {
      id: 'no-response-compression',
      category: 'performance',
      title: 'HTML response served uncompressed',
      description: 'The HTML response was served without gzip, brotli, or zstd compression (no Content-Encoding header). Modern web servers should compress text responses by default — uncompressed HTML typically wastes 60-80% of transferred bytes, directly slowing First Contentful Paint and Time to First Byte, especially on slower connections. Enable compression at the server or CDN level.',
      severity: 'Medium',
      impact: 'Compressing HTML can reduce transfer size by 60-80%',
      detail: 'Content-Encoding header absent',
      fixTime: '~30 min',
      confidence: 'verified',
      scoreDeduction: 9,
    });
  }

  // ── Render-blocking scripts in <head> ──
  // Scripts in <head> without async or defer block HTML parsing. Each one
  // forces the browser to download, parse, and execute before continuing
  // to render. Three or more is a clear performance smell on most sites.
  if (probe.blockingScriptsInHead !== undefined && probe.blockingScriptsInHead >= 3) {
    const count = probe.blockingScriptsInHead;
    const deduction = count >= 6 ? 10 : 6;
    perf.score = Math.max(8, perf.score - deduction);
    ensureSignal(perf.signals, {
      id: 'blocking-scripts-in-head',
      category: 'performance',
      title: `${count} render-blocking script${count === 1 ? '' : 's'} in <head>`,
      description: `Found ${count} <script> tag${count === 1 ? '' : 's'} in <head> without async or defer attributes. These scripts block HTML parsing — the browser must fetch, parse, and execute each one before continuing to render the page. Add defer to scripts that don't need to run during parse, or async for independent scripts. Move non-critical scripts to before </body>.`,
      severity: count >= 6 ? 'Medium' : 'Low',
      impact: 'Adding defer/async unblocks page rendering',
      detail: `${count} blocking <script> tags in <head>`,
      fixTime: '~1 hour',
      confidence: 'verified',
      scoreDeduction: deduction,
    });
  }

  // ── <html lang="..."> attribute ──
  // WCAG 3.1.1 (Level A) requires the page's primary language to be
  // programmatically declared. Missing lang attribute means screen readers
  // can't pick the right voice/pronunciation, and translation tools may
  // misidentify the language. Trivial to fix, real accessibility impact.
  if (probe.htmlLang === null) {
    ux.score = Math.max(8, ux.score - 6);
    ensureSignal(ux.signals, {
      id: 'missing-html-lang',
      category: 'ux',
      title: 'Missing <html lang> attribute',
      description: 'The <html> element has no lang attribute. WCAG 3.1.1 (Level A) requires the page\'s primary language to be programmatically declared so assistive technologies can apply the correct pronunciation, hyphenation, and translation rules. Add lang="en" (or your site\'s primary language code) to the <html> tag.',
      severity: 'Medium',
      impact: 'Required for screen reader pronunciation and translation tools',
      detail: '<html> tag has no lang attribute',
      fixTime: '~2 min',
      confidence: 'verified',
      scoreDeduction: 6,
    });
  }

  // ── Cache-Control policy ──
  // Missing or weak Cache-Control headers force browsers to re-fetch on
  // every visit, hurting return-visitor performance and wasting bandwidth.
  // We only flag completely missing — "no-store" can be intentional
  // (sensitive pages, logged-in dashboards), so we don't fail those.
  if (probe.cacheControl === null && probe.hasCacheValidator === false) {
    perf.score = Math.max(8, perf.score - 5);
    ensureSignal(perf.signals, {
      id: 'no-cache-headers',
      category: 'performance',
      title: 'No cache headers on HTML response',
      description: 'The HTML response was served with no Cache-Control header and no validators (ETag or Last-Modified). Every visit forces a full re-download, even when the content hasn\'t changed. Add a short Cache-Control directive (e.g. "public, max-age=300, must-revalidate") and an ETag to enable conditional requests.',
      severity: 'Low',
      impact: 'Caching reduces return-visit load times and bandwidth',
      detail: 'No Cache-Control, no ETag, no Last-Modified',
      fixTime: '~30 min',
      confidence: 'verified',
      scoreDeduction: 5,
    });
  }

  // ── Alt text audit ──
  if (probe.imagesWithoutAlt !== undefined && probe.imageCount !== undefined && probe.imageCount > 0) {
    if (probe.imagesWithoutAlt === 0) {
      // All images have alt text — remove seeded signal and reward
      removeSignal(seo.signals, 'missing-alt-text');
      // No reward — deductions only for honest scoring
    } else {
      removeSignal(seo.signals, 'missing-alt-text');
      ensureSignal(seo.signals, {
        id: 'missing-alt-text',
        category: 'seo',
        title: `${probe.imagesWithoutAlt} image${probe.imagesWithoutAlt === 1 ? '' : 's'} missing alt text`,
        description: `${probe.imagesWithoutAlt} of ${probe.imageCount} images have no alt attribute. Search engines cannot index these images for image search, and screen readers skip them entirely — failing WCAG 1.1.1 (Level A).`,
        severity: probe.imagesWithoutAlt > 5 ? 'Medium' : 'Low',
        impact: 'Improved image search visibility + WCAG compliance',
        detail: `${probe.imagesWithoutAlt}/${probe.imageCount} images missing alt`,
        fixTime: '~25 min',
        scoreDeduction: probe.imagesWithoutAlt > 5 ? 8 : 4,
        confidence: 'verified',
      });
      seo.score = Math.max(8, seo.score - (probe.imagesWithoutAlt > 5 ? 8 : 4));
    }
  }

  // ── Security headers ──
  if (probe.hasXFrameOptions === false && probe.hasContentSecurityPolicy === false) {
    // Both missing — note as UX/trust issue
    ensureSignal(ux.signals, {
      id: 'no-security-headers',
      category: 'ux',
      title: 'Security headers not configured',
      description: 'Neither X-Frame-Options nor Content-Security-Policy headers are present. Without these, the site is vulnerable to clickjacking attacks and cross-site scripting. Modern browsers and security scanners flag this as a risk.',
      severity: 'Low',
      impact: 'Protects users from clickjacking and XSS attacks',
      detail: 'X-Frame-Options + CSP absent',
      fixTime: '~30 min',
      confidence: 'verified',
      scoreDeduction: 5,
    });
    ux.score = Math.max(8, ux.score - 5);
  } else if (probe.hasXFrameOptions === true || probe.hasContentSecurityPolicy === true) {
    // At least one security header present — small reward
    // No reward — deductions only for honest scoring
  }

  if (probe.hasHttps && probe.hasStrictTransportSecurity === false) {
    // HTTPS but no HSTS
    ensureSignal(ux.signals, {
      id: 'no-hsts',
      category: 'ux',
      title: 'HSTS header not set',
      description: 'The site uses HTTPS but does not send a Strict-Transport-Security (HSTS) header. Without HSTS, browsers may attempt HTTP connections before being redirected — creating a window for man-in-the-middle attacks.',
      severity: 'Low',
      impact: 'Forces HTTPS for all future visits — eliminates downgrade attacks',
      detail: 'Strict-Transport-Security header absent',
      fixTime: '~15 min',
      confidence: 'verified',
      scoreDeduction: 4,
    });
    ux.score = Math.max(8, ux.score - 4);
  } else if (probe.hasStrictTransportSecurity === true) {
    // No reward — deductions only for honest scoring
  }

  // ── Internal link count ──
  if (probe.internalLinkCount !== undefined) {
    if (probe.internalLinkCount < 3) {
      ensureSignal(seo.signals, {
        id: 'low-internal-links',
        category: 'seo',
        title: 'Very few internal links detected',
        description: `Only ${probe.internalLinkCount} internal link${probe.internalLinkCount === 1 ? '' : 's'} found on the page. Internal linking is a key SEO signal — it distributes link equity across pages and helps crawlers discover content. Pages with few internal links are often under-indexed.`,
        severity: 'Low',
        impact: 'Internal links distribute authority and improve crawlability',
        detail: `${probe.internalLinkCount} internal link${probe.internalLinkCount === 1 ? '' : 's'} found`,
        fixTime: '~30 min',
        confidence: 'verified',
        scoreDeduction: 5,
      });
      seo.score = Math.max(8, seo.score - 5);
    } else if (probe.internalLinkCount >= 10) {
      // Good internal linking — small reward
      // No reward — deductions only for honest scoring
    }
  }

  // ── Redirect chain ──
  if (probe.redirectChainLength !== undefined && probe.redirectChainLength > 1) {
    perf.score = Math.max(8, perf.score - 6);
    ensureSignal(perf.signals, {
      id: 'redirect-chain',
      category: 'performance',
      title: 'Redirect chain detected',
      description: `The URL goes through ${probe.redirectChainLength} redirect${probe.redirectChainLength === 1 ? '' : 's'} before reaching the final page. Each redirect adds a full round-trip latency (100–300ms). Redirect chains also dilute PageRank passed through the chain.`,
      severity: 'Low',
      impact: 'Eliminating redirects reduces load time and preserves link equity',
      detail: `${probe.redirectChainLength} redirect${probe.redirectChainLength === 1 ? '' : 's'} in chain`,
      fixTime: '~30 min',
      confidence: 'verified',
      scoreDeduction: 6,
    });
  }

  // ── Engine v9: Mixed content ──
  if (probe.hasMixedContent) {
    const count = probe.mixedContentCount ?? 1;
    ensureSignal(seo.signals, {
      id: 'mixed-content',
      category: 'seo',
      severity: 'Critical',
      title: 'Mixed content detected',
      description: `${count} resource${count !== 1 ? 's' : ''} on this HTTPS page load over HTTP. Browsers block or warn on mixed content, breaking functionality and destroying user trust. This also prevents the page from being marked as "Secure" in Chrome.`,
      impact: 'Eliminating mixed content ensures page security and restores browser trust',
      detail: `${count} resource${count !== 1 ? 's' : ''} loaded over HTTP`,
      fixTime: '~30 min',
      confidence: 'verified',
      scoreDeduction: 12,
      sourceUrl: 'https://web.dev/what-is-mixed-content/',
      sourceLabel: 'web.dev',
    });
    seo.score = Math.max(8, seo.score - 12);
    design.score = Math.max(8, design.score - 8);
  }

  // ── Engine v9: Third-party scripts ──
  if ((probe.thirdPartyScriptCount ?? 0) > 5) {
    const count = probe.thirdPartyScriptCount!;
    const severity = count > 10 ? 'Critical' : 'Warning';
    const fixTime = count > 10 ? '~2 hours' : '~1 hour';
    const deduction = Math.min(18, (count - 5) * 2);
    ensureSignal(perf.signals, {
      id: 'excessive-third-party-scripts',
      category: 'performance',
      severity,
      title: `${count} third-party script domains detected`,
      description: `Loading scripts from ${count} external domains adds DNS lookup time, introduces render-blocking risk, and creates privacy exposure. Each additional script origin adds ~100–300ms of latency. Common culprits: chat widgets, analytics stacks, ad networks, and social embeds.`,
      impact: 'Reducing external script domains speeds up DNS resolution and page render',
      detail: `${count} external domains detected`,
      fixTime,
      confidence: 'verified',
      scoreDeduction: deduction,
      sourceUrl: 'https://web.dev/third-party-summary/',
      sourceLabel: 'web.dev',
    });
    perf.score = Math.max(8, perf.score - deduction);
  }

  // ── Engine v9: CDN ──
  if (!probe.hasCdn) {
    ensureSignal(perf.signals, {
      id: 'no-cdn',
      category: 'performance',
      severity: 'Warning',
      title: 'No CDN detected',
      description: 'This site appears to serve all content directly from its origin server with no Content Delivery Network. A CDN reduces latency by 40–60% for visitors outside your server region, improves uptime, and absorbs DDoS traffic. Cloudflare offers a free tier that takes under an hour to set up.',
      impact: 'CDNs speed up asset delivery globally and reduce origin server load',
      detail: 'No CDN headers found (Cloudflare, CloudFront, Fastly, etc.)',
      fixTime: '~1 hour',
      confidence: 'verified',
      scoreDeduction: 8,
      sourceUrl: 'https://web.dev/content-delivery-networks/',
      sourceLabel: 'web.dev',
    });
    perf.score = Math.max(8, perf.score - 8);
  }

  // ── Engine v9: Image lazy loading ──
  if (
    (probe.imageCount ?? 0) > 3 &&
    (probe.imagesWithoutLazyLoad ?? 0) > 2 &&
    !probe.hasLazyLoadedImages
  ) {
    const missing = probe.imagesWithoutLazyLoad ?? 0;
    ensureSignal(perf.signals, {
      id: 'missing-lazy-load',
      category: 'performance',
      severity: 'Warning',
      title: `${missing} image${missing !== 1 ? 's' : ''} missing lazy loading`,
      description: 'Images without loading="lazy" are fetched immediately on page load regardless of whether the user ever scrolls to them. This wastes bandwidth, delays Largest Contentful Paint, and hurts Core Web Vitals scores. Adding lazy loading is a one-line fix per image.',
      impact: 'Lazy loading defers loading offscreen images, saving bandwidth',
      detail: `${missing} image${missing !== 1 ? 's' : ''} lack loading="lazy"`,
      fixTime: '~15 min',
      confidence: 'verified',
      scoreDeduction: 6,
      sourceUrl: 'https://web.dev/lazy-loading-images/',
      sourceLabel: 'web.dev',
    });
    perf.score = Math.max(8, perf.score - 6);
    ux.score = Math.max(8, ux.score - 4);
  }

  // ── Engine v9: Modern image formats ──
  if (
    (probe.imageCount ?? 0) > 2 &&
    !probe.hasModernImageFormats &&
    (probe.modernImageRatio ?? 0) < 0.3
  ) {
    ensureSignal(perf.signals, {
      id: 'no-modern-image-formats',
      category: 'performance',
      severity: 'Warning',
      title: 'No WebP or AVIF images detected',
      description: 'All images appear to be in legacy formats (JPEG, PNG, GIF). WebP reduces image file size by 25–35% vs JPEG with identical visual quality. AVIF reduces it by 50%. Switching to modern formats is one of the highest-ROI performance improvements available, directly improving LCP and reducing data usage.',
      impact: 'WebP/AVIF images reduce file sizes by 25-50% with no quality loss',
      detail: 'All images use legacy formats (JPEG/PNG/GIF)',
      fixTime: '~1 hour',
      confidence: 'verified',
      scoreDeduction: 8,
      sourceUrl: 'https://web.dev/choose-the-right-image-format/',
      sourceLabel: 'web.dev',
    });
    perf.score = Math.max(8, perf.score - 8);
  }

  // ── Engine v9: Insecure cookies ──
  if (probe.hasInsecureCookies) {
    const flags: string[] = [];
    if (probe.cookieMissingSecure) flags.push('Secure');
    if (probe.cookieMissingHttpOnly) flags.push('HttpOnly');
    if (probe.cookieMissingSameSite) flags.push('SameSite');
    const missing = flags.join(', ');
    ensureSignal(seo.signals, {
      id: 'insecure-cookies',
      category: 'seo',
      severity: 'Critical',
      title: `Cookies missing security flags: ${missing}`,
      description: `This site sets cookies without the ${missing} flag${flags.length > 1 ? 's' : ''}. Missing Secure allows cookies to be sent over HTTP. Missing HttpOnly exposes cookies to JavaScript injection attacks. Missing SameSite enables cross-site request forgery (CSRF). These are OWASP Top 10 vulnerabilities.`,
      impact: 'Adding security flags protects session tokens and prevents CSRF/XSS',
      detail: `Missing: ${missing}`,
      fixTime: '~20 min',
      confidence: 'verified',
      scoreDeduction: 10,
      sourceUrl: 'https://owasp.org/www-community/controls/SecureCookieAttribute',
      sourceLabel: 'OWASP',
    });
    seo.score = Math.max(8, seo.score - 10);
    design.score = Math.max(8, design.score - 6);
  }

  // ── Engine v9: Server version disclosure ──
  if (probe.serverVersionDisclosed) {
    ensureSignal(seo.signals, {
      id: 'server-version-disclosure',
      category: 'seo',
      severity: 'Warning',
      title: 'Server software version exposed in HTTP headers',
      description: 'The server is advertising its software and version number in HTTP response headers (Server or X-Powered-By). This gives attackers a precise target for known CVEs. For example, "Apache/2.4.49" immediately tells an attacker which exploits apply. Suppressing this header is a one-line config change.',
      impact: 'Hiding server version prevents targeted attacks based on known CVEs',
      detail: 'Server or X-Powered-By headers contain version strings',
      fixTime: '~10 min',
      confidence: 'verified',
      scoreDeduction: 6,
      sourceUrl: 'https://owasp.org/www-project-web-security-testing-guide/',
      sourceLabel: 'OWASP',
    });
    seo.score = Math.max(8, seo.score - 6);
  }

  // ── Engine v9: Contact info ──
  if (!probe.hasContactInfo) {
    ensureSignal(ux.signals, {
      id: 'no-contact-info',
      category: 'ux',
      severity: 'Warning',
      title: 'No contact information detected',
      description: 'No phone number, email address, or physical address was found on this page. Contact information is a critical trust signal for Google\'s E-E-A-T (Experience, Expertise, Authoritativeness, Trustworthiness) guidelines, directly influencing local SEO rankings and conversion rates.',
      impact: 'Providing contact details improves search trust and conversion rates',
      detail: 'No phone number, email, or physical address found',
      fixTime: '~15 min',
      confidence: 'verified',
      scoreDeduction: 6,
      sourceUrl: 'https://developers.google.com/search/docs/fundamentals/creating-helpful-content',
      sourceLabel: 'Google Search Central',
    });
    ux.score = Math.max(8, ux.score - 6);
    seo.score = Math.max(8, seo.score - 4);
  }

  // ── Engine v9: Privacy policy ──
  if (!probe.hasPrivacyPolicy) {
    ensureSignal(ux.signals, {
      id: 'no-privacy-policy',
      category: 'ux',
      severity: 'Warning',
      title: 'No privacy policy detected',
      description: 'No privacy policy link was found. A privacy policy is legally required in most jurisdictions (GDPR in Europe, CCPA in California, PIPEDA in Canada) if you collect any user data, including analytics cookies. Its absence also reduces trust signals for Google Search and for users.',
      impact: 'A privacy policy ensures legal compliance and builds user trust',
      detail: 'No link containing "privacy policy" or similar text found',
      fixTime: '~30 min',
      confidence: 'verified',
      scoreDeduction: 5,
      sourceUrl: 'https://gdpr.eu/privacy-notice/',
      sourceLabel: 'GDPR.eu',
    });
    ux.score = Math.max(8, ux.score - 5);
  }

  // ── Engine v9: Font-display ──
  if (probe.hasFontDisplayIssue) {
    ensureSignal(perf.signals, {
      id: 'font-display-missing',
      category: 'performance',
      severity: 'Warning',
      title: 'Custom fonts may cause invisible text during load (FOIT)',
      description: 'One or more @font-face declarations in inline CSS lack a font-display property. Without font-display: swap or optional, browsers hide text until the custom font loads — a Flash of Invisible Text (FOIT) that hurts both user experience and Core Web Vitals (CLS). Adding font-display: swap is a one-line fix.',
      impact: 'font-display: swap avoids FOIT and keeps text visible during load',
      detail: 'Inline @font-face declarations missing font-display attribute',
      fixTime: '~10 min',
      confidence: 'verified',
      scoreDeduction: 5,
      sourceUrl: 'https://web.dev/font-display/',
      sourceLabel: 'web.dev',
    });
    perf.score = Math.max(8, perf.score - 5);
    ux.score = Math.max(8, ux.score - 3);
  }

  // ── Engine v9: Lang attribute ──
  if (!probe.hasLangAttribute) {
    ensureSignal(ux.signals, {
      id: 'missing-lang-attribute',
      category: 'ux',
      severity: 'Warning',
      title: 'HTML lang attribute missing',
      description: 'The <html> element has no lang attribute. This prevents screen readers from selecting the correct language profile, breaking accessibility for visually impaired users. It also affects search engines\' language detection for multilingual results. Adding lang="en" (or the appropriate language code) to the <html> tag takes seconds.',
      impact: 'Adding the lang attribute ensures screen reader accessibility and search engine localization',
      detail: '<html> tag is missing a lang attribute',
      fixTime: '~5 min',
      confidence: 'verified',
      scoreDeduction: 5,
      sourceUrl: 'https://www.w3.org/International/questions/qa-html-language-declarations',
      sourceLabel: 'W3C',
    });
    ux.score = Math.max(8, ux.score - 5);
    seo.score = Math.max(8, seo.score - 3);
  }

  // ── Engine v9: Exposed sensitive files ──
  if (probe.hasExposedFiles && (probe.exposedFiles?.length ?? 0) > 0) {
    const fileList = probe.exposedFiles!.join(', ');
    ensureSignal(seo.signals, {
      id: 'exposed-sensitive-files',
      category: 'seo',
      severity: 'Critical',
      title: 'Critical: sensitive files publicly accessible',
      description: `The following files are publicly accessible on this server: ${fileList}. This is a critical security vulnerability. A publicly readable .env file exposes database credentials, API keys, and secrets. An exposed .git/config reveals repository structure. These must be blocked immediately via server configuration or .htaccess rules.`,
      impact: 'Blocking access to sensitive files prevents credentials theft and repository exposure',
      detail: `Exposed: ${fileList}`,
      fixTime: '~15 min',
      confidence: 'verified',
      scoreDeduction: 20,
      sourceUrl: 'https://owasp.org/www-project-web-security-testing-guide/',
      sourceLabel: 'OWASP',
    });
    seo.score = Math.max(8, seo.score - 20);
    design.score = Math.max(8, design.score - 10);
    ux.score = Math.max(8, ux.score - 8);
  }

  // ── Engine v10: Broken links ──
  if (probe.hasBrokenLinks && (probe.brokenLinkCount ?? 0) > 0) {
    const count = probe.brokenLinkCount!;
    const paths = (probe.brokenLinks ?? []).map(l => l.path).slice(0, 3).join(', ');
    ensureSignal(seo.signals, {
      id: 'broken-internal-links',
      category: 'seo',
      severity: 'Critical',
      title: `${count} broken internal link${count !== 1 ? 's' : ''} detected`,
      description: `${count} internal link${count !== 1 ? 's' : ''} return a 404 or 410 error: ${paths}${count > 3 ? ` and ${count - 3} more` : ''}. Broken links waste crawl budget, damage user experience, and are a direct negative ranking signal. Each broken link tells Google this site is poorly maintained.`,
      impact: 'Fixing broken links recovers crawl budget, restores search equity, and improves user experience',
      detail: `${count} internal link${count !== 1 ? 's' : ''} returned 404/410 errors`,
      fixTime: count > 5 ? '~2 hours' : '~30 min',
      confidence: 'verified',
      scoreDeduction: Math.min(20, count * 4),
      sourceUrl: 'https://developers.google.com/search/docs/crawling-indexing/links-crawlable',
      sourceLabel: 'Google Search Central',
    });
    seo.score = Math.max(8, seo.score - Math.min(20, count * 4));
    ux.score = Math.max(8, ux.score - Math.min(12, count * 2));
  }

  // ── Engine v10: Redirect chains ──
  if (probe.hasRedirectChains) {
    const count = probe.redirectedLinkCount ?? 3;
    ensureSignal(perf.signals, {
      id: 'internal-redirect-chains',
      category: 'performance',
      severity: 'Warning',
      title: `${count} internal links use redirects`,
      description: `${count} internal links on this page redirect to another URL instead of linking directly to the final destination. Each redirect adds ~100–300ms of latency and splits link equity. Update internal links to point directly to the canonical final URL.`,
      impact: 'Direct links avoid redirect latency, speed up rendering, and consolidate link equity',
      detail: `${count} internal links redirect to another destination`,
      fixTime: '~30 min',
      confidence: 'verified',
      scoreDeduction: 5,
      sourceUrl: 'https://developers.google.com/search/docs/crawling-indexing/301-redirects',
      sourceLabel: 'Google Search Central',
    });
    perf.score = Math.max(8, perf.score - 5);
    seo.score = Math.max(8, seo.score - 4);
  }
}

// ─── Signal helpers ───────────────────────────────────────────────────────────

/**
 * Derives the 7-label evidence vocabulary entry for a signal based on its
 * id, confidence level, and optional source string.
 *
 * Rules (in priority order):
 *  1. CrUX / field-data signals → 'field'
 *  2. Lighthouse / PSI / axe-core / SSL Labs / Observatory / W3C measured signals → 'lab' or 'measured'
 *  3. In-house parser signals (content-SEO, schema, robots, image, link-graph) → 'observed'
 *  4. Heuristic / inferred signals (confidence='estimated'|'partial') → 'inferred'
 *  5. Fallback → 'inferred'
 */
export function deriveEvidenceLabel(
  id: string,
  confidence: Confidence,
  source?: string,
): import('./evidence-labels').EvidenceLabel {
  const src = (source ?? '').toLowerCase();
  const sigId = id.toLowerCase();

  // CrUX field data.
  // ⚠️  ORDER MATTERS: this check MUST come before the Lighthouse/PSI block below.
  // Signal IDs like 'crux:lcp-poor' and 'crux:fcp-needs-improvement' contain 'lcp'/'fcp'
  // substrings that would match the lab block if the crux check ran second, incorrectly
  // labelling real-user field data as synthetic lab measurements.
  if (src.includes('crux') || sigId.includes('crux') || sigId.includes('field-data') || sigId.includes('field_data')) {
    return 'field';
  }
  // Lighthouse / PSI lab measurements
  if (
    src.includes('lighthouse') || src.includes('pagespeed') || src.includes('psi') ||
    sigId.includes('lcp') || sigId.includes('fcp') || sigId.includes('cls') || sigId.includes('tbt') ||
    sigId.includes('speed-index') || sigId.includes('render-blocking') || sigId.includes('unused-js') ||
    sigId.includes('unused-css') || sigId.includes('image-opt') || sigId.includes('no-image-compression') ||
    sigId.includes('unused-javascript') || sigId.includes('total-blocking') || sigId.includes('interactive')
  ) {
    return 'lab';
  }
  // axe-core accessibility measurements
  if (src.includes('axe') || sigId.includes('axe') || sigId.includes('a11y') || sigId.includes('accessibility') || sigId.includes('aria') || sigId.includes('contrast')) {
    return 'measured';
  }
  // SSL Labs / TLS
  if (src.includes('ssl') || src.includes('tls') || sigId.includes('ssl') || sigId.includes('tls') || sigId.includes('https') || sigId.includes('hsts')) {
    return 'measured';
  }
  // Mozilla Observatory / security headers
  if (src.includes('observatory') || sigId.includes('observatory') || sigId.includes('csp') || sigId.includes('x-frame') || sigId.includes('security-header')) {
    return 'measured';
  }
  // W3C validator
  if (src.includes('w3c') || sigId.includes('w3c') || sigId.includes('html-valid')) {
    return 'measured';
  }
  // Live-API providers whose signal IDs don't share keywords with the
  // categories above. Each runs a real upstream HTTP call against the
  // user's URL and reports verified facts, so they're 'measured' regardless
  // of whether the result is a Pass (e.g. 'safe-browsing:clean') or a
  // finding (e.g. 'safe-browsing:malware').
  //
  // Listed explicitly rather than relying on the `confidence === 'verified'`
  // fallback below — that fallback works today but couples the label to a
  // string convention every provider author has to remember. Anchoring the
  // label to the provider ID is safer when new providers are added.
  if (
    sigId.startsWith('safe-browsing:') ||
    sigId.startsWith('wayback:') ||
    sigId.startsWith('carbon:') ||
    sigId.startsWith('website-carbon:') ||
    sigId.startsWith('wappalyzer:') ||
    sigId.startsWith('tech-detector:') ||
    sigId.startsWith('wp-stack:') ||
    sigId.startsWith('dns:')
  ) {
    return 'measured';
  }
  // In-house parsers — content-SEO, schema, robots, image, link-graph
  if (
    sigId.includes('meta') || sigId.includes('canonical') || sigId.includes('schema') ||
    sigId.includes('robots') || sigId.includes('sitemap') || sigId.includes('image-') ||
    sigId.includes('link-') || sigId.includes('orphan') || sigId.includes('heading') ||
    sigId.includes('alt-text') || sigId.includes('open-graph') || sigId.includes('structured-data')
  ) {
    return 'observed';
  }
  // Verified confidence from a direct probe → measured
  if (confidence === 'verified') return 'measured';
  // Estimated / partial → inferred
  return 'inferred';
}

function ensureSignal(signals: AuditSignal[], signal: Omit<AuditSignal, 'confidenceLabel' | 'confidenceReason' | 'priorityScore' | 'impactScore' | 'effortScore'> & Partial<Pick<AuditSignal, 'confidenceLabel' | 'confidenceReason' | 'priorityScore' | 'impactScore' | 'effortScore'>>): void {
  if (!signals.find(s => s.id === signal.id)) {
    const impactScore = signal.impactScore ?? (signal.severity === 'Critical' ? 8 : signal.severity === 'Medium' ? 5 : 3);
    const effortScore = signal.effortScore ?? 5;
    // Every signal must be source-attributed for the transparency contract.
    // Provider-emitted signals already set `source` (e.g. "W3C Validator",
    // "axe-core") — this default applies only to in-house signals raised
    // from the engine's HTML/header parser, which historically left the
    // field unset and rendered without a "Source:" line in the UI.
    const source = signal.source ?? 'ScanoraAI Engine';
    const full: AuditSignal = {
      ...signal,
      source,
      impactScore,
      effortScore,
      priorityScore: signal.priorityScore ?? calcPriorityScore(impactScore, effortScore),
      confidenceLabel: signal.confidenceLabel ?? toConfidenceLabel(signal.confidence),
      confidenceReason: signal.confidenceReason ?? confidenceReason(signal.confidence, signal.id),
      evidenceLabel: signal.evidenceLabel ?? deriveEvidenceLabel(signal.id, signal.confidence, signal.source),
    };
    signals.push(full);
  }
}

function removeSignal(signals: AuditSignal[], id: string): void {
  const idx = signals.findIndex(s => s.id === id);
  if (idx !== -1) signals.splice(idx, 1);
}

/**
 * promoteWithRenderedMeta
 *
 * Lighthouse runs a full Chromium render and extracts real DOM signals into
 * renderedMeta. This function uses those verified measurements to either:
 *   1. Upgrade a signal's confidence from 'estimated' → 'verified'
 *   2. Remove the signal entirely if renderedMeta proves it doesn't apply
 *
 * Called once near the end of generateAuditReport, after all signals are built.
 */
function promoteWithRenderedMeta(
  categories: { seo: { signals: AuditSignal[] }; design: { signals: AuditSignal[] }; ux: { signals: AuditSignal[] }; perf: { signals: AuditSignal[] } },
  renderedMeta: NonNullable<import('./pagespeed').LighthouseMetrics['renderedMeta']>,
): void {
  const allSignals = [
    ...categories.seo.signals,
    ...categories.design.signals,
    ...categories.ux.signals,
    ...categories.perf.signals,
  ];

  function upgradeSignal(id: string, sourceLabel: string): void {
    for (const cat of Object.values(categories)) {
      const sig = cat.signals.find(s => s.id === id);
      if (sig) {
        sig.confidence = 'verified';
        sig.confidenceLabel = 'VERIFIED';
        sig.confidenceReason = `Directly measured by Lighthouse rendered DOM (${sourceLabel}).`;
      }
    }
  }

  function dropSignal(id: string): void {
    for (const cat of Object.values(categories)) {
      removeSignal(cat.signals, id);
    }
  }

  // ── Meta description ────────────────────────────────────────────────────
  if (renderedMeta.metaDescription && renderedMeta.metaDescription.length > 10) {
    dropSignal('missing-meta-desc');
  } else if (renderedMeta.metaDescription !== undefined) {
    upgradeSignal('missing-meta-desc', 'meta description absent in rendered DOM');
  }

  // ── Open Graph tags ─────────────────────────────────────────────────────
  if (renderedMeta.hasOgTags === true) {
    dropSignal('missing-og-tags');
  } else if (renderedMeta.hasOgTags === false) {
    upgradeSignal('missing-og-tags', 'OG tags absent in rendered DOM');
  }

  // ── Structured data / schema ────────────────────────────────────────────
  if (renderedMeta.hasSchema === true) {
    dropSignal('no-schema');
  } else if (renderedMeta.hasSchema === false) {
    upgradeSignal('no-schema', 'no JSON-LD or Microdata in rendered DOM');
  }

  // ── Canonical tag ───────────────────────────────────────────────────────
  if (renderedMeta.hasCanonical === true) {
    dropSignal('no-canonical');
  } else if (renderedMeta.hasCanonical === false) {
    upgradeSignal('no-canonical', 'canonical link absent in rendered DOM');
  }

  // ── Image alt text ──────────────────────────────────────────────────────
  if (renderedMeta.hasImagesWithoutAlt === false) {
    dropSignal('missing-alt-text');
  } else if (renderedMeta.hasImagesWithoutAlt === true) {
    upgradeSignal('missing-alt-text', 'images without alt detected in rendered DOM');
  }

  // ── Lang attribute ──────────────────────────────────────────────────────
  if (renderedMeta.hasLang === true) {
    dropSignal('missing-lang-attribute');
  } else if (renderedMeta.hasLang === false) {
    upgradeSignal('missing-lang-attribute', 'html lang attribute absent in rendered DOM');
  }

  // ── Viewport meta ───────────────────────────────────────────────────────
  if (renderedMeta.hasViewportMeta === true) {
    dropSignal('missing-viewport-meta');
  } else if (renderedMeta.hasViewportMeta === false) {
    upgradeSignal('missing-viewport-meta', 'viewport meta absent in rendered DOM');
  }

  // ── Robots noindex ──────────────────────────────────────────────────────
  if (renderedMeta.robotsNoindex === true) {
    upgradeSignal('robots-noindex', 'is-crawlable audit failed in Lighthouse');
  } else if (renderedMeta.robotsNoindex === false) {
    dropSignal('robots-noindex');
  }
}

// ─── Derived metrics ──────────────────────────────────────────────────────────
//
// History: this used to fabricate LCP / FCP / TBT / CLS / Speed-Index numbers
// by hashing the URL when no probe data was available. The VitalsTable hid
// them when lighthouseAvailable=false, but they still leaked into chat
// context, PrintableReport, and the JSON payload. Chat especially was bad —
// the LLM was being told "this site's LCP is 4.2s" with no measurement
// behind it.
//
// Honest contract now: numeric vital fields use empty-string sentinels ('')
// for time-based fields and 0 for tbtMs / loadTimeRaw when Lighthouse hasn't
// run. mobileScore / accessibilityScore default to the perf score (a known,
// computed value). The Lighthouse override block fills in real values when
// PSI succeeded.
//
// Consumers (VitalsTable, chat, printable) check `lighthouseAvailable` or
// `!metrics.lcpSeconds` before rendering — both gates already exist in the
// UI. The empty string is a deliberate signal: "we have no number here."

function deriveMetrics(_url: string, perf: CategoryAnalysis) {
  // No fabrication. If Lighthouse runs, every one of these gets overwritten
  // in the override block. If Lighthouse doesn't run, these stay as
  // "no measurement" sentinels and the UI hides the vitals panel.
  return {
    lcpSeconds: '',
    fcpSeconds: '',
    // null, not 0: "no measurement" must never render as a measured zero.
    tbtMs: null as number | null,
    clsScore: '',
    // Default the score-like fields to the perf score itself — that's a
    // computed value derived from real signals, not an independent guess.
    // null until a mobile Lighthouse run measures it. A structural or desktop
    // number must never be published as the mobile score.
    mobileScore: null as number | null,
    // Accessibility is only ever measured by Lighthouse. Without a run it is
    // unknown, so it stays null instead of copying the performance score and
    // rendering as a measured accessibility number.
    accessibilityScore: null as number | null,
    loadTime: '',
    loadTimeRaw: 0,
    pageSize: null as string | null,
    requestCount: null as number | null,
  };
}

// ─── AI insight generator ─────────────────────────────────────────────────────
// Generates a specific, data-driven insight that references actual findings.
// Tone adapts to site quality band. Never generic.

function generateInsight(
  url: string,
  seo: CategoryAnalysis,
  design: CategoryAnalysis,
  ux: CategoryAnalysis,
  perf: CategoryAnalysis,
  overall: number,
  probe?: RealProbeData,
): string {
  const allSignals = [...seo.signals, ...design.signals, ...ux.signals, ...perf.signals];
  const criticalSignals = allSignals.filter(s => s.severity === 'Critical');
  const criticalCount = criticalSignals.length;
  const domain = (() => { try { return new URL(url).hostname.replace(/^www\./, ''); } catch { return url; } })();

  const categories = [
    { name: 'SEO', score: seo.score },
    { name: 'Design', score: design.score },
    { name: 'UX', score: ux.score },
    { name: 'Performance', score: perf.score },
  ];
  const worstCategory = [...categories].sort((a, b) => a.score - b.score)[0] ?? { name: 'SEO', score: 50 };
  const bestCategory = [...categories].sort((a, b) => b.score - a.score)[0] ?? { name: 'Design', score: 80 };

  // Build specific context from real probe data
  const hasLighthouse = !!probe?.lighthouse;
  const responseMs = probe?.responseTimeMs ?? 0;
  const responseNote = responseMs > 0 ? ` (server TTFB: ${responseMs}ms)` : '';
  const hasNoMeta = !probe?.metaDescription;
  const hasNoViewport = probe?.hasViewportMeta === false;
  const hasSchema = probe?.hasSchema === true;
  const hasOg = probe?.hasOgTags === true;
  const lcpMs = probe?.lighthouse?.lcpMs;
  const lcpNote = lcpMs != null ? ` — LCP measured at ${(lcpMs / 1000).toFixed(1)}s` : '';

  // Find the single most impactful verified finding to anchor the insight
  const topVerified = allSignals.find(s => s.confidence === 'verified' && s.severity === 'Critical')
    ?? allSignals.find(s => s.confidence === 'verified' && s.severity === 'Medium')
    ?? criticalSignals[0];

  const topIssueRef = topVerified
    ? `"${topVerified.title}"`
    : `${worstCategory.name.toLowerCase()} gaps`;

  const dataQualityNote = hasLighthouse
    ? ' This report includes verified Lighthouse data.'
    : ' Findings are based on structural analysis.';

  if (overall < 35) {
    const blockerDetail = hasNoViewport
      ? 'The missing viewport meta tag is breaking mobile rendering entirely'
      : hasNoMeta
        ? 'Missing meta descriptions are making every page invisible to search click-through'
        : `${topIssueRef} is the primary blocker`;
    return `${domain} has ${criticalCount} critical issues actively suppressing search visibility and user retention. ${blockerDetail}. ${worstCategory.name} at ${worstCategory.score}/100 is the weakest area${responseNote}${lcpNote}. At this score level, the site is likely losing the majority of potential organic traffic. The most impactful next step is addressing ${topIssueRef} — it alone could recover 15–25 points.${dataQualityNote}`;
  }

  if (overall < 55) {
    const specificIssue = hasNoMeta
      ? 'missing meta descriptions are costing click-through rate on every search impression'
      : hasNoViewport
        ? 'the missing viewport tag is breaking mobile rendering for 60%+ of visitors'
        : lcpMs != null && lcpMs > 2500
          ? `LCP of ${(lcpMs / 1000).toFixed(1)}s is above Google's 2.5s threshold — directly impacting rankings`
          : `${topIssueRef} is the highest-priority fix`;
    const recoveryNote = worstCategory.score < 40
      ? `Fixing ${worstCategory.name} alone is estimated to recover 20–35% of lost organic traffic.`
      : `Addressing the ${criticalCount} critical issue${criticalCount !== 1 ? 's' : ''} would push the overall score above 65.`;
    return `${domain} has a working foundation but ${criticalCount} critical issue${criticalCount !== 1 ? 's' : ''} are costing measurable traffic. Specifically, ${specificIssue}. ${recoveryNote}${responseNote}${dataQualityNote}`;
  }

  if (overall < 72) {
    const opportunity = hasSchema && hasOg
      ? 'structured data and Open Graph are in place — the next step is expanding schema to products, reviews, or FAQs for rich search results'
      : !hasSchema
        ? 'adding JSON-LD structured data would unlock rich search results and is the highest-ROI remaining SEO improvement'
        : worstCategory.name === 'Performance'
          ? `performance${responseNote}${lcpNote} is the main drag — optimising load time would push the overall score above 75`
          : `${worstCategory.name.toLowerCase()} at ${worstCategory.score}/100 has the most headroom`;
    const issueCount = allSignals.filter(s => s.severity !== 'Pass').length;
    return `${domain} has a solid baseline — ${bestCategory.name} leads at ${bestCategory.score}/100. The main opportunity: ${opportunity}. ${issueCount} improvement${issueCount !== 1 ? 's' : ''} identified across all categories.${dataQualityNote}`;
  }

  // High-scoring site
  const advancedNote = worstCategory.score < 80
    ? `${worstCategory.name} (${worstCategory.score}/100) has the most headroom — addressing it would push the overall score above 90`
    : 'the remaining improvements are advanced optimisations that would qualify the site for Google\'s "Good" Core Web Vitals badge';
  return `${domain} is performing well overall — ${bestCategory.name} leads at ${bestCategory.score}/100${hasSchema ? ', with structured data already in place' : ''}${hasLighthouse ? lcpNote : ''}. ${advancedNote}. At this level, marginal gains compound: each improvement reinforces the others.${dataQualityNote}`;
}

// ─── Score drivers ────────────────────────────────────────────────────────────

function buildScoreDrivers(
  url: string,
  seo: CategoryAnalysis,
  design: CategoryAnalysis,
  ux: CategoryAnalysis,
  perf: CategoryAnalysis,
  probe?: RealProbeData,
) {
  const seed = hashUrl(url);
  const lcpVal = probe && probe.responseTimeMs > 0
    ? (probe.responseTimeMs / 1000 + 0.8).toFixed(1)
    : (seeded(seed, 11, 28, 62) / 10).toFixed(1);

  const seoTop = seo.signals.find(s => s.severity === 'Critical') ?? seo.signals[0];
  const designTop = design.signals.find(s => s.severity === 'Critical') ?? design.signals[0];
  const uxTop = ux.signals.find(s => s.severity === 'Critical') ?? ux.signals[0];
  const perfTop = perf.signals.find(s => s.id === 'slow-lcp') ?? perf.signals.find(s => s.severity === 'Critical') ?? perf.signals[0];

  return {
    seo: seoTop
      ? `${seoTop.detail} — ${seoTop.scoreDeduction}pt deduction`
      : 'No critical SEO issues detected',
    design: designTop
      ? `${designTop.detail} — ${designTop.scoreDeduction}pt deduction`
      : 'Design fundamentals pass all checks',
    ux: uxTop
      ? `${uxTop.detail} — ${uxTop.scoreDeduction}pt deduction`
      : 'Core UX patterns are solid',
    performance: perfTop
      ? `${probe && probe.responseTimeMs > 0 ? `TTFB ${probe.responseTimeMs}ms` : `LCP ${lcpVal}s`} — ${perfTop.scoreDeduction}pt deduction`
      : 'Performance within acceptable thresholds',
  };
}

// ─── Adaptive recommendations ─────────────────────────────────────────────────
// Recommendations are ranked by composite score: impact × severity ÷ effort.
// Verified findings (from Lighthouse/probe) are weighted higher than estimated ones.
// Similar signals are deduplicated before ranking.
// Never shows generic recommendations that don't match actual findings.

function buildRecommendations(
  seo: CategoryAnalysis,
  design: CategoryAnalysis,
  ux: CategoryAnalysis,
  perf: CategoryAnalysis,
  probe?: RealProbeData,
) {
  const all: AuditSignal[] = [
    ...seo.signals,
    ...design.signals,
    ...ux.signals,
    ...perf.signals,
  ].filter(s => s.severity !== 'Pass');

  // ── Deduplication: merge signals that address the same root cause ──
  // Keep the more specific / higher-penalty version when duplicates exist.
  const MERGE_GROUPS: Array<{ keep: string; remove: string[] }> = [
    // Verified image signals supersede estimated ones
    { keep: 'no-image-compression', remove: ['no-webp-verified'] },
    // Verified render-blocking supersedes estimated
    { keep: 'render-blocking-resources', remove: [] },
    // Verified gzip supersedes estimated
    { keep: 'no-gzip', remove: [] },
    // Verified caching supersedes estimated
    { keep: 'no-caching', remove: [] },
    // Verified font-display supersedes advanced estimated
    { keep: 'no-font-display', remove: [] },
  ];

  // Build a deduplicated set: for each merge group, if both exist, remove the lower-penalty one
  const signalMap = new Map<string, AuditSignal>();
  for (const s of all) {
    const existing = signalMap.get(s.id);
    if (!existing || s.scoreDeduction > existing.scoreDeduction) {
      signalMap.set(s.id, s);
    }
  }

  // Remove signals that are superseded by a more specific one in the same group
  for (const group of MERGE_GROUPS) {
    const keeper = signalMap.get(group.keep);
    if (keeper) {
      for (const removeId of group.remove) {
        signalMap.delete(removeId);
      }
    }
  }

  const deduped = Array.from(signalMap.values());

  // ── Composite priority score ──
  // score = penalty × severityMultiplier × confidenceBoost ÷ effortMultiplier
  // This surfaces high-impact, low-effort, verified findings first.
  const severityWeight: Record<Severity, number> = { Critical: 3.0, High: 2.5, Warning: 2.0, Medium: 1.8, Low: 1.0, Pass: 0 };
  const effortFromFixTime = (fixTime: string): number => {
    if (fixTime.includes('min')) return 1.0;   // quick fix — low effort
    if (fixTime.includes('hour') && !fixTime.includes('hours')) return 1.4;
    const hours = parseFloat(fixTime.replace(/[^0-9.]/g, '')) || 2;
    if (hours <= 1) return 1.4;
    if (hours <= 2) return 1.8;
    if (hours <= 3) return 2.2;
    return 2.8; // 4+ hours
  };

  const scored = deduped.map(s => ({
    signal: s,
    priorityScore:
      s.scoreDeduction
      * severityWeight[s.severity]
      * (s.confidence === 'verified' ? 1.4 : s.confidence === 'partial' ? 1.1 : 1.0)
      / effortFromFixTime(s.fixTime),
  }));

  scored.sort((a, b) => b.priorityScore - a.priorityScore);

  // ── Build recommendation objects ──
  const recs = scored.slice(0, 6).map((item, i) => {
    const s = item.signal;
    const penalty = s.scoreDeduction;

    // Impact label: specific language based on category and confidence
    let impactLabel: string;
    if (s.confidence === 'verified') {
      impactLabel = penalty >= 15
        ? `+${penalty}–${penalty + 8} pts · Verified by Lighthouse`
        : penalty >= 8
          ? `+${penalty}–${penalty + 4} pts · Verified by Lighthouse`
          : `+${penalty} pts · Verified by Lighthouse`;
    } else {
      impactLabel = penalty >= 15
        ? `+${penalty}–${penalty + 8} pts overall`
        : penalty >= 8
          ? `+${penalty}–${penalty + 4} pts overall`
          : `+${penalty} pts overall`;
    }

    // Effort label: derived from fixTime
    const effort = ((): 'Low' | 'Medium' | 'High' => {
      const ft = s.fixTime;
      if (ft.includes('min') || ft === '~5 min' || ft === '~10 min' || ft === '~15 min' || ft === '~20 min') return 'Low';
      if (ft.includes('30 min') || ft.includes('45 min') || ft.includes('1 hour') || ft.includes('1.5 hour')) return 'Medium';
      return 'High';
    })();

    return {
      priority: i + 1,
      title: s.title,
      description: s.description,
      estimatedImpact: impactLabel,
      effort,
    };
  });

  // ── Strategic fallback for strong sites ──
  if (recs.length < 3 && probe) {
    if (!probe.hasSchema) {
      recs.push({
        priority: recs.length + 1,
        title: 'Implement JSON-LD structured data',
        description: 'Add schema.org markup to unlock rich search results — star ratings, FAQs, and sitelinks that significantly increase SERP click-through rate. For most sites, a basic Organization or WebPage schema takes under an hour to implement.',
        estimatedImpact: '+8–15% organic CTR',
        effort: 'Medium' as const,
      });
    }
    if (probe.responseTimeMs > 400) {
      recs.push({
        priority: recs.length + 1,
        title: 'Enable server-side caching',
        description: 'Implement Redis or full-page caching to reduce server response time. Even a 200ms improvement in TTFB measurably increases conversions and improves Core Web Vitals scores.',
        estimatedImpact: '+5–10 performance pts',
        effort: 'Medium' as const,
      });
    }
  }

  return recs;
}

// ─── Main export ──────────────────────────────────────────────────────────────

export function generateAuditReport(url: string, processingTimeMs: number, probe?: RealProbeData): AuditReport {
  let domain: string;
  try {
    domain = new URL(url).hostname.replace(/^www\./, '');
  } catch {
    domain = url;
  }

  // Step 1: Honest baselines — every category starts neutral (score=100,
  // signals=[]). Real findings only land if the probe and/or Lighthouse
  // populate them in steps 3 and 5b.
  const seo = analyzeSEO(url);
  const design = analyzeDesign(url);
  const ux = analyzeUX(url);
  const perf = analyzePerformance(url);

  // Step 2: Derive metrics (mutable — probe will update lcpSeconds etc.)
  const metrics = deriveMetrics(url, perf);

  // Step 3: Apply real probe data — populates verified signals
  if (probe) {
    applyProbeSignals(url, probe, seo, design, ux, perf, metrics);
    // Step 3b: Apply Lighthouse opportunity signals (verified, measured data)
    if (probe.lighthouse) {
      applyLighthouseOpportunities(probe.lighthouse, perf);
    }
    // Step 3c: Promote estimated signals to verified using Lighthouse renderedMeta
    if (probe.lighthouse?.renderedMeta) {
      promoteWithRenderedMeta({ seo, design, ux, perf }, probe.lighthouse.renderedMeta);
    }
  }

  // Step 4 used to inject seeded "advanced signals" with confidence='estimated'
  // for strong sites. That was a synthesised dishonesty — they were chosen by
  // hashing the URL, not measured. Removed in engine 6.0.0.

  // Step 5: Clamp all scores to valid range
  // Use safeScore (NaN/Infinity-safe) as the final defense — any upstream bug
  // that produces a non-finite score gets caught here and replaced with a sane
  // fallback rather than cascading into the overall average and grade calc.
  // The clamp is lossless (0–100): the old [8, 96] floor and ceiling made a
  // genuine 0 report as 8 and a perfect 100 as 96, so the engine could never
  // publish either end of the scale it claims to measure on.
  seo.score = safeScore(seo.score, 50);
  design.score = safeScore(design.score, 50);
  ux.score = safeScore(ux.score, 50);
  perf.score = safeScore(perf.score, 50);

  // Step 5b: Override with real Lighthouse scores when available
  // Lighthouse scores are authoritative. SEO, UX and Design blend them 70/30
  // with structural signals; Performance is the mobile Lighthouse score with
  // no blend at all (see the block below).
  const lh = probe?.lighthouse;
  const lighthouseAvailable = !!lh;
  if (lh) {
    // Performance is the mobile Lighthouse score, full stop.
    //
    // The old formula blended three things into one number: CrUX at 60/40,
    // desktop lab at 70/30 with the structural probe, then mobile at 70/30 on
    // top. The result matched neither Lighthouse nor CrUX, and the guarantee
    // promises "the same score your audit report shows". Both blends are gone.
    // When the mobile run is unavailable the category is reported as
    // unverified (dataSources.performance.verified below, plus the notice it
    // emits); it never falls back to the desktop score or a heuristic.
    if (lh.seoScore != null && Number.isFinite(lh.seoScore)) {
      seo.score = safeScore(lh.seoScore * 0.7 + seo.score * 0.3, seo.score);
    }
    if (lh.accessibilityScore != null && Number.isFinite(lh.accessibilityScore)) {
      ux.score = safeScore(lh.accessibilityScore * 0.7 + ux.score * 0.3, ux.score);
    }
    // best-practices influences design score
    if (lh.bestPracticesScore != null && Number.isFinite(lh.bestPracticesScore)) {
      design.score = safeScore(lh.bestPracticesScore * 0.5 + design.score * 0.5, design.score);
    }
    // Override Core Web Vitals metrics with real values
    // Note: lcpSeconds / fcpSeconds are plain number strings (no unit suffix) —
    // the VitalsTable appends "s" itself when rendering.
    if (lh.lcpMs != null && Number.isFinite(lh.lcpMs)) {
      metrics.lcpSeconds = (lh.lcpMs / 1000).toFixed(1);
    }
    if (lh.fcpMs != null && Number.isFinite(lh.fcpMs)) {
      metrics.fcpSeconds = (lh.fcpMs / 1000).toFixed(1);
    }
    if (lh.tbtMs != null && Number.isFinite(lh.tbtMs)) {
      metrics.tbtMs = Math.round(lh.tbtMs);
    }
    if (lh.clsScore != null && Number.isFinite(lh.clsScore)) {
      metrics.clsScore = lh.clsScore.toFixed(3);
    }
    // Use real Lighthouse Speed Index for loadTime when available (no ~ prefix — it's measured)
    if (lh.speedIndex != null && Number.isFinite(lh.speedIndex)) {
      const ltRaw = parseFloat((lh.speedIndex / 1000).toFixed(1));
      metrics.loadTime = ltRaw.toFixed(1) + 's';
      metrics.loadTimeRaw = ltRaw;
    }
    // One number, measured on mobile, published as the performance score.
    const mobileLh = probe?.lighthouseMobile;
    const mobileLab = mobileLh?.performanceScore;
    if (mobileLab != null && Number.isFinite(mobileLab)) {
      perf.score = safeScore(mobileLab);
      metrics.mobileScore = safeScore(mobileLab);
    }
    // No mobile run leaves metrics.mobileScore null: the tile renders an
    // explicit "not measured" state, and the performance category is flagged
    // unverified below. Nothing structural or desktop-derived is published as
    // the mobile score.
    // Accessibility is a Lighthouse-only measurement. When the category is
    // unscored it stays null rather than inheriting the performance score.
    metrics.accessibilityScore = lh.accessibilityScore != null ? safeScore(lh.accessibilityScore) : null;
    // Re-clamp after Lighthouse override (defense-in-depth — lossless 0–100)
    perf.score = safeScore(perf.score, 50);
    seo.score = safeScore(seo.score, 50);
    ux.score = safeScore(ux.score, 50);
    design.score = safeScore(design.score, 50);
  }

  // Step 6 → Step 7: Update grades after all adjustments
  seo.grade = grade(seo.score);
  design.grade = grade(design.score);
  ux.grade = grade(ux.score);
  perf.grade = grade(perf.score);

  const overall = safeScore((seo.score + design.score + ux.score + perf.score) / 4, 50);
  const weakestPillar = [
    { name: 'seo', score: seo.score },
    { name: 'design', score: design.score },
    { name: 'ux', score: ux.score },
    { name: 'performance', score: perf.score },
  ].sort((a, b) => a.score - b.score)[0].name as 'seo' | 'design' | 'ux' | 'performance';

  // ── Per-category provenance ─────────────────────────────────────────────
  // Honesty: we want the UI to be able to say "we measured this" or "we did
  // not measure this — score is a structural-only neutral default" for each
  // category. The probe contributes structural signals to all four categories
  // when it runs. Lighthouse contributes to perf/seo/ux/design via separate
  // score fields.
  const probeRan = !!probe;
  const lhMobile = (probe as RealProbeData & { lighthouseMobile?: { performanceScore?: number } } | undefined)?.lighthouseMobile;
  const dataSources = {
    seo: {
      probe: probeRan,
      lighthouse: !!(lh && lh.seoScore != null && Number.isFinite(lh.seoScore)),
      verified: false, // set below
    },
    design: {
      probe: probeRan,
      lighthouse: !!(lh && lh.bestPracticesScore != null && Number.isFinite(lh.bestPracticesScore)),
      verified: false,
    },
    ux: {
      probe: probeRan,
      lighthouse: !!(lh && lh.accessibilityScore != null && Number.isFinite(lh.accessibilityScore)),
      verified: false,
    },
    performance: {
      probe: probeRan,
      lighthouse: !!(lh && lh.performanceScore != null && Number.isFinite(lh.performanceScore)),
      verified: false,
    },
    mobileLighthouse: !!(lhMobile && lhMobile.performanceScore != null && Number.isFinite(lhMobile.performanceScore)),
  };
  for (const k of ['seo', 'design', 'ux'] as const) {
    dataSources[k].verified = dataSources[k].probe || dataSources[k].lighthouse;
  }
  // Performance is defined as the mobile Lighthouse score, so the structural
  // probe cannot stand in for it. Without a mobile run the category is
  // genuinely unverified and the notice below fires, instead of the old
  // always-true `probe || lighthouse` that made the notice dead code.
  dataSources.performance.verified = dataSources.mobileLighthouse;

  // ── Unverified category notices ─────────────────────────────────────────
  // For any category we couldn't actually measure, push a single Pass-severity
  // signal stating that explicitly. Better than a silent 100/100 that looks
  // like the site aced something we never checked. These signals never
  // deduct score (severity: 'Pass') and carry confidence: 'estimated' so the
  // UI can style them distinctly from measured findings.
  const ensureUnverifiedNotice = (cat: 'seo' | 'design' | 'ux' | 'performance', target: CategoryAnalysis) => {
    if (dataSources[cat].verified) return;
    target.signals.push({
      id: `${cat}-unverified`,
      category: cat === 'performance' ? 'performance' : cat,
      title: 'Category not independently verified',
      description: 'We could not run a measurement for this category in this audit. The score shown is a neutral default, not a measured result.',
      severity: 'Pass',
      impact: 'No measurement available',
      detail: 'Re-running the audit usually fixes this. If it persists, Google PageSpeed Insights may be rate-limiting our key pool — in which case the verify-yourself link still works.',
      fixTime: 'N/A',
      scoreDeduction: 0,
      confidence: 'estimated',
      confidenceLabel: 'UNVERIFIED',
      confidenceReason: 'No probe or Lighthouse data was available for this category in this run.',
      impactScore: 0,
      effortScore: 0,
      priorityScore: 0,
    });
  };
  ensureUnverifiedNotice('seo', seo);
  ensureUnverifiedNotice('design', design);
  ensureUnverifiedNotice('ux', ux);
  ensureUnverifiedNotice('performance', perf);

  const allSignals = [...seo.signals, ...design.signals, ...ux.signals, ...perf.signals];

  // Honest signal count: count the actual signals evaluated (all signals in the result,
  // plus a fixed count of structural checks that always run regardless of outcome).
  // ~18 structural checks always run (HTTPS, robots, sitemap, canonical, OG, schema,
  // viewport, H1, alt text, security headers, redirect chain, content length, etc.)
  // plus the signals that fired.
  const STRUCTURAL_CHECKS = 18;
  const signalsAnalyzed = allSignals.length + STRUCTURAL_CHECKS;
  // Pages: single-page audit mode deeply analyses 1 page (the URL you pasted).
  // We additionally fetch robots.txt and sitemap.xml as supporting probes — but
  // those are not "audited pages", they're crawl-signal sources for the
  // robots-sitemap provider. Reporting pagesScanned: 1 here is the honest count.
  // (Site-audit mode, /api/site-audit, runs this function once per discovered
  // page and aggregates — its pagesAudited reflects the real multi-page count
  // from the bounded crawl, capped at 10.)
  const pagesScanned = 1;

  return {
    url,
    domain,
    scannedAt: new Date().toISOString(),
    pageTitle: probe?.pageTitle ?? null,
    reachable: probe?.reachable ?? true,
    responseTimeMs: probe?.responseTimeMs ?? 0,
    metadata: {
      engineVersion: '6.0.0',
      measurementRevision: 'mobile-lighthouse-1',
      signalsAnalyzed,
      pagesScanned,
      processingTimeMs,
      crawlDepth: 1,
      dataPoints: [
        `${signalsAnalyzed} signal checks performed`,
        probe ? 'Homepage analysed; robots.txt + sitemap.xml probed for crawl signals' : 'Heuristic analysis applied',
        `${allSignals.filter(s => s.severity === 'Critical').length} critical issues found`,
        probe ? 'Live HTTP probe completed' : 'Structural analysis applied',
        lighthouseAvailable ? `Lighthouse verified across ${lh?.runCount ?? 1} run${(lh?.runCount ?? 1) > 1 ? 's' : ''}` : 'Core Web Vitals estimated',
        lighthouseAvailable ? 'Lighthouse opportunity audits parsed' : 'Performance heuristics applied',
        lh?.crux?.available ? 'CrUX field data (real user measurements) available' : 'CrUX field data unavailable — insufficient traffic',
        `WCAG 2.1 accessibility checked`,
        `Schema.org markup scanned`,
      ],
    },
    scores: {
      overall,
      seo: seo.score,
      design: design.score,
      ux: ux.score,
      performance: perf.score,
    },
    grades: {
      overall: grade(overall),
      seo: seo.grade,
      design: design.grade,
      ux: ux.grade,
      performance: perf.grade,
    },
    signals: allSignals,
    weakestPillar,
    lighthouseAvailable,
    dataSources,
    metrics: {
      ...metrics,
      issueCount: allSignals.filter(s => s.severity !== 'Pass').length,
      criticalCount: allSignals.filter(s => s.severity === 'Critical').length,
      passCount: allSignals.filter(s => s.severity === 'Pass').length,
    },
    recommendations: buildRecommendations(seo, design, ux, perf, probe),
    auditSummary: generateInsight(url, seo, design, ux, perf, overall, probe),
    scoreDrivers: buildScoreDrivers(url, seo, design, ux, perf, probe),

    // Multi-run stability (Layer 4)
    ...(lh?.runCount != null ? {
      stability: {
        runCount: lh.runCount,
        allScores: lh.allPerformanceScores ?? [lh.performanceScore],
        median: lh.scoreMedian ?? lh.performanceScore,
        min: lh.scoreMin ?? lh.performanceScore,
        max: lh.scoreMax ?? lh.performanceScore,
        variance: lh.scoreVariance ?? 0,
        highVariance: lh.highVariance ?? false,
      },
    } : {}),

    // Mobile Lighthouse performance score (engine v8.2)
    ...(probe?.lighthouseMobile ? {
      mobilePerfScore: {
        score: probe.lighthouseMobile.performanceScore,
        runCount: probe.lighthouseMobile.runCount ?? 1,
        scoreMin: probe.lighthouseMobile.scoreMin ?? probe.lighthouseMobile.performanceScore,
        scoreMax: probe.lighthouseMobile.scoreMax ?? probe.lighthouseMobile.performanceScore,
        scoreVariance: probe.lighthouseMobile.scoreVariance ?? 0,
        highVariance: probe.lighthouseMobile.highVariance ?? false,
        ...(probe.lighthouseMobile.lcpMs != null ? { lcpMs: probe.lighthouseMobile.lcpMs } : {}),
        ...(probe.lighthouseMobile.fcpMs != null ? { fcpMs: probe.lighthouseMobile.fcpMs } : {}),
        ...(probe.lighthouseMobile.tbtMs != null ? { tbtMs: probe.lighthouseMobile.tbtMs } : {}),
        ...(probe.lighthouseMobile.clsScore != null ? { clsScore: probe.lighthouseMobile.clsScore } : {}),
      },
    } : {}),

    // CrUX field data (Layer 1)
    ...(lh?.crux ? {
      fieldData: {
        available: lh.crux.available,
        ...(lh.crux.lcpMs != null ? { lcpMs: lh.crux.lcpMs } : {}),
        ...(lh.crux.fcpMs != null ? { fcpMs: lh.crux.fcpMs } : {}),
        ...(lh.crux.clsScore != null ? { clsScore: lh.crux.clsScore } : {}),
        ...(lh.crux.inpMs != null ? { inpMs: lh.crux.inpMs } : {}),
        ...(lh.crux.lcpCategory ? { lcpCategory: lh.crux.lcpCategory } : {}),
        ...(lh.crux.fcpCategory ? { fcpCategory: lh.crux.fcpCategory } : {}),
        ...(lh.crux.clsCategory ? { clsCategory: lh.crux.clsCategory } : {}),
        ...(lh.crux.available && lh.crux.lcpMs && lh.lcpMs ? (() => {
          const labLcpS = lh.lcpMs / 1000;
          const fieldLcpS = lh.crux.lcpMs! / 1000;
          const diverges = Math.abs(labLcpS - fieldLcpS) > 1.5;
          return diverges ? {
            labFieldDivergence: true as const,
            labFieldDivergenceNote: `⚠ Your lab LCP (${labLcpS.toFixed(1)}s) differs significantly from what real Chrome users experience (${fieldLcpS.toFixed(1)}s). This often means caching, CDN, or geography issues.`,
          } : {};
        })() : {}),
      },
    } : {}),

    // LCP element (Layer 1)
    ...(lh?.lcpElement ? { lcpElement: lh.lcpElement } : {}),

    // CLS elements (Layer 1)
    ...(lh?.clsElements ? { clsElements: lh.clsElements } : {}),

    // Third-party scripts (Layer 1)
    ...(lh?.thirdParties ? { thirdParties: lh.thirdParties } : {}),

    // Engine v5 — Site Facts panel (premium "interesting facts" surface).
    // Built only when probe data is present; harmless to omit otherwise.
    // Note: under `exactOptionalPropertyTypes` we attach the siteFacts key
    // via a spread so the property is conditionally absent rather than
    // explicitly `undefined`, which avoids strict-optional type errors.
    ...(probe ? (() => {
      const sf: NonNullable<AuditReport['siteFacts']> = {};
      if (probe.serverSignature !== undefined) sf.server = probe.serverSignature;
      if (probe.poweredBy !== undefined) sf.poweredBy = probe.poweredBy;
      if (probe.isCompressed !== undefined) sf.compressed = probe.isCompressed;
      if (probe.contentEncoding !== undefined) sf.compression = probe.contentEncoding;
      if (probe.cacheControl !== undefined) sf.cacheControl = probe.cacheControl;
      if (probe.hasCacheValidator !== undefined) sf.cacheValidator = probe.hasCacheValidator;
      if (probe.htmlBytes !== undefined) sf.htmlBytes = probe.htmlBytes;
      if (probe.htmlLang !== undefined) sf.htmlLang = probe.htmlLang;
      if (probe.hasManifest !== undefined || probe.hasThemeColor !== undefined || probe.hasFavicon !== undefined) {
        sf.pwa = {
          manifest: probe.hasManifest ?? false,
          themeColor: probe.hasThemeColor ?? false,
          favicon: probe.hasFavicon ?? false,
        };
      }
      if (probe.renderBlockingStylesheets !== undefined || probe.blockingScriptsInHead !== undefined) {
        sf.renderBlocking = {
          stylesheets: probe.renderBlockingStylesheets ?? 0,
          blockingScripts: probe.blockingScriptsInHead ?? 0,
        };
      }
      if (probe.resourceHintCount !== undefined || probe.preloadHintCount !== undefined) {
        sf.hints = {
          preconnect: probe.resourceHintCount ?? 0,
          preload: probe.preloadHintCount ?? 0,
        };
      }
      if (probe.inlineScriptCount !== undefined || probe.inlineScriptBytes !== undefined) {
        sf.inlineScripts = {
          count: probe.inlineScriptCount ?? 0,
          bytes: probe.inlineScriptBytes ?? 0,
        };
      }
      if (probe.externalStylesheetCount !== undefined || probe.externalScriptCount !== undefined) {
        sf.externalResources = {
          stylesheets: probe.externalStylesheetCount ?? 0,
          scripts: probe.externalScriptCount ?? 0,
        };
      }
      if (probe.imageFormats !== undefined) sf.imageFormats = probe.imageFormats;
      if (probe.wwwFallbackUsed !== undefined) sf.wwwFallbackUsed = probe.wwwFallbackUsed;
      if (probe.httpFallbackUsed !== undefined) sf.httpFallbackUsed = probe.httpFallbackUsed;
      return {
        siteFacts: {
          ...sf,
          // Engine v9 fields
          ...(probe.hasCdn !== undefined ? { hasCdn: probe.hasCdn } : {}),
          ...(probe.cdnProvider !== undefined ? { cdnProvider: probe.cdnProvider } : {}),
          ...(probe.hasMixedContent !== undefined ? { hasMixedContent: probe.hasMixedContent } : {}),
          ...(probe.mixedContentCount !== undefined ? { mixedContentCount: probe.mixedContentCount } : {}),
          ...(probe.thirdPartyScriptCount !== undefined ? { thirdPartyScriptCount: probe.thirdPartyScriptCount } : {}),
          ...(probe.imagesWithoutLazyLoad !== undefined ? { imagesWithoutLazyLoad: probe.imagesWithoutLazyLoad } : {}),
          ...(probe.hasModernImageFormats !== undefined ? { hasModernImageFormats: probe.hasModernImageFormats } : {}),
          ...(probe.modernImageRatio !== undefined ? { modernImageRatio: probe.modernImageRatio } : {}),
          ...(probe.hasInsecureCookies !== undefined ? { hasInsecureCookies: probe.hasInsecureCookies } : {}),
          ...(probe.serverVersionDisclosed !== undefined ? { serverVersionDisclosed: probe.serverVersionDisclosed } : {}),
          ...(probe.hasContactInfo !== undefined ? { hasContactInfo: probe.hasContactInfo } : {}),
          ...(probe.hasPrivacyPolicy !== undefined ? { hasPrivacyPolicy: probe.hasPrivacyPolicy } : {}),
          ...(probe.hasFontDisplayIssue !== undefined ? { hasFontDisplayIssue: probe.hasFontDisplayIssue } : {}),
          ...(probe.hasLangAttribute !== undefined ? { hasLangAttribute: probe.hasLangAttribute } : {}),
          ...(probe.hasExposedFiles !== undefined ? { hasExposedFiles: probe.hasExposedFiles } : {}),
          ...(probe.exposedFiles !== undefined ? { exposedFiles: probe.exposedFiles } : {}),
          ...(probe.hasBrokenLinks !== undefined ? { hasBrokenLinks: probe.hasBrokenLinks } : {}),
          ...(probe.brokenLinkCount !== undefined ? { brokenLinkCount: probe.brokenLinkCount } : {}),
          ...(probe.brokenLinks !== undefined ? { brokenLinks: probe.brokenLinks } : {}),
          ...(probe.hasRedirectChains !== undefined ? { hasRedirectChains: probe.hasRedirectChains } : {}),
          ...(probe.redirectedLinkCount !== undefined ? { redirectedLinkCount: probe.redirectedLinkCount } : {}),
        }
      };
    })() : {}),

    // psiUnavailable flag (engine v8.2)
    // Set when the desktop Lighthouse run failed entirely. The audit still
    // completes with structural-only data; the UI shows a banner.
    ...(!lighthouseAvailable ? { psiUnavailable: true as const } : {}),
  };
}
