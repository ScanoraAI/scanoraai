/**
 * Competitor benchmarking
 * ───────────────────────
 *
 * Pure module that takes two LighthouseMetrics snapshots (the user's site
 * and a rival's) and produces a head-to-head comparison: LCP, CLS, INP,
 * TBT, FCP, performance score. The comparison is informational only — it
 * never feeds back into the user's score formula.
 *
 * Why this is a pure module:
 *   The PSI calls (which cost real quota) live in pagespeed.ts. This file
 *   just consumes the LighthouseMetrics those calls produce. Keeping the
 *   benchmarking math separate from the network layer means:
 *     1. We can unit-test the comparison logic with synthetic metrics.
 *     2. The benchmark API endpoint stays a thin shim around fetchLighthouse
 *        + this comparator.
 *     3. The same comparator can be reused if we ever want to compare two
 *        URLs the user already ran (no new network cost).
 *
 * Honesty rules baked into this module:
 *   - When the rival is missing a metric (e.g. INP unavailable, CLS null),
 *     we report "not available" rather than treating null as zero. A
 *     missing metric on one side cannot be used to claim victory.
 *   - The "winner" verdict only fires when BOTH sides have a value AND the
 *     gap is meaningful (>5% relative for time metrics, >0.01 absolute for
 *     CLS). Tiny gaps below the noise floor return verdict='tie'.
 *   - We surface noise floors per-metric so the UI can label close calls
 *     honestly ("within margin of error").
 */

import type { LighthouseMetrics } from './pagespeed.js';

export type Verdict = 'user-wins' | 'rival-wins' | 'tie' | 'incomparable';

export interface MetricComparison {
  /** Metric short name (e.g. "LCP"). */
  metric: string;
  /** Long, user-facing label. */
  label: string;
  /** Units string for display ("ms", "s", "" for unitless). */
  units: string;
  /** User's value. null when missing. */
  userValue: number | null;
  /** Rival's value. null when missing. */
  rivalValue: number | null;
  /** Signed gap (user - rival). null when either side is missing. */
  delta: number | null;
  /** Relative gap as a percentage of the slower side. null when missing. */
  deltaPct: number | null;
  /** True when LOWER is better (most metrics) — used for verdict math. */
  lowerIsBetter: boolean;
  /** Final verdict for this metric. */
  verdict: Verdict;
}

export interface BenchmarkResult {
  userUrl: string;
  rivalUrl: string;
  scoredAt: string;
  /** Per-metric comparison rows. Stable order, suitable for a table. */
  metrics: MetricComparison[];
  /** Headline string ("You win 3 of 5 metrics"). */
  headline: string;
  /** True when user beats rival on a strict majority of comparable metrics. */
  userOverallWinner: boolean;
}

/**
 * Noise floor for treating a metric as "tied". Below these thresholds the
 * gap is within typical PSI run-to-run variance — even with 5-run medians
 * you can see ±3-5% on a single LCP measurement, so we don't claim a win
 * on tiny gaps.
 *
 * Numbers tuned from real PSI variance observed in our own engine telemetry
 * (variance is reported via the engine's score-stability panel).
 */
const NOISE_FLOOR_PCT = 5; // 5% relative gap for time-based metrics
const CLS_NOISE_FLOOR_ABS = 0.01; // CLS gap < 0.01 is a tie
const SCORE_NOISE_FLOOR_ABS = 3; // performance score gap < 3 points is a tie

/**
 * Decide the verdict for a single metric. Encapsulates all the noise-floor
 * and missing-data rules so the comparator stays declarative.
 */
function decideVerdict(
  userValue: number | null,
  rivalValue: number | null,
  lowerIsBetter: boolean,
  noiseFloorAbs: number | null,
  noiseFloorPct: number,
): { verdict: Verdict; delta: number | null; deltaPct: number | null } {
  if (userValue == null || rivalValue == null) {
    return { verdict: 'incomparable', delta: null, deltaPct: null };
  }
  const delta = userValue - rivalValue;
  const denom = Math.max(Math.abs(userValue), Math.abs(rivalValue), 1);
  const deltaPct = Math.round((delta / denom) * 1000) / 10; // 1 decimal place

  // Tie if within absolute or relative noise floor.
  if (noiseFloorAbs !== null && Math.abs(delta) < noiseFloorAbs) {
    return { verdict: 'tie', delta, deltaPct };
  }
  if (Math.abs(deltaPct) < noiseFloorPct) {
    return { verdict: 'tie', delta, deltaPct };
  }

  // Lower-is-better metric: user wins when their value is smaller.
  if (lowerIsBetter) {
    return {
      verdict: delta < 0 ? 'user-wins' : 'rival-wins',
      delta,
      deltaPct,
    };
  }
  // Higher-is-better (only the perf score in our table).
  return {
    verdict: delta > 0 ? 'user-wins' : 'rival-wins',
    delta,
    deltaPct,
  };
}

/**
 * Read a metric value from a LighthouseMetrics object, returning null when
 * the field is undefined / null / non-finite. We never coerce missing data
 * to zero — null propagates through the verdict logic so a missing metric
 * yields verdict='incomparable'.
 *
 * Fields:
 *   - performanceScore, lcpMs, fcpMs, tbtMs, clsScore — direct fields on
 *     LighthouseMetrics (lab data, populated when PSI runs succeed).
 *   - inpMs — only present in the CrUX field-data sub-object. Unlike LCP,
 *     INP has no lab equivalent because it requires real user interaction
 *     to measure. We pull it from crux.inpMs when crux.available is true.
 */
function readMetric(m: LighthouseMetrics | null, key: 'performanceScore' | 'lcpMs' | 'clsScore' | 'tbtMs' | 'fcpMs' | 'inpMs'): number | null {
  if (!m) return null;
  if (key === 'inpMs') {
    // CrUX-only field. m.crux is guaranteed present per the type, but
    // available/inpMs are optional.
    const v = m.crux?.available ? m.crux.inpMs : undefined;
    if (typeof v !== 'number' || !Number.isFinite(v)) return null;
    return v;
  }
  const v = m[key];
  if (typeof v !== 'number' || !Number.isFinite(v)) return null;
  return v;
}

/**
 * Build the head-to-head comparison. Both arguments may be null when
 * fetchLighthouse failed — the result simply marks every row 'incomparable'
 * in that case so the UI shows a clear "couldn't measure" state.
 */
export function compareToRival(
  userUrl: string,
  rivalUrl: string,
  user: LighthouseMetrics | null,
  rival: LighthouseMetrics | null,
  scoredAt: string = new Date().toISOString(),
): BenchmarkResult {
  type MetricSpec = {
    metric: string;
    label: string;
    units: string;
    key: 'performanceScore' | 'lcpMs' | 'clsScore' | 'tbtMs' | 'fcpMs' | 'inpMs';
    lowerIsBetter: boolean;
    noiseFloorAbs: number | null;
  };

  const SPECS: MetricSpec[] = [
    { metric: 'LCP',   label: 'Largest Contentful Paint',         units: 'ms', key: 'lcpMs',            lowerIsBetter: true,  noiseFloorAbs: null },
    { metric: 'CLS',   label: 'Cumulative Layout Shift',          units: '',   key: 'clsScore',         lowerIsBetter: true,  noiseFloorAbs: CLS_NOISE_FLOOR_ABS },
    { metric: 'INP',   label: 'Interaction to Next Paint (CrUX)', units: 'ms', key: 'inpMs',            lowerIsBetter: true,  noiseFloorAbs: null },
    { metric: 'TBT',   label: 'Total Blocking Time',              units: 'ms', key: 'tbtMs',            lowerIsBetter: true,  noiseFloorAbs: null },
    { metric: 'FCP',   label: 'First Contentful Paint',           units: 'ms', key: 'fcpMs',            lowerIsBetter: true,  noiseFloorAbs: null },
    { metric: 'Score', label: 'Performance score',                units: '',   key: 'performanceScore', lowerIsBetter: false, noiseFloorAbs: SCORE_NOISE_FLOOR_ABS },
  ];

  const metrics: MetricComparison[] = SPECS.map((s) => {
    const userValue = readMetric(user, s.key);
    const rivalValue = readMetric(rival, s.key);
    const { verdict, delta, deltaPct } = decideVerdict(
      userValue,
      rivalValue,
      s.lowerIsBetter,
      s.noiseFloorAbs,
      NOISE_FLOOR_PCT,
    );
    return {
      metric: s.metric,
      label: s.label,
      units: s.units,
      userValue,
      rivalValue,
      delta,
      deltaPct,
      lowerIsBetter: s.lowerIsBetter,
      verdict,
    };
  });

  const userWins = metrics.filter((m) => m.verdict === 'user-wins').length;
  const rivalWins = metrics.filter((m) => m.verdict === 'rival-wins').length;
  const ties = metrics.filter((m) => m.verdict === 'tie').length;
  const comparable = metrics.length - metrics.filter((m) => m.verdict === 'incomparable').length;

  let headline: string;
  if (comparable === 0) {
    headline = 'No metrics could be compared (one or both sites returned no Lighthouse data).';
  } else if (userWins > rivalWins) {
    headline = `Your site wins ${userWins} of ${comparable} comparable metric${comparable === 1 ? '' : 's'}.`;
  } else if (rivalWins > userWins) {
    headline = `The rival site wins ${rivalWins} of ${comparable} comparable metric${comparable === 1 ? '' : 's'}.`;
  } else if (ties === comparable) {
    headline = 'Both sites are within the noise floor on every comparable metric — effectively tied.';
  } else {
    headline = `Tied: ${userWins} wins each across ${comparable} comparable metrics.`;
  }

  return {
    userUrl,
    rivalUrl,
    scoredAt,
    metrics,
    headline,
    userOverallWinner: userWins > rivalWins,
  };
}
