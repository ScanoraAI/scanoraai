/**
 * CrUX Field Performance Provider
 *
 * Surfaces real Chrome User Experience Report (CrUX) field data — the 75th
 * percentile of LCP, INP, CLS, FCP for actual visitors over the past 28 days.
 *
 * Why this matters:
 *   - Lab metrics (PageSpeed Insights / Lighthouse) measure ONE synthetic
 *     run on Google's test infrastructure. CrUX measures REAL users on real
 *     devices and networks. CrUX is what Google actually uses to rank Core
 *     Web Vitals — lab is just a proxy.
 *   - This provider promotes our performance evidence label from `lab` to
 *     `field` for every site that has enough Chrome traffic for CrUX to
 *     report data (≥ ~1k unique visitors / 28 days).
 *
 * Data flow:
 *   - PSI already returns the CrUX block as `loadingExperience.metrics`.
 *   - Our pagespeed.ts module already extracts it into probe.lighthouse.crux.
 *   - This provider is a pure function of that probe field — zero new
 *     network calls, zero new API keys, zero rate limit cost.
 *
 * Honesty contract:
 *   - When `crux.available === false` (low-traffic site), we return null
 *     and the orchestrator silently records the provider as unavailable.
 *     We never invent data.
 *   - Every signal carries confidence: 'verified' because the values trace
 *     directly to a populated CrUX percentile field.
 *   - sourceLabel says "Chrome UX Report (28-day p75)" so users can
 *     verify the same numbers at https://pagespeed.web.dev/.
 */
import type { Provider, ProviderResult, ProviderFact } from './types.js';
import type { AuditSignal } from '../ai-engine.js';

// Google's official Core Web Vitals thresholds (2024+):
//   LCP: good ≤ 2500ms, poor > 4000ms
//   INP: good ≤ 200ms,  poor > 500ms
//   CLS: good ≤ 0.10,   poor > 0.25
//   FCP: good ≤ 1800ms, poor > 3000ms
// Source: https://web.dev/articles/vitals
export const CWV_THRESHOLDS = {
  lcp: { good: 2500, poor: 4000 },
  inp: { good: 200, poor: 500 },
  cls: { good: 0.1, poor: 0.25 },
  fcp: { good: 1800, poor: 3000 },
} as const;

export type Verdict = 'good' | 'needs-improvement' | 'poor';

export function classify(metric: keyof typeof CWV_THRESHOLDS, value: number): Verdict {
  const t = CWV_THRESHOLDS[metric];
  if (value <= t.good) return 'good';
  if (value <= t.poor) return 'needs-improvement';
  return 'poor';
}

/** Format ms with localized thousands separator. */
export function fmtMs(v: number): string {
  return `${Math.round(v).toLocaleString('en-US')}ms`;
}

/** CLS shown to 3 decimals, no units. */
export function fmtCls(v: number): string {
  return v.toFixed(3);
}

interface CruxInput {
  available: boolean;
  lcpMs?: number;
  fcpMs?: number;
  clsScore?: number;
  inpMs?: number;
  lcpCategory?: string;
  fcpCategory?: string;
  clsCategory?: string;
  inpCategory?: string;
}

interface MetricRow {
  metric: 'LCP' | 'INP' | 'CLS' | 'FCP';
  display: string;
  verdict: Verdict;
  goodThreshold: string;
  poorThreshold: string;
}

/** Build the table rows the report UI shows. Pure, fully testable. */
export function buildCruxRows(crux: CruxInput): MetricRow[] {
  if (!crux.available) return [];
  const rows: MetricRow[] = [];

  if (crux.lcpMs != null) {
    rows.push({
      metric: 'LCP',
      display: fmtMs(crux.lcpMs),
      verdict: classify('lcp', crux.lcpMs),
      goodThreshold: '≤ 2.5s',
      poorThreshold: '> 4.0s',
    });
  }
  if (crux.inpMs != null) {
    rows.push({
      metric: 'INP',
      display: fmtMs(crux.inpMs),
      verdict: classify('inp', crux.inpMs),
      goodThreshold: '≤ 200ms',
      poorThreshold: '> 500ms',
    });
  }
  if (crux.clsScore != null) {
    rows.push({
      metric: 'CLS',
      display: fmtCls(crux.clsScore),
      verdict: classify('cls', crux.clsScore),
      goodThreshold: '≤ 0.10',
      poorThreshold: '> 0.25',
    });
  }
  if (crux.fcpMs != null) {
    rows.push({
      metric: 'FCP',
      display: fmtMs(crux.fcpMs),
      verdict: classify('fcp', crux.fcpMs),
      goodThreshold: '≤ 1.8s',
      poorThreshold: '> 3.0s',
    });
  }
  return rows;
}

/**
 * Convert CrUX rows into AuditSignals.
 *
 * Scoring policy (CrUX is FIELD data — the most credible source we have, so
 * we deduct meaningfully but cap to leave room for other providers):
 *   - Each "poor" Core Web Vital (LCP/INP/CLS):  −8  Critical
 *   - Each "needs-improvement" CWV:              −4  Warning
 *   - FCP poor:                                  −3  Warning (FCP isn't a CWV
 *                                                    but reflects perceived speed)
 *   - All metrics good:                          +0 Pass signal (transparency)
 *   - Total CrUX deduction capped at −20 to leave headroom for lab signals.
 */
export function rowsToSignals(rows: MetricRow[], crux: CruxInput): AuditSignal[] {
  const signals: AuditSignal[] = [];
  if (rows.length === 0) return signals;

  const allGood = rows.every((r) => r.verdict === 'good');

  if (allGood) {
    signals.push({
      id: 'crux:all-good',
      category: 'performance',
      title: 'Real-user Core Web Vitals are all in the "good" range',
      description:
        'Real visitors on Chrome are experiencing fast loads, snappy interactions, and stable layouts — measured at the 75th percentile over the past 28 days. This is the field data Google uses to rank Core Web Vitals.',
      severity: 'Pass',
      impact: 'Strong signal for Search ranking and user satisfaction.',
      detail: rows.map((r) => `${r.metric}: ${r.display}`).join(' · '),
      fixTime: '0 min',
      scoreDeduction: 0,
      confidence: 'verified',
      confidenceLabel: 'VERIFIED',
      confidenceReason:
        'Metrics traced to populated percentile values in PageSpeed Insights `loadingExperience` (Chrome UX Report 28-day p75 over real user traffic).',
      impactScore: 8,
      effortScore: 1,
      priorityScore: 0,
      sourceLabel: 'Chrome UX Report (28-day p75)',
      sourceUrl: `https://pagespeed.web.dev/`,
    });
    return signals;
  }

  let totalDeduction = 0;
  const DEDUCTION_CAP = 20;

  for (const row of rows) {
    if (row.verdict === 'good') continue;

    const isCwv = row.metric !== 'FCP';
    let deduction: number;
    let severity: 'Critical' | 'Warning';

    if (row.verdict === 'poor') {
      deduction = isCwv ? 8 : 3;
      severity = isCwv ? 'Critical' : 'Warning';
    } else {
      // needs-improvement
      deduction = isCwv ? 4 : 2;
      severity = 'Warning';
    }

    // Cap total CrUX-bucket deduction
    const remaining = Math.max(0, DEDUCTION_CAP - totalDeduction);
    deduction = Math.min(deduction, remaining);
    totalDeduction += deduction;

    const fixGuides: Record<string, string> = {
      LCP: 'Optimize the LCP element: serve hero images as WebP/AVIF, use width/height attributes, preload above-fold images with `<link rel="preload">`, and reduce server response time via caching/CDN.',
      INP: 'Reduce main-thread blocking: code-split heavy JS, defer third-party scripts, replace expensive event handlers with debounced or passive variants, and break up long tasks with requestIdleCallback.',
      CLS: 'Reserve space for images and embeds with explicit width/height, avoid injecting content above existing content, and load fonts with font-display: optional or swap (with size-adjust).',
      FCP: 'Reduce render-blocking resources: inline critical CSS, defer non-critical JS, preconnect to the most important origins, and serve compressed (br/gzip) HTML.',
    };

    signals.push({
      id: `crux:${row.metric.toLowerCase()}-${row.verdict}`,
      category: 'performance',
      title:
        row.verdict === 'poor'
          ? `${row.metric} is poor for real users (${row.display})`
          : `${row.metric} needs improvement for real users (${row.display})`,
      description: fixGuides[row.metric] ?? '',
      severity,
      impact:
        row.verdict === 'poor'
          ? `Real visitors experience this metric in the slowest tier. ${isCwv ? 'Hurts Core Web Vitals ranking signals directly.' : 'Hurts perceived speed.'}`
          : `Real visitors experience this metric below the "good" threshold. ${isCwv ? 'Failing to clear "good" caps your CWV pass rate.' : ''}`,
      detail: `Field p75 from Chrome UX Report (28 days): ${row.display}. Good: ${row.goodThreshold}. Poor: ${row.poorThreshold}.`,
      fixTime: row.metric === 'CLS' ? '20-60 min' : row.metric === 'INP' ? '1-3 hours' : '30-90 min',
      scoreDeduction: deduction,
      confidence: 'verified',
      confidenceLabel: 'VERIFIED',
      confidenceReason:
        'Value taken directly from `loadingExperience.metrics.<metric>.percentile` in the PageSpeed Insights API response, which mirrors the public Chrome UX Report.',
      impactScore: row.verdict === 'poor' ? (isCwv ? 9 : 5) : isCwv ? 6 : 4,
      effortScore: row.metric === 'INP' ? 6 : row.metric === 'LCP' ? 5 : 3,
      priorityScore: row.verdict === 'poor' ? 9 : 6,
      sourceLabel: 'Chrome UX Report (28-day p75)',
      sourceUrl: 'https://pagespeed.web.dev/',
    });
  }

  // Suppress noise: if CrUX existed but everything got capped to 0, drop signals.
  // (this can't currently happen because we add at least 1 deduction before
  //  hitting cap, but defensive against future tuning.)
  return signals;
}

/** Build provider facts (zero scoring impact, just for transparency UI). */
export function buildFacts(rows: MetricRow[]): ProviderFact[] {
  const observedAt = new Date().toISOString();
  return rows.map((r) => ({
    label: `${r.metric} (p75, real users)`,
    value: r.display,
    observedAt,
  }));
}

// ────────────────────────────────────────────────────────────────────────
// Provider definition
// ────────────────────────────────────────────────────────────────────────

export const cruxFieldProvider: Provider = {
  id: 'crux-field',
  name: 'Chrome UX Report (Field)',
  defaultTimeoutMs: 1_000, // pure-CPU, no network — generous timeout

  async run(_url, probe, _signal): Promise<ProviderResult | null> {
    const started = Date.now();

    // Honesty: if PSI didn't run or CrUX wasn't populated, we don't pretend.
    const crux = probe?.lighthouse?.crux;
    if (!crux || !crux.available) return null;

    const rows = buildCruxRows(crux);
    if (rows.length === 0) return null;

    const signals = rowsToSignals(rows, crux);
    const facts = buildFacts(rows);

    const goodCount = rows.filter((r) => r.verdict === 'good').length;
    const totalCount = rows.length;
    const summary = `${goodCount}/${totalCount} metrics in the "good" range`;
    // Map to a coarse letter grade for the surface UI:
    //  4/4 good → A,  3/4 → B,  2/4 → C,  1/4 → D,  0/4 → F
    const ratio = totalCount > 0 ? goodCount / totalCount : 0;
    const letter = ratio >= 1 ? 'A' : ratio >= 0.75 ? 'B' : ratio >= 0.5 ? 'C' : ratio >= 0.25 ? 'D' : 'F';

    return {
      signals,
      facts,
      grade: { letter, summary },
      raw: { crux, rows },
      category: 'performance',
      source: {
        name: 'Chrome UX Report',
        homepage: 'https://developer.chrome.com/docs/crux',
        citationUrl: 'https://pagespeed.web.dev/',
        licenseNote: 'Free · Public dataset · No API key',
      },
      durationMs: Date.now() - started,
    };
  },
};
