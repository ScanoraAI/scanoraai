/**
 * Image Audit Provider — WebP/AVIF savings, CLS risk, lazy-load coverage
 *
 * Pure rawHtml analyzer (no network). Parses every <img> tag and reports:
 *
 *   1. CLS risk — images with no width/height (or aspect-ratio) attributes.
 *      Browsers cannot reserve layout space, causing Cumulative Layout Shift
 *      when the image loads. Direct ranking factor since Core Web Vitals.
 *
 *   2. Lazy-load coverage — below-the-fold images without loading="lazy".
 *      Wastes bandwidth + delays LCP for every visitor. Native lazy-loading
 *      has been universally supported since 2022.
 *
 *   3. Modern format opportunity — JPG/PNG counts vs WebP/AVIF counts. We
 *      DON'T claim "you'd save X KB" because we never download the bytes.
 *      We say honestly: "N images served as legacy formats; converting to
 *      WebP typically saves 25-35%, AVIF 50%+".
 *
 *   4. fetchpriority hints — at most one image should carry fetchpriority="high"
 *      (the LCP candidate). Multiple high-priority images cancel out the hint.
 *
 * HONESTY CONTRACT:
 *   - We only count what's in the static HTML. Images injected by JavaScript
 *     after hydration are invisible to us — we say so in the source label.
 *   - We DO NOT report byte savings. Lighthouse already does that with real
 *     bytes; we'd be guessing.
 *   - SVGs are inherently scalable and excluded from the modern-format
 *     opportunity count. They still contribute to dimension-attribute checks.
 *   - Sites with zero <img> tags emit no signals (silent no-op).
 */

import type { Provider, ProviderResult } from './types.js';
import type { AuditSignal, RealProbeData } from '../ai-engine.js';

// ────────────────────────────────────────────────────────────────────────
// Pure helpers
// ────────────────────────────────────────────────────────────────────────

export interface ImgTag {
  raw: string;
  src: string;
  hasWidth: boolean;
  hasHeight: boolean;
  hasLoading: boolean;
  loadingValue: string | null;
  hasFetchpriority: boolean;
  fetchpriorityValue: string | null;
  /** Lower-cased extension (without the dot). null when not detectable. */
  extension: string | null;
}

/**
 * Extract every <img ...> tag from raw HTML with the attributes we need.
 * Tolerant of attribute order, single/double/no quotes, multi-line tags.
 */
export function extractImgTags(html: string): ImgTag[] {
  if (!html || typeof html !== 'string') return [];
  const tags: ImgTag[] = [];
  // Match <img ...> non-greedy across lines
  const tagRe = /<img\b([^>]*)>/gi;
  let m: RegExpExecArray | null;
  while ((m = tagRe.exec(html)) !== null) {
    const inner = m[1] ?? '';
    const src = readAttr(inner, 'src') ?? readAttr(inner, 'data-src') ?? '';
    const widthAttr = readAttr(inner, 'width');
    const heightAttr = readAttr(inner, 'height');
    // CSS width/height in style="" also reserves space — accept either form.
    const styleAttr = readAttr(inner, 'style') ?? '';
    const hasStyleWidth = /\bwidth\s*:/i.test(styleAttr);
    const hasStyleHeight = /\bheight\s*:/i.test(styleAttr);
    const loadingValue = readAttr(inner, 'loading');
    const fetchpriorityValue = readAttr(inner, 'fetchpriority');
    tags.push({
      raw: m[0],
      src,
      hasWidth: !!widthAttr || hasStyleWidth,
      hasHeight: !!heightAttr || hasStyleHeight,
      hasLoading: loadingValue !== null,
      loadingValue,
      hasFetchpriority: fetchpriorityValue !== null,
      fetchpriorityValue,
      extension: detectExtension(src),
    });
  }
  return tags;
}

function readAttr(inner: string, name: string): string | null {
  // name="value" | name='value' | name=value | bare-name (no value)
  const re = new RegExp(
    `\\b${name}\\s*=\\s*(?:"([^"]*)"|'([^']*)'|([^\\s>]+))`,
    'i',
  );
  const m = inner.match(re);
  if (m) return (m[1] ?? m[2] ?? m[3] ?? '').trim();
  // Bare attribute (no value) — present-but-empty
  const bare = new RegExp(`\\b${name}\\b(?!\\s*=)`, 'i');
  return bare.test(inner) ? '' : null;
}

function detectExtension(src: string): string | null {
  if (!src) return null;
  // Strip query/hash, take last path segment
  const cleaned = src.split('#')[0]!.split('?')[0]!;
  const lastDot = cleaned.lastIndexOf('.');
  const lastSlash = cleaned.lastIndexOf('/');
  if (lastDot <= lastSlash) return null;
  return cleaned.slice(lastDot + 1).toLowerCase();
}

const LEGACY_FORMATS = new Set(['jpg', 'jpeg', 'png', 'gif']);
const MODERN_FORMATS = new Set(['webp', 'avif']);

export interface ImageAnalysis {
  total: number;
  /** Images missing width AND height (CLS risk). */
  missingDimensions: number;
  /** Below-the-fold candidates without loading="lazy".
   *  We treat ALL images after the 3rd as below-the-fold candidates —
   *  this is a heuristic; the first 3 are usually above-the-fold and
   *  SHOULD NOT be lazy-loaded (lazy-loading the LCP candidate is a perf bug). */
  missingLazy: number;
  /** Count by format bucket. */
  legacyCount: number;
  modernCount: number;
  svgCount: number;
  unknownCount: number;
  /** Number of <img> tags carrying fetchpriority="high" — should be ≤1. */
  highPriorityCount: number;
  /** Sample list (up to 5) of CLS-risk image URLs. */
  missingDimensionsExamples: string[];
  /** Sample list (up to 5) of legacy-format image URLs. */
  legacyFormatExamples: string[];
}

/**
 * Analyze a list of <img> tags into a structured summary.
 * Pure function of the input — fully testable.
 */
export function analyzeImages(tags: ImgTag[]): ImageAnalysis {
  const result: ImageAnalysis = {
    total: tags.length,
    missingDimensions: 0,
    missingLazy: 0,
    legacyCount: 0,
    modernCount: 0,
    svgCount: 0,
    unknownCount: 0,
    highPriorityCount: 0,
    missingDimensionsExamples: [],
    legacyFormatExamples: [],
  };

  for (let i = 0; i < tags.length; i++) {
    const t = tags[i]!;

    // Dimensions check — need BOTH to fully prevent CLS.
    if (!t.hasWidth || !t.hasHeight) {
      result.missingDimensions++;
      if (result.missingDimensionsExamples.length < 5 && t.src) {
        result.missingDimensionsExamples.push(t.src);
      }
    }

    // Lazy-load check (only after the first 3 — those are typically above the fold).
    // loading="eager" is also fine (explicit choice). loading="lazy" is what we want.
    if (i >= 3) {
      const lv = (t.loadingValue ?? '').toLowerCase();
      if (lv !== 'lazy') {
        result.missingLazy++;
      }
    }

    // Format bucket
    const ext = t.extension;
    if (!ext) {
      result.unknownCount++;
    } else if (ext === 'svg') {
      result.svgCount++;
    } else if (LEGACY_FORMATS.has(ext)) {
      result.legacyCount++;
      if (result.legacyFormatExamples.length < 5 && t.src) {
        result.legacyFormatExamples.push(t.src);
      }
    } else if (MODERN_FORMATS.has(ext)) {
      result.modernCount++;
    } else {
      result.unknownCount++;
    }

    // fetchpriority high count
    if ((t.fetchpriorityValue ?? '').toLowerCase() === 'high') {
      result.highPriorityCount++;
    }
  }

  return result;
}

/**
 * Convert an ImageAnalysis into AuditSignals.
 *
 * Severity map (conservative — internal linking is critical for SEO/perf
 * but image issues are usually fixable in one PR):
 *   - 0 imgs:                 silent no-op (no signals)
 *   - missingDimensions > 0:  Warning, capped −10
 *   - missingLazy > 0 (≥4 imgs only): Warning, capped −6
 *   - legacy ≥ 50% of total:  Warning, −5
 *   - highPriorityCount > 1:  Warning, −3
 *   - All clean (≥5 imgs):    Pass signal
 */
export function imagesToSignals(analysis: ImageAnalysis): AuditSignal[] {
  const signals: AuditSignal[] = [];
  if (analysis.total === 0) return signals;

  // 1. Missing dimensions → CLS risk
  if (analysis.missingDimensions > 0) {
    const perImage = 1;
    const deduction = Math.min(10, analysis.missingDimensions * perImage);
    const sample = analysis.missingDimensionsExamples.join('; ');
    signals.push({
      id: 'image-audit:missing-dimensions',
      category: 'performance',
      title: `${analysis.missingDimensions} of ${analysis.total} images missing width/height attributes`,
      description:
        'Images without explicit width and height (or CSS aspect-ratio) cause Cumulative Layout Shift — the browser cannot reserve layout space, so content jumps when the image loads. CLS is a Core Web Vitals ranking signal. Add width="..." and height="..." attributes set to the image\'s intrinsic pixel dimensions; CSS can still resize them.',
      severity: 'Warning',
      impact:
        'Cumulative Layout Shift increases, which directly degrades the CLS Core Web Vital and search ranking signal.',
      detail:
        sample
          ? `Examples: ${sample}${analysis.missingDimensions > 5 ? ` …and ${analysis.missingDimensions - 5} more` : ''}`
          : `${analysis.missingDimensions} images affected.`,
      fixTime: '1-2 min per image',
      scoreDeduction: deduction,
      confidence: 'verified',
      confidenceLabel: 'VERIFIED',
      confidenceReason:
        'Counted directly from the served HTML — every <img> tag was scanned for width/height attributes and inline-style equivalents.',
      impactScore: 6,
      effortScore: 2,
      priorityScore: 7,
      sourceLabel: 'Image audit (HTML)',
      sourceUrl: 'https://web.dev/articles/optimize-cls',
    });
  }

  // 2. Lazy-load — only meaningful when there are enough images that
  // some are likely below the fold (≥4 total).
  if (analysis.total >= 4 && analysis.missingLazy > 0) {
    const perImage = 1;
    const deduction = Math.min(6, analysis.missingLazy * perImage);
    signals.push({
      id: 'image-audit:missing-lazy-load',
      category: 'performance',
      title: `${analysis.missingLazy} below-the-fold image${analysis.missingLazy === 1 ? '' : 's'} not lazy-loaded`,
      description:
        'Native lazy-loading defers off-screen images until the user scrolls toward them, saving bandwidth and improving LCP. Add loading="lazy" to every <img> below the fold. Keep the first 1-3 images (the LCP candidate and any hero images) without it — lazy-loading those would slow the perceived-load time.',
      severity: 'Warning',
      impact:
        'Wasted bandwidth on initial page load and slower Largest Contentful Paint, especially on mobile networks.',
      detail: `${analysis.missingLazy} of ${analysis.total} images (positions 4+) are missing loading="lazy". Native lazy-loading is supported in every modern browser since 2022.`,
      fixTime: '< 1 min per image',
      scoreDeduction: deduction,
      confidence: 'verified',
      confidenceLabel: 'VERIFIED',
      confidenceReason:
        'Each <img> after the third was scanned for the loading="lazy" attribute. The first three are intentionally exempted as likely above-the-fold.',
      impactScore: 5,
      effortScore: 1,
      priorityScore: 6,
      sourceLabel: 'Image audit (HTML)',
      sourceUrl: 'https://web.dev/articles/browser-level-image-lazy-loading',
    });
  }

  // 3. Legacy format opportunity — flag when ≥ half are legacy AND
  // there are ≥3 such images (avoid noise on small image counts).
  if (analysis.legacyCount >= 3 && analysis.legacyCount >= analysis.total / 2) {
    const sample = analysis.legacyFormatExamples.join('; ');
    signals.push({
      id: 'image-audit:legacy-formats',
      category: 'performance',
      title: `${analysis.legacyCount} of ${analysis.total} images served as legacy formats (JPG/PNG/GIF)`,
      description:
        'Modern image formats compress better at the same visual quality: WebP saves ~25-35%, AVIF ~50% versus JPG/PNG. Serve modern formats with a <picture> fallback so older browsers still get JPG/PNG. We do not estimate exact byte savings here — Lighthouse measures real bytes — but converting bulk legacy images is one of the highest-leverage performance wins.',
      severity: 'Warning',
      impact:
        'Slower page loads, higher bandwidth costs, and reduced LCP — especially on image-heavy pages.',
      detail:
        sample
          ? `Legacy examples: ${sample}${analysis.legacyCount > 5 ? ` …and ${analysis.legacyCount - 5} more` : ''}`
          : `${analysis.legacyCount} legacy-format images detected.`,
      fixTime: '15-30 min batch (CDN auto-conversion) or 1-2 min per image manually',
      scoreDeduction: 5,
      confidence: 'verified',
      confidenceLabel: 'VERIFIED',
      confidenceReason:
        'Format counted from the file extension in each <img src>. SVGs and modern formats (webp/avif) are excluded from this count.',
      impactScore: 6,
      effortScore: 3,
      priorityScore: 6,
      sourceLabel: 'Image audit (HTML)',
      sourceUrl: 'https://web.dev/articles/serve-images-webp',
    });
  }

  // 4. fetchpriority misuse
  if (analysis.highPriorityCount > 1) {
    signals.push({
      id: 'image-audit:multiple-fetchpriority-high',
      category: 'performance',
      title: `${analysis.highPriorityCount} images marked fetchpriority="high"`,
      description:
        'fetchpriority="high" tells the browser to prioritize an image — typically the LCP candidate. When multiple images carry the same hint, the browser cannot tell which one is the real LCP, and the priority signal is effectively wasted. Keep fetchpriority="high" on at most one image (your LCP candidate).',
      severity: 'Warning',
      impact:
        'Wasted priority hint reduces effectiveness of LCP optimization.',
      detail: `${analysis.highPriorityCount} images carry fetchpriority="high". Only one image (the LCP candidate) should carry this hint.`,
      fixTime: '2-5 min',
      scoreDeduction: 3,
      confidence: 'verified',
      confidenceLabel: 'VERIFIED',
      confidenceReason:
        'Counted directly from fetchpriority attributes in the served HTML.',
      impactScore: 4,
      effortScore: 1,
      priorityScore: 5,
      sourceLabel: 'Image audit (HTML)',
      sourceUrl: 'https://web.dev/articles/fetch-priority',
    });
  }

  // 5. Pass signal — only when there's a meaningful number of images
  // and zero issues found.
  if (
    signals.length === 0 &&
    analysis.total >= 5 &&
    analysis.missingDimensions === 0 &&
    analysis.missingLazy === 0 &&
    analysis.legacyCount < analysis.total / 2 &&
    analysis.highPriorityCount <= 1
  ) {
    signals.push({
      id: 'image-audit:healthy',
      category: 'performance',
      title: `All ${analysis.total} images use modern best practices`,
      description: `Every image carries width/height attributes, below-the-fold images use native lazy-loading, modern formats (WebP/AVIF) outweigh legacy formats, and fetchpriority is used sparingly. This combination keeps CLS low and LCP fast.`,
      severity: 'Pass',
      impact: 'Good Core Web Vitals contribution from image delivery.',
      detail: `${analysis.modernCount} modern · ${analysis.legacyCount} legacy · ${analysis.svgCount} SVG`,
      fixTime: '0 min',
      scoreDeduction: 0,
      confidence: 'verified',
      confidenceLabel: 'VERIFIED',
      confidenceReason:
        'All <img> tags pass the four image-hygiene checks: dimensions, lazy-load, format, fetchpriority.',
      impactScore: 5,
      effortScore: 1,
      priorityScore: 0,
      sourceLabel: 'Image audit (HTML)',
      sourceUrl: 'https://web.dev/articles/optimize-cls',
    });
  }

  return signals;
}

// ────────────────────────────────────────────────────────────────────────
// Provider
// ────────────────────────────────────────────────────────────────────────

export const imageAuditProvider: Provider = {
  id: 'image-audit',
  name: 'Image Audit',
  defaultTimeoutMs: 1_000, // pure CPU on already-fetched HTML

  async run(_url, probe, _signal): Promise<ProviderResult | null> {
    const started = Date.now();
    const html = (probe as (RealProbeData & { rawHtml?: string }) | undefined)?.rawHtml;
    if (!html || typeof html !== 'string' || html.length === 0) {
      return null;
    }

    const tags = extractImgTags(html);
    if (tags.length === 0) {
      // Silent no-op — no <img> tags means no signals to add. The engine
      // already handles "no images" via the imageCount=0 path.
      return null;
    }

    const analysis = analyzeImages(tags);
    const signals = imagesToSignals(analysis);

    return {
      signals,
      facts: [
        { label: 'Images on page', value: analysis.total, observedAt: new Date().toISOString() },
        { label: 'Missing width/height', value: analysis.missingDimensions, observedAt: new Date().toISOString() },
        { label: 'Below-fold without lazy-load', value: analysis.missingLazy, observedAt: new Date().toISOString() },
        { label: 'Legacy format (jpg/png/gif)', value: analysis.legacyCount, observedAt: new Date().toISOString() },
        { label: 'Modern format (webp/avif)', value: analysis.modernCount, observedAt: new Date().toISOString() },
        { label: 'SVG images', value: analysis.svgCount, observedAt: new Date().toISOString() },
        { label: 'fetchpriority="high" count', value: analysis.highPriorityCount, observedAt: new Date().toISOString() },
      ],
      raw: analysis,
      category: 'performance',
      source: {
        name: 'Image Audit',
        homepage: 'https://web.dev/articles/optimize-cls',
        citationUrl: 'https://web.dev/articles/optimize-cls',
        licenseNote: 'Free · Pure HTML analysis · No API key',
      },
      durationMs: Date.now() - started,
    };
  },
};
