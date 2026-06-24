/**
 * POST /api/site-audit
 *
 * Multi-page site audit endpoint.
 *
 * WHAT IT DOES:
 *   1. Accepts a root URL.
 *   2. Runs the existing single-page audit on the homepage.
 *   3. Discovers up to MAX_PAGES-1 additional internal pages from the
 *      homepage probe result (internal links + sitemap fallback).
 *   4. Audits each discovered page SEQUENTIALLY with a politeness delay
 *      between requests (no thundering herd on the target site or PSI).
 *   5. Aggregates all per-page reports into a SiteAggregate.
 *   6. Persists the site audit and returns a shareable ID.
 *
 * HONESTY CONTRACT:
 *   - Hard cap at MAX_PAGES pages, enforced here and in site-crawler.ts.
 *   - We report exactly how many pages were audited, not "the whole site".
 *   - If a page fails to audit (timeout, blocked, error), we record the
 *     failure and continue — we never silently drop it.
 *   - Progress is streamed via SSE so the UI can show per-page status.
 *
 * ARCHITECTURE:
 *   - Sequential (not parallel) page audits. Parallel would exhaust the
 *     PSI key pool (4 keys × 5 runs each = 20 slots per audit; 10 pages
 *     parallel = 200 slots = instant key exhaustion).
 *   - 3-second politeness delay between page audits.
 *   - 12-minute total watchdog (vs 4-min for single-page audits).
 *   - Each per-page audit reuses the ENTIRE existing audit pipeline
 *     (probeUrl → generateAuditReport → Lighthouse). Zero code duplication.
 *   - Per-page results are saved to audit_results individually so they
 *     get their own shareable /report/:id links.
 *   - The site-level aggregate is saved to site_audits.
 */

import type { Request, Response } from 'express';
import { isValidWebUrl } from '../../../lib/url-validation.js';
import { discoverPages } from '../../../lib/site-crawler.js';
import { aggregateSite } from '../../../lib/site-aggregate.js';
import { generateSiteAuditId, saveSiteAudit } from '../../site-audit-store.js';
import { checkRateLimit } from '../../lib/rate-limiter.js';

// ─── Types ────────────────────────────────────────────────────────────────────

export interface SiteAuditJob {
  id: string;
  rootUrl: string;
  status: 'pending' | 'running' | 'done' | 'error';
  /** Pages completed so far (including homepage) */
  pagesComplete: number;
  /** Total pages to audit (known after discovery) */
  pagesTotal: number;
  /** Per-page status log */
  pageLog: Array<{
    url: string;
    status: 'pending' | 'running' | 'done' | 'error';
    score?: number;
    error?: string;
  }>;
  /** Final aggregate result — set when status = 'done' */
  result?: import('../../../lib/site-aggregate.js').SiteAggregate;
  /** Per-page AuditReport results */
  pageReports?: Array<{ url: string; report: import('../../../lib/ai-engine.js').AuditReport }>;
  /** Shareable site audit ID */
  siteAuditId?: string;
  /** Discovery metadata */
  crawlResult?: import('../../../lib/site-crawler.js').CrawlResult;
  error?: string;
  startedAt: string;
  completedAt?: string;
  /** Attributed user — null for anonymous audits */
  userId?: string | null;
  /** Whether the user had a paid order at the time of the audit */
  isPaid?: boolean;
}

// ─── In-memory job store ──────────────────────────────────────────────────────
// Same pattern as the single-page audit job store. Jobs live for 30 minutes
// then are eligible for cleanup. The persistent result is in site_audits.

declare global {
  var __scanoraaSiteJobs: Map<string, SiteAuditJob> | undefined;
}
const _jobs: Map<string, SiteAuditJob> =
  globalThis.__scanoraaSiteJobs ?? new Map<string, SiteAuditJob>();
globalThis.__scanoraaSiteJobs = _jobs;

const JOB_TTL_MS = 30 * 60 * 1000; // 30 minutes
const POLITENESS_DELAY_MS = 3_000;  // 3s between page audits
const WATCHDOG_MS = 12 * 60 * 1000; // 12 minutes total

// Periodic cleanup of old jobs (runs every 10 min, unref'd so it doesn't
// block process exit).
const _cleanup = setInterval(() => {
  const cutoff = Date.now() - JOB_TTL_MS;
  for (const [id, job] of _jobs.entries()) {
    if (new Date(job.startedAt).getTime() < cutoff) {
      _jobs.delete(id);
    }
  }
}, 10 * 60 * 1000);
if (typeof _cleanup.unref === 'function') _cleanup.unref();

// ─── Helpers ──────────────────────────────────────────────────────────────────

function generateJobId(): string {
  return `sa_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`;
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

// ─── Core runner ─────────────────────────────────────────────────────────────

async function runSiteAudit(job: SiteAuditJob): Promise<void> {
  const watchdog = setTimeout(() => {
    if (job.status === 'running' || job.status === 'pending') {
      job.status = 'error';
      job.error = 'Site audit timed out after 12 minutes. Partial results may be available.';
      job.completedAt = new Date().toISOString();
    }
  }, WATCHDOG_MS);
  if (typeof watchdog.unref === 'function') watchdog.unref();

  try {
    job.status = 'running';

    // ── Step 1: Audit the homepage ──────────────────────────────────────────
    // We use a dynamic import to call the existing single-page audit runner
    // directly. This reuses 100% of the existing pipeline without any
    // code duplication. We use the *WithProbe variant so we can thread the
    // homepage's internal-link map + sitemap.xml into discoverPages — without
    // them, page discovery silently degrades to whatever discoverPages can
    // fetch on its own, which often returns zero candidates.
    const { runSinglePageAuditWithProbe } = await import('../audit/runner.js');

    job.pageLog[0]!.status = 'running';
    let homepageReport: import('../../../lib/ai-engine.js').AuditReport;
    let homepageTopInternalPaths: Array<{ path: string; count: number }> | undefined;
    let homepageSitemapXml: string | null = null;
    // Per-page outbound link map — feeds the internal-link graph analyzer.
    // Keyed by the audited URL; value is the list of internal paths that
    // page links to (from probe.topInternalPaths). Captured for every page
    // so the aggregator can detect orphans / dead-ends across the crawl.
    const perPageLinks: Array<{ url: string; outboundPaths: Array<{ path: string; count: number }> }> = [];
    try {
      const homepage = await runSinglePageAuditWithProbe(job.rootUrl);
      homepageReport = homepage.report;
      homepageTopInternalPaths = homepage.topInternalPaths;
      homepageSitemapXml = homepage.sitemapXml;
      perPageLinks.push({
        url: job.rootUrl,
        outboundPaths: homepage.topInternalPaths ?? [],
      });
      job.pageLog[0]!.status = 'done';
      job.pageLog[0]!.score = homepageReport.scores.overall;
    } catch (err) {
      job.pageLog[0]!.status = 'error';
      job.pageLog[0]!.error = err instanceof Error ? err.message : String(err);
      // Homepage failure is fatal — we can't discover pages without it.
      throw new Error(`Homepage audit failed: ${job.pageLog[0]!.error}`);
    }
    job.pagesComplete = 1;

    // ── Step 2: Discover additional pages ──────────────────────────────────
    const crawlResult = discoverPages(
      job.rootUrl,
      homepageTopInternalPaths,
      homepageSitemapXml,
    );
    job.crawlResult = crawlResult;

    // Update job with discovered page count and log entries.
    const additionalUrls = crawlResult.urls.slice(1); // skip root (already done)
    job.pagesTotal = 1 + additionalUrls.length;
    for (const { url } of additionalUrls) {
      job.pageLog.push({ url, status: 'pending' });
    }

    // ── Step 3: Audit each discovered page sequentially ────────────────────
    const pageReports: Array<{ url: string; report: import('../../../lib/ai-engine.js').AuditReport }> = [
      { url: job.rootUrl, report: homepageReport },
    ];

    for (let i = 0; i < additionalUrls.length; i++) {
      // Check watchdog hasn't fired.
      if (job.status !== 'running') break;

      const { url } = additionalUrls[i]!;
      const logEntry = job.pageLog[1 + i]!;
      logEntry.status = 'running';

      // Politeness delay — don't hammer the target site or PSI.
      await sleep(POLITENESS_DELAY_MS);

      try {
        const pageResult = await runSinglePageAuditWithProbe(url);
        const pageReport = pageResult.report;
        logEntry.status = 'done';
        logEntry.score = pageReport.scores.overall;
        pageReports.push({ url, report: pageReport });
        // Capture outbound link map for the link-graph analyzer.
        perPageLinks.push({
          url,
          outboundPaths: pageResult.topInternalPaths ?? [],
        });
      } catch (err) {
        logEntry.status = 'error';
        logEntry.error = err instanceof Error ? err.message : String(err);
        // Page failure is non-fatal — log and continue.
        console.warn('[site-audit.page.error]', { url, error: logEntry.error });
      }

      job.pagesComplete = 1 + i + 1;
    }

    // ── Step 4: Aggregate ──────────────────────────────────────────────────
    // Only aggregate pages that actually succeeded.
    const successfulReports = pageReports.filter((_, i) =>
      job.pageLog[i]?.status === 'done',
    );

    if (successfulReports.length === 0) {
      throw new Error('All page audits failed — no results to aggregate.');
    }

    const aggregate = aggregateSite(
      successfulReports,
      // Only feed link data for pages that audited successfully — passing
      // links from a failed page would skew the orphan analysis.
      perPageLinks.filter((p) => successfulReports.some((r) => r.url === p.url)),
      job.rootUrl,
    );
    job.result = aggregate;
    job.pageReports = pageReports;

    // ── Step 5: Persist ────────────────────────────────────────────────────
    const siteAuditId = generateSiteAuditId();
    job.siteAuditId = siteAuditId;

    void saveSiteAudit({
      id: siteAuditId,
      rootUrl: job.rootUrl,
      pageAuditIds: pageReports.map((p) => p.report.auditId ?? null),
      aggregate,
      pagesAudited: successfulReports.length,
      crawlResult,
      userId: job.userId ?? null,
      isPaid: job.isPaid ?? false,
    }).catch((err) => {
      console.warn('[site-audit.persist.error]', err instanceof Error ? err.message : err);
    });

    job.status = 'done';
    job.completedAt = new Date().toISOString();
    clearTimeout(watchdog);

    console.log('[site-audit.done]', JSON.stringify({
      jobId: job.id,
      pages: job.pagesTotal,
      pagesOk: successfulReports.length,
      avgScore: aggregate.averageScores.overall,
    }));
  } catch (error) {
    clearTimeout(watchdog);
    if (job.status !== 'error') {
      job.status = 'error';
      job.error = error instanceof Error ? error.message : String(error);
      job.completedAt = new Date().toISOString();
    }
    console.error('[site-audit.job.error]', { jobId: job.id, error: job.error });
  }
}

// ─── Handler ──────────────────────────────────────────────────────────────────

export default async function handler(req: Request, res: Response): Promise<void> {
  // Rate limit: 2 site audits per IP per 10 minutes (each audit = up to 10 PSI runs)
  const ip = (req.headers['x-forwarded-for'] as string | undefined)?.split(',')[0]?.trim()
    ?? req.socket?.remoteAddress
    ?? 'unknown';
  const rl = checkRateLimit(ip, 2, 10 * 60 * 1000, 'site-audit-post');
  if (!rl.allowed) {
    res.status(429).json({
      success: false,
      error: `Site audit rate limit reached. Please wait ${rl.retryAfterSecs} seconds before starting another site audit.`,
      code: 'RATE_LIMITED',
      retryAfterSecs: rl.retryAfterSecs,
    });
    return;
  }

  const { url } = req.body as { url?: string };

  if (!url || typeof url !== 'string') {
    res.status(400).json({ success: false, error: 'url is required', code: 'INVALID_URL' });
    return;
  }

  const normalized = url.trim().startsWith('http') ? url.trim() : `https://${url.trim()}`;
  if (!isValidWebUrl(normalized)) {
    res.status(400).json({ success: false, error: 'Invalid URL', code: 'INVALID_URL' });
    return;
  }

  // Resolve the session user so the audit can be attributed in the DB.
  // Mirrors the same pattern used in the single-page audit POST endpoint.
  let siteAuditUserId: string | null = null;
  let siteAuditIsPaid = false;
  try {
    const { getCurrentUser } = await import('../../user-session.js');
    const sess = await getCurrentUser(req);
    if (sess?.userId) {
      siteAuditUserId = sess.userId;
      const { db }     = await import('../../db/client.js');
      const { orders } = await import('../../db/schema.js');
      const { eq }     = await import('drizzle-orm');
      const rows = await db.select({ id: orders.id })
        .from(orders)
        .where(eq(orders.userId, sess.userId))
        .limit(1);
      siteAuditIsPaid = rows.length > 0;
    }
  } catch {
    // Non-fatal — fall back to anonymous/unpaid if session lookup fails.
  }

  const jobId = generateJobId();
  const job: SiteAuditJob = {
    id: jobId,
    rootUrl: normalized,
    status: 'pending',
    pagesComplete: 0,
    pagesTotal: 1, // will be updated after discovery
    pageLog: [{ url: normalized, status: 'pending' }],
    startedAt: new Date().toISOString(),
    userId: siteAuditUserId,
    isPaid: siteAuditIsPaid,
  };
  _jobs.set(jobId, job);

  // Fire-and-forget — client polls /api/site-audit/:jobId for status.
  void runSiteAudit(job);

  res.status(202).json({
    success: true,
    jobId,
    message: 'Site audit started. Poll /api/site-audit/' + jobId + ' for status.',
  });
}

// ─── Status handler (GET /api/site-audit/:jobId) ──────────────────────────────

export function getJobStatus(req: Request, res: Response): void {
  const { jobId } = req.params as { jobId: string };
  const job = _jobs.get(jobId);

  if (!job) {
    res.status(404).json({ success: false, error: 'Job not found', code: 'JOB_NOT_FOUND' });
    return;
  }

  // Return the full job state. The client uses pagesComplete/pagesTotal
  // and pageLog to render a live progress list.
  res.json({
    success: true,
    jobId: job.id,
    rootUrl: job.rootUrl,
    status: job.status,
    pagesComplete: job.pagesComplete,
    pagesTotal: job.pagesTotal,
    pageLog: job.pageLog,
    crawlResult: job.crawlResult,
    result: job.status === 'done' ? job.result : undefined,
    siteAuditId: job.siteAuditId,
    error: job.error,
    startedAt: job.startedAt,
    completedAt: job.completedAt,
  });
}
