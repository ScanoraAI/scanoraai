/**
 * site-aggregate.ts — Aggregate N per-page AuditReports into a site-level summary.
 *
 * The aggregation is the genuinely valuable part of multi-page auditing.
 * A single-URL audit can't tell you whether a problem is site-wide (template
 * or CMS issue — fix once) or page-specific (content gap — fix that page).
 *
 * This module answers:
 *   - What is the average score across all audited pages?
 *   - Which page is the worst? (priority fix target)
 *   - Which page is the best? (the template to replicate)
 *   - Which signals appear on 3+ pages? (template/footer/CMS issues)
 *   - Which signals appear on only 1 page? (page-specific problems)
 *
 * HONESTY CONTRACT:
 *   - We report exactly how many pages were audited.
 *   - We never extrapolate to "the whole site".
 *   - Shared-issue threshold is configurable but defaults to 3 pages
 *     (not 2, to avoid false "site-wide" labels on small audits).
 *   - All scores are arithmetic means — no weighting, no magic.
 */

import type { AuditReport, AuditSignal } from './ai-engine.js';
import { buildLinkGraph, graphToSignals } from './link-graph.js';
import type { LinkGraphResult, PageLinks } from './link-graph.js';

export interface PageSummary {
  url: string;
  auditId?: string;
  scores: {
    overall: number;
    seo: number;
    performance: number;
    ux: number;
    design: number;
  };
  signalCount: number;
  criticalCount: number;
}

export interface SharedIssue {
  /** Signal ID — matches AuditSignal.id */
  id: string;
  title: string;
  category: string;
  severity: string;
  /** How many pages this signal appeared on */
  pageCount: number;
  /** Which pages (URLs) */
  affectedUrls: string[];
  /** Max scoreDeduction across all occurrences */
  maxScoreDeduction: number;
}

export interface SiteAggregate {
  /** Arithmetic mean of per-page overall scores */
  averageScores: {
    overall: number;
    seo: number;
    performance: number;
    ux: number;
    design: number;
  };
  /** Page with the lowest overall score — the priority fix target */
  worstPage: PageSummary;
  /** Page with the highest overall score — the template to replicate */
  bestPage: PageSummary;
  /** All pages, sorted by overall score ascending */
  pages: PageSummary[];
  /**
   * Signals that appear on SHARED_THRESHOLD or more pages.
   * These are template/CMS/footer issues — fix once, fix everywhere.
   */
  sharedIssues: SharedIssue[];
  /**
   * Signals that appear on exactly 1 page.
   * These are page-specific content gaps.
   */
  uniqueIssues: SharedIssue[];
  /** Total pages audited */
  pagesAudited: number;
  /**
   * Internal-link graph for the audited subset.
   * Surfaces orphan pages (zero inbound) and dead-end pages (zero outbound).
   * Only present when the caller passes per-page link data; absent for
   * single-page audits or older history records.
   */
  linkGraph?: LinkGraphResult;
  /** ISO timestamp of when the aggregate was computed */
  aggregatedAt: string;
}

/** Minimum number of pages a signal must appear on to be "shared". */
const SHARED_THRESHOLD = 3;

/**
 * Aggregate an array of per-page AuditReports into a SiteAggregate.
 * Requires at least 1 report. Throws if reports is empty.
 *
 * @param reports        Per-page audit reports.
 * @param perPageLinks   Optional per-page outbound link data (from each
 *                       page's probe.topInternalPaths). When provided, the
 *                       aggregate will include a `linkGraph` and emit
 *                       orphan/dead-end signals into sharedIssues. Skip
 *                       this argument for single-page or legacy callers.
 * @param rootUrl        Optional root URL — required when perPageLinks is
 *                       provided. The link graph never reports the root
 *                       as orphan even if no other page links to it.
 */
export function aggregateSite(
  reports: Array<{ url: string; report: AuditReport }>,
  perPageLinks?: PageLinks[],
  rootUrl?: string,
): SiteAggregate {
  if (reports.length === 0) {
    throw new Error('aggregateSite: reports array must not be empty');
  }

  // ── Per-page summaries ────────────────────────────────────────────────────
  const pages: PageSummary[] = reports.map(({ url, report }) => ({
    url,
    ...(report.auditId !== undefined ? { auditId: report.auditId } : {}),
    scores: {
      overall: report.scores.overall,
      seo: report.scores.seo,
      performance: report.scores.performance,
      ux: report.scores.ux,
      design: report.scores.design,
    },
    signalCount: report.signals.length,
    criticalCount: report.signals.filter((s) => s.severity === 'Critical').length,
  }));

  // Sort ascending by overall score (worst first).
  const sorted = [...pages].sort((a, b) => a.scores.overall - b.scores.overall);
  const worstPage = sorted[0]!;
  const bestPage = sorted[sorted.length - 1]!;

  // ── Average scores ────────────────────────────────────────────────────────
  const n = reports.length;
  const avg = (key: keyof PageSummary['scores']) =>
    Math.round(pages.reduce((s, p) => s + p.scores[key], 0) / n);

  const averageScores = {
    overall: avg('overall'),
    seo: avg('seo'),
    performance: avg('performance'),
    ux: avg('ux'),
    design: avg('design'),
  };

  // ── Signal frequency map ──────────────────────────────────────────────────
  // For each signal ID, track which pages it appeared on and the max deduction.
  const sigMap = new Map<string, {
    signal: AuditSignal;
    urls: string[];
    maxDeduction: number;
  }>();

  for (const { url, report } of reports) {
    for (const sig of report.signals) {
      // Only count actionable signals (not Pass-level).
      if (sig.severity === 'Pass') continue;
      const existing = sigMap.get(sig.id);
      if (existing) {
        existing.urls.push(url);
        existing.maxDeduction = Math.max(existing.maxDeduction, sig.scoreDeduction ?? 0);
      } else {
        sigMap.set(sig.id, {
          signal: sig,
          urls: [url],
          maxDeduction: sig.scoreDeduction ?? 0,
        });
      }
    }
  }

  // ── Shared vs unique issues ───────────────────────────────────────────────
  const sharedIssues: SharedIssue[] = [];
  const uniqueIssues: SharedIssue[] = [];

  for (const [id, { signal, urls, maxDeduction }] of sigMap.entries()) {
    const entry: SharedIssue = {
      id,
      title: signal.title,
      category: signal.category,
      severity: signal.severity,
      pageCount: urls.length,
      affectedUrls: urls,
      maxScoreDeduction: maxDeduction,
    };
    if (urls.length >= SHARED_THRESHOLD) {
      sharedIssues.push(entry);
    } else if (urls.length === 1) {
      uniqueIssues.push(entry);
    }
    // 2-page issues are neither "shared" nor "unique" — they're in between.
    // We don't surface them in either bucket to avoid noise.
  }

  // Sort shared issues by page count desc, then by maxDeduction desc.
  sharedIssues.sort((a, b) =>
    b.pageCount !== a.pageCount
      ? b.pageCount - a.pageCount
      : b.maxScoreDeduction - a.maxScoreDeduction,
  );

  // Sort unique issues by severity then deduction.
  const severityOrder: Record<string, number> = { Critical: 0, Medium: 1, Low: 2 };
  uniqueIssues.sort((a, b) =>
    (severityOrder[a.severity] ?? 3) !== (severityOrder[b.severity] ?? 3)
      ? (severityOrder[a.severity] ?? 3) - (severityOrder[b.severity] ?? 3)
      : b.maxScoreDeduction - a.maxScoreDeduction,
  );

  // ── Internal-link graph (optional, multi-page only) ──────────────────────
  let linkGraph: LinkGraphResult | undefined;
  if (perPageLinks && perPageLinks.length > 0 && rootUrl && reports.length >= 2) {
    const crawledUrls = reports.map((r) => r.url);
    linkGraph = buildLinkGraph(crawledUrls, perPageLinks, rootUrl);

    // Fold link-graph signals into the appropriate bucket. They affect the
    // SITE not any single page, so we treat them as "shared" issues by
    // construction (they describe the multi-page structure).
    const linkGraphSignals = graphToSignals(linkGraph);
    for (const sig of linkGraphSignals) {
      if (sig.severity === 'Pass') continue;
      sharedIssues.unshift({
        id: sig.id,
        title: sig.title,
        category: sig.category,
        severity: sig.severity,
        // The signal applies to every page in scope; surface as such.
        pageCount: linkGraph.pagesAnalyzed,
        affectedUrls:
          sig.id === 'link-graph:orphan-pages'
            ? linkGraph.orphans.map((o) => o.url)
            : sig.id === 'link-graph:dead-end-pages'
              ? linkGraph.deadEnds.map((d) => d.url)
              : crawledUrls,
        maxScoreDeduction: sig.scoreDeduction ?? 0,
      });
    }
  }

  return {
    averageScores,
    worstPage,
    bestPage,
    pages: sorted,
    sharedIssues,
    uniqueIssues,
    pagesAudited: n,
    ...(linkGraph ? { linkGraph } : {}),
    aggregatedAt: new Date().toISOString(),
  };
}
