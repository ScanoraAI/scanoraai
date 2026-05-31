/**
 * Structured diff between two AuditReport snapshots
 * ─────────────────────────────────────────────────
 *
 * Why this exists:
 *   Audit history (audit-history.ts) only persists the overall score per
 *   URL. That answers "did my score go up?" but NOT "which specific issues
 *   did I actually fix?" Users who pay $499 for the rebuild and re-audit
 *   want a receipt — proof that the fixes they paid for moved the needle
 *   on the exact signals the original audit flagged.
 *
 *   This module produces that receipt: a deterministic, typed diff between
 *   two full AuditReport objects. It says exactly:
 *     - which signals were RESOLVED (present in prev, gone in curr)
 *     - which signals were INTRODUCED (gone in prev, present in curr)
 *     - which signals had their SEVERITY change in either direction
 *     - what the overall + per-category score deltas are
 *     - which third-party providers became available or unavailable
 *       between runs (so a "missing" signal isn't read as "fixed" when
 *       it's actually just "couldn't measure this time")
 *
 * Key honesty rule:
 *   When a signal is missing from curr because the source provider didn't
 *   run (e.g. PSI was rate-limited this time but ran last time), we do NOT
 *   classify it as "resolved". It goes into the `coverageChanges` bucket
 *   instead, and the UI surfaces it as "couldn't compare — source
 *   unavailable this run". This is the difference between "I fixed it"
 *   and "the audit forgot to look".
 *
 *   We detect this by inspecting `report.dataSources` — the per-category
 *   provenance map the engine already tracks. A category that downgraded
 *   from `lighthouse|probe` to `unverified` cannot be trusted to produce
 *   resolved-signal claims for that category.
 *
 * Pure function: no DB calls, no I/O, no clock reads. The two reports are
 * the only inputs. This makes the module trivially testable and lets the
 * API endpoint stay thin.
 */

import type { AuditReport, AuditSignal, Category, Severity } from './ai-engine.js';

/** Signal-level diff entry. */
export interface SignalDiffEntry {
  id: string;
  category: Category;
  title: string;
  severity: Severity;
}

export interface SeverityChangeEntry extends SignalDiffEntry {
  previousSeverity: Severity;
  newSeverity: Severity;
  /** True when the new severity is less serious than the previous one. */
  improved: boolean;
}

/** Per-category score delta. */
export interface CategoryDelta {
  category: 'overall' | Category;
  previousScore: number;
  currentScore: number;
  delta: number;
  /** True when the score went up (improved). */
  improved: boolean;
}

/**
 * Coverage change for a single category — flags when the data sources
 * available between the two runs aren't comparable.
 */
export interface CoverageChange {
  category: Category;
  previousSources: string[];
  currentSources: string[];
  /** True when the current run has fewer sources than the previous one. */
  coverageDegraded: boolean;
}

export interface AuditDiff {
  previousScannedAt: string;
  currentScannedAt: string;
  /** Wall-clock days between the two scans (rounded to one decimal). */
  daysBetween: number;
  /** Score deltas: overall + four categories. */
  scoreDeltas: CategoryDelta[];
  /** Signals present in prev but missing in curr — likely fixes. */
  resolved: SignalDiffEntry[];
  /** Signals new in curr — likely regressions. */
  introduced: SignalDiffEntry[];
  /** Signals on both sides whose severity moved. */
  severityChanges: SeverityChangeEntry[];
  /**
   * Categories whose source coverage changed between runs. Resolved-signal
   * claims for these categories should be shown with a caveat.
   */
  coverageChanges: CoverageChange[];
  /** Whether at least one resolved/introduced/severity event was found. */
  hasMeaningfulChange: boolean;
  /** Human-readable headline for the UI ("3 issues resolved · 1 new"). */
  summary: string;
}

/** Severity ordering — higher number = more serious. */
const SEVERITY_RANK: Record<Severity, number> = {
  Critical: 5,
  High: 4,
  Warning: 3,
  Medium: 2,
  Low: 1,
  Pass: 0,
};

/**
 * Strict score-rounding helper. Reports occasionally carry fractional
 * scores (e.g. 87.4) — we round here for stable display + delta math.
 */
function roundScore(n: number): number {
  return Math.round(n);
}

/** Index a signal list by id for O(1) lookup during the diff walk. */
function indexById(signals: AuditSignal[]): Map<string, AuditSignal> {
  const out = new Map<string, AuditSignal>();
  for (const s of signals) {
    // Last-write-wins on collisions — engine already de-duplicates, but
    // be defensive in case persisted reports predate the de-dup logic.
    out.set(s.id, s);
  }
  return out;
}

/**
 * Read the per-category sources map off a report. The engine populates
 * `dataSources`, but older persisted reports (pre-v7) may lack it. We
 * fall back to a heuristic: if `lighthouseAvailable === false` we know
 * Performance was probe-only; everything else gets marked 'probe'.
 */
function readSources(report: AuditReport): Record<Category, string[]> {
  const ds = report.dataSources;
  const fallback: Record<Category, string[]> = {
    seo: ['probe'],
    design: ['probe'],
    ux: ['probe'],
    performance: report.lighthouseAvailable === false ? ['unverified'] : ['probe'],
    security: ['probe'],
    accessibility: ['probe'],
  };
  if (!ds) return fallback;

  function toSources(entry: { probe: boolean; lighthouse: boolean; verified: boolean }): string[] {
    const out: string[] = [];
    if (entry.probe) out.push('probe');
    if (entry.lighthouse) out.push('lighthouse');
    if (entry.verified) out.push('verified');
    return out.length > 0 ? out : ['probe'];
  }

  return {
    seo: toSources(ds.seo),
    design: toSources(ds.design),
    ux: toSources(ds.ux),
    performance: toSources(ds.performance),
    security: ['probe'],
    accessibility: ['probe'],
  };
}

/**
 * Compute the structured diff between a previous and current report.
 *
 * Both arguments must be parsed AuditReport objects (caller is responsible
 * for JSON.parse and shape-checking — we trust the types). If either side
 * is missing the new fields we want, the heuristic in readSources() and
 * the optional-chaining elsewhere keeps the function from crashing.
 */
export function diffAuditReports(prev: AuditReport, curr: AuditReport): AuditDiff {
  const prevSignals = indexById(prev.signals ?? []);
  const currSignals = indexById(curr.signals ?? []);

  const prevSources = readSources(prev);
  const currSources = readSources(curr);

  // ── Coverage changes ─────────────────────────────────────────────────
  const coverageChanges: CoverageChange[] = [];
  const allCategories: Category[] = ['seo', 'design', 'ux', 'performance'];
  for (const cat of allCategories) {
    const before = prevSources[cat];
    const after = currSources[cat];
    const changed =
      before.length !== after.length ||
      before.some((s, i) => s !== after[i]);
    if (!changed) continue;
    // "Degraded" = current run is missing a source the previous one had.
    const lostSource = before.some((s) => !after.includes(s));
    coverageChanges.push({
      category: cat,
      previousSources: before,
      currentSources: after,
      coverageDegraded: lostSource,
    });
  }
  const degradedCategories = new Set(
    coverageChanges.filter((c) => c.coverageDegraded).map((c) => c.category),
  );

  // ── Resolved signals ──────────────────────────────────────────────────
  // A signal is "resolved" only when:
  //   1. It was in prev,
  //   2. It is NOT in curr, AND
  //   3. The category's source coverage didn't degrade (otherwise we
  //      can't claim the fix — the source just didn't run).
  const resolved: SignalDiffEntry[] = [];
  for (const [id, sig] of prevSignals) {
    if (currSignals.has(id)) continue;
    if (degradedCategories.has(sig.category)) continue;
    resolved.push({
      id,
      category: sig.category,
      title: sig.title,
      severity: sig.severity,
    });
  }

  // ── Introduced signals ────────────────────────────────────────────────
  // Symmetric: present in curr, absent in prev. Coverage check applies in
  // reverse — if the current run has MORE sources than the previous one,
  // a "new" signal might just be one we couldn't see before. We mark
  // those as introduced anyway but the coverage panel tells the story.
  const introduced: SignalDiffEntry[] = [];
  for (const [id, sig] of currSignals) {
    if (prevSignals.has(id)) continue;
    introduced.push({
      id,
      category: sig.category,
      title: sig.title,
      severity: sig.severity,
    });
  }

  // ── Severity changes ──────────────────────────────────────────────────
  const severityChanges: SeverityChangeEntry[] = [];
  for (const [id, prevSig] of prevSignals) {
    const currSig = currSignals.get(id);
    if (!currSig) continue;
    if (prevSig.severity === currSig.severity) continue;
    severityChanges.push({
      id,
      category: currSig.category,
      title: currSig.title,
      severity: currSig.severity,
      previousSeverity: prevSig.severity,
      newSeverity: currSig.severity,
      improved: SEVERITY_RANK[currSig.severity] < SEVERITY_RANK[prevSig.severity],
    });
  }

  // ── Score deltas ──────────────────────────────────────────────────────
  const scoreDeltas: CategoryDelta[] = [
    { category: 'overall',     ...buildDelta(prev.scores.overall,     curr.scores.overall) },
    { category: 'seo',         ...buildDelta(prev.scores.seo,         curr.scores.seo) },
    { category: 'design',      ...buildDelta(prev.scores.design,      curr.scores.design) },
    { category: 'ux',          ...buildDelta(prev.scores.ux,          curr.scores.ux) },
    { category: 'performance', ...buildDelta(prev.scores.performance, curr.scores.performance) },
  ];

  // ── Days between ──────────────────────────────────────────────────────
  const prevTs = new Date(prev.scannedAt).getTime();
  const currTs = new Date(curr.scannedAt).getTime();
  const daysBetween =
    Number.isFinite(prevTs) && Number.isFinite(currTs)
      ? Math.round(((currTs - prevTs) / (1000 * 60 * 60 * 24)) * 10) / 10
      : 0;

  const hasMeaningfulChange =
    resolved.length > 0 || introduced.length > 0 || severityChanges.length > 0;

  return {
    previousScannedAt: prev.scannedAt,
    currentScannedAt: curr.scannedAt,
    daysBetween,
    scoreDeltas,
    resolved,
    introduced,
    severityChanges,
    coverageChanges,
    hasMeaningfulChange,
    summary: buildSummary(resolved.length, introduced.length, severityChanges.length, scoreDeltas[0]!),
  };
}

function buildDelta(prev: number, curr: number): { previousScore: number; currentScore: number; delta: number; improved: boolean } {
  const previousScore = roundScore(prev);
  const currentScore = roundScore(curr);
  const delta = currentScore - previousScore;
  return { previousScore, currentScore, delta, improved: delta > 0 };
}

function buildSummary(
  resolvedCount: number,
  introducedCount: number,
  severityChangeCount: number,
  overall: CategoryDelta,
): string {
  const parts: string[] = [];
  if (overall.delta !== 0) {
    const sign = overall.delta > 0 ? '+' : '';
    parts.push(`Overall score ${sign}${overall.delta}`);
  }
  if (resolvedCount > 0) {
    parts.push(`${resolvedCount} issue${resolvedCount === 1 ? '' : 's'} resolved`);
  }
  if (introducedCount > 0) {
    parts.push(`${introducedCount} new issue${introducedCount === 1 ? '' : 's'}`);
  }
  if (severityChangeCount > 0) {
    parts.push(`${severityChangeCount} severity change${severityChangeCount === 1 ? '' : 's'}`);
  }
  if (parts.length === 0) return 'No measurable changes between the two runs.';
  return parts.join(' · ');
}
