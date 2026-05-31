/**
 * Carbon context (Layer: contextualization)
 *
 * Auditor finding (May 2026): "0.45g of CO₂ per page view" is a meaningless
 * raw number to non-experts. Pair it with reference-class context and a
 * one-line, severity-graded recommendation so users can act on it.
 *
 * Honesty contract:
 *   - We do NOT invent a global percentile from our own audit corpus
 *     (~hundreds of audits is statistically meaningless next to Website
 *     Carbon's ~50M-site reference). We surface Website Carbon's own
 *     `cleanerThan` percentile verbatim and anchor against their published
 *     global average.
 *   - The "your past audits" history line uses our own per-URL carbon
 *     history but is honestly scoped — "your site over time", never
 *     positioned as a global benchmark.
 *   - Recommendations are deterministic, derived from the input numbers,
 *     and never claim outcomes ("X will reduce CO₂ by Y%"). They point to
 *     the same fixes that already improve performance, since page weight
 *     drives both.
 *
 * Source: https://www.websitecarbon.com/
 *   "The average website tested produces 0.36g of CO2 per page view." —
 *   Website Carbon, methodology page (read 2026-05).
 */

import fs from 'fs';
import path from 'path';
import crypto from 'crypto';

/**
 * Website Carbon's published global average grams of CO₂ per page view.
 * Used as a reference-class anchor only. If their methodology updates this
 * figure, update the constant and re-run the audit-history snapshot tests.
 */
export const WEBSITE_CARBON_GLOBAL_AVERAGE_GRAMS = 0.36;

const CARBON_HISTORY_DIR = '/private/carbon-history';
const MAX_CARBON_HISTORY_PER_URL = 20;

export interface CarbonHistoryEntry {
  /** Grams of CO₂ per page view (grid energy mix). */
  grams: number;
  /** ISO timestamp of the audit. */
  scannedAt: string;
}

export interface CarbonHistoryRecord {
  urlHash: string;
  url: string;
  entries: CarbonHistoryEntry[];
}

export interface CarbonContext {
  /**
   * One-line comparison against Website Carbon's published global average.
   * Always present when grams is a number (we always know the average).
   */
  globalContext: string;
  /**
   * One-line comparison against this URL's prior carbon readings. Only
   * present when ≥1 prior reading exists — we will not invent context.
   */
  historyContext: string | null;
  /**
   * Deterministic, severity-graded recommendation. Always present.
   */
  recommendation: string;
}

// ════════════════════════════════════════════════════════════════════════
// Persistence — separate file from score history so the existing
// audit-history.ts API is unaffected.
// ════════════════════════════════════════════════════════════════════════

function urlHash(url: string): string {
  return crypto.createHash('sha256').update(url.toLowerCase().trim()).digest('hex').slice(0, 16);
}

function carbonHistoryPath(hash: string): string {
  return path.join(CARBON_HISTORY_DIR, `${hash}.json`);
}

function ensureDir(): void {
  try {
    if (!fs.existsSync(CARBON_HISTORY_DIR)) {
      fs.mkdirSync(CARBON_HISTORY_DIR, { recursive: true });
    }
  } catch {
    // Non-fatal — history is best-effort.
  }
}

export function loadCarbonHistory(url: string): CarbonHistoryRecord | null {
  try {
    ensureDir();
    const filePath = carbonHistoryPath(urlHash(url));
    if (!fs.existsSync(filePath)) return null;
    const raw = fs.readFileSync(filePath, 'utf-8');
    return JSON.parse(raw) as CarbonHistoryRecord;
  } catch {
    return null;
  }
}

export function saveCarbonHistory(url: string, grams: number, scannedAt: string): void {
  if (!Number.isFinite(grams) || grams < 0) return;
  try {
    ensureDir();
    const hash = urlHash(url);
    const filePath = carbonHistoryPath(hash);

    let record: CarbonHistoryRecord = { urlHash: hash, url, entries: [] };
    if (fs.existsSync(filePath)) {
      try {
        record = JSON.parse(fs.readFileSync(filePath, 'utf-8')) as CarbonHistoryRecord;
      } catch {
        // Corrupt file — start fresh rather than throw.
      }
    }
    record.entries.push({ grams, scannedAt });
    if (record.entries.length > MAX_CARBON_HISTORY_PER_URL) {
      record.entries = record.entries.slice(-MAX_CARBON_HISTORY_PER_URL);
    }
    fs.writeFileSync(filePath, JSON.stringify(record, null, 2), 'utf-8');
  } catch {
    // Non-fatal.
  }
}

// ════════════════════════════════════════════════════════════════════════
// Context builder — pure function, fully testable.
// ════════════════════════════════════════════════════════════════════════

export interface BuildCarbonContextInput {
  /** Grams of CO₂ per page view (grid mix), as returned by Website Carbon. */
  co2GramsGrid: number | null;
  /** Website Carbon's `cleanerThan` percentile (0..100). */
  cleanerThanPercent: number | null;
  /** Whether the host is in The Green Web Foundation database. */
  green: boolean;
  /**
   * Prior carbon readings for this URL, oldest first. Optional — when
   * absent or empty, historyContext is null (we do not invent context).
   */
  priorReadings?: CarbonHistoryEntry[];
}

/**
 * Round to 2 decimal places without trailing zeros (0.30 → "0.3", 0.456 → "0.46").
 */
function fmt(grams: number): string {
  return Number(grams.toFixed(2)).toString();
}

/**
 * Build the three-part carbon context block. Pure function.
 */
export function buildCarbonContext(input: BuildCarbonContextInput): CarbonContext {
  const { co2GramsGrid, cleanerThanPercent, green, priorReadings } = input;

  // ── 1. Global anchor ────────────────────────────────────────────────
  let globalContext: string;
  if (co2GramsGrid === null) {
    globalContext =
      `Website Carbon could not estimate page-view emissions for this URL. ` +
      `The global average across the ~50M sites Website Carbon has tested is ` +
      `${WEBSITE_CARBON_GLOBAL_AVERAGE_GRAMS}g of CO₂ per view.`;
  } else {
    const ratio = co2GramsGrid / WEBSITE_CARBON_GLOBAL_AVERAGE_GRAMS;
    let comparison: string;
    if (ratio < 0.5) {
      const factor = (1 / ratio).toFixed(1);
      comparison = `~${factor}× lower than the global average`;
    } else if (ratio < 0.85) {
      const pct = Math.round((1 - ratio) * 100);
      comparison = `${pct}% below the global average`;
    } else if (ratio <= 1.15) {
      comparison = `roughly the global average`;
    } else if (ratio <= 2) {
      const pct = Math.round((ratio - 1) * 100);
      comparison = `${pct}% above the global average`;
    } else {
      const factor = ratio.toFixed(1);
      comparison = `~${factor}× the global average`;
    }
    const percentileNote =
      cleanerThanPercent !== null
        ? ` Website Carbon ranks it cleaner than ${cleanerThanPercent}% of the ~50M sites in their dataset.`
        : '';
    globalContext =
      `${fmt(co2GramsGrid)}g CO₂ per page view — ${comparison} ` +
      `(${WEBSITE_CARBON_GLOBAL_AVERAGE_GRAMS}g, Website Carbon).${percentileNote}`;
  }

  // ── 2. Per-URL history anchor ───────────────────────────────────────
  let historyContext: string | null = null;
  if (co2GramsGrid !== null && priorReadings && priorReadings.length > 0) {
    // Use the most recent prior reading for direction, and the full set for trend.
    const last = priorReadings[priorReadings.length - 1]!;
    const deltaGrams = co2GramsGrid - last.grams;
    const deltaPctRaw = last.grams > 0 ? (deltaGrams / last.grams) * 100 : 0;
    const deltaPct = Math.abs(Math.round(deltaPctRaw));
    let trend: string;
    if (Math.abs(deltaGrams) < 0.005) {
      trend = `unchanged from your previous audit (${fmt(last.grams)}g)`;
    } else if (deltaGrams < 0) {
      trend = `down ${deltaPct}% from your previous audit (${fmt(last.grams)}g → ${fmt(co2GramsGrid)}g)`;
    } else {
      trend = `up ${deltaPct}% from your previous audit (${fmt(last.grams)}g → ${fmt(co2GramsGrid)}g)`;
    }
    const auditWord = priorReadings.length === 1 ? 'audit' : 'audits';
    historyContext = `Your site over time: ${trend}. Based on ${priorReadings.length} prior ${auditWord} we've stored for this URL.`;
  }

  // ── 3. Recommendation ───────────────────────────────────────────────
  let recommendation: string;
  if (cleanerThanPercent === null) {
    recommendation =
      `No percentile available — Website Carbon could not score this URL. ` +
      `Reducing page weight (images, fonts, JS) is the most reliable lever and also improves performance.`;
  } else if (cleanerThanPercent >= 80) {
    recommendation = green
      ? `Already in the top 20% globally and on a verified green host. No action needed for sustainability — focus on other categories.`
      : `Top 20% globally for page-view emissions. Hosting with a Green Web Foundation–listed provider would push grid-mix figures further down.`;
  } else if (cleanerThanPercent >= 50) {
    recommendation =
      `Above-median for emissions. The single biggest lever is reducing transferred bytes — compress and lazy-load images, drop unused JS bundles, and cache aggressively. These same fixes lift Performance scores.`;
  } else if (cleanerThanPercent >= 20) {
    recommendation =
      `Below-median for emissions. Audit images first (largest typical contributor), then defer or split JavaScript bundles. ${green ? 'Your green host already cuts emissions vs. grid mix.' : 'Switching to a Green Web Foundation–listed host would cut grid-mix emissions further.'}`;
  } else {
    recommendation =
      `Bottom 20% globally — heavy page weight is the dominant factor. Compress images to modern formats (AVIF/WebP), serve responsive sizes, defer non-critical JS, and remove unused CSS. ${green ? '' : 'A green-energy host would also help.'}`.trim();
  }

  return { globalContext, historyContext, recommendation };
}
