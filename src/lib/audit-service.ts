/**
 * Audit Service — client-side API layer
 *
 * Wraps the /api/audit endpoint with:
 * - Typed request/response
 * - Realistic delay simulation for demo mode
 * - Consistent error handling
 * - Metadata passthrough
 */

import type { AuditReport } from './ai-engine';

export type { AuditReport };

export interface AuditRequest {
  url: string;
  signal?: AbortSignal;
}

export interface AuditResponse {
  success: true;
  data: AuditReport;
  meta: {
    requestId: string;
    servedAt: string;
    latencyMs: number;
    /** ISO timestamp from the server when the scan completed */
    scannedAt?: string;
    /** Datacenter location where the scan ran */
    serverLocation?: string;
  };
}

export type AuditErrorResponse = {
  success: false;
  error: string;
  code: 'INVALID_URL' | 'NETWORK_ERROR' | 'SERVER_ERROR' | 'TIMEOUT' | 'PSI_UNAVAILABLE' | 'JOB_NOT_FOUND';
};

export type AuditServiceResult = AuditResponse | AuditErrorResponse;

// ─── Scan phase log lines ─────────────────────────────────────────────────────
// Used by the frontend to show progressive scan logs during the API call.

export interface ScanPhase {
  id: string;
  label: string;
  detail: string;
  durationMs: number; // base duration before jitter
}

export function buildScanPhases(url: string): ScanPhase[] {
  let domain: string;
  try {
    domain = new URL(url.startsWith('http') ? url : `https://${url}`).hostname;
  } catch {
    domain = url;
  }

  return [
    {
      id: 'connect',
      label: 'Connecting to site',
      detail: `Resolving DNS and opening connection to ${domain}`,
      durationMs: 480,
    },
    {
      id: 'fetch',
      label: 'Fetching page HTML',
      detail: `Downloading ${domain} and measuring server response time`,
      durationMs: 540,
    },
    {
      id: 'crawl',
      label: 'Parsing page structure',
      detail: 'Extracting DOM tree, headings, images, links, and resource map',
      durationMs: 500,
    },
    {
      id: 'robots',
      label: 'Checking robots.txt & sitemap',
      detail: `Fetching ${domain}/robots.txt and ${domain}/sitemap.xml in parallel`,
      durationMs: 460,
    },
    {
      id: 'seo',
      label: 'Auditing SEO signals',
      detail: 'Checking meta tags, Open Graph, schema.org, canonicals, robots directives',
      durationMs: 620,
    },
    {
      id: 'performance',
      label: 'Measuring Core Web Vitals',
      detail: 'Calculating LCP, FCP, TBT, CLS against Google thresholds',
      durationMs: 580,
    },
    {
      id: 'lighthouse',
      label: 'Running Lighthouse analysis',
      detail: 'Fetching real Core Web Vitals from Google PageSpeed Insights',
      durationMs: 520,
    },
    {
      id: 'ux',
      label: 'Evaluating UX & accessibility',
      detail: 'WCAG 2.1 compliance, touch targets, security headers, navigation patterns',
      durationMs: 500,
    },
    {
      id: 'design',
      label: 'Scanning visual design',
      detail: 'Contrast ratios, typography consistency, mobile layout, alt text coverage',
      durationMs: 420,
    },
    {
      id: 'ai',
      label: 'Generating recommendations',
      detail: 'Synthesizing findings and prioritizing fixes by impact',
      durationMs: 340,
    },
  ];
}

// ─── API call (async job + polling) ──────────────────────────────────────────
//
// Flow:
//   1. POST /api/audit  → { jobId }  (returns immediately, PSI runs in background)
//   2. Poll GET /api/audit/:id every 3s until status === 'done' or 'error'
//   3. Caller's AbortSignal cancels polling at any time
//   4. Transient fetch failures during polling are retried up to MAX_POLL_RETRIES
//      times with exponential back-off before surfacing an error.
//
// No client-side timeout — we wait as long as PSI takes so heavy sites
// (apple.com, large enterprise domains) always return real Lighthouse data.

const POLL_INTERVAL_MS = 3_000;
// Mobile browsers (esp. iOS Safari) suspend background tabs, throttle timers,
// and can drop in-flight fetches when the network changes (Wi-Fi ↔ cellular).
// 8 retries with back-off survives ~80s of disruption — long enough for a
// realistic phone-call interruption or a network handoff.
const MAX_POLL_RETRIES = 8;
// Absolute cap on a single poll session. PSI's own timeout is 120s, plus
// engine work + retries, so 5 minutes is a generous "the job is genuinely
// stuck" boundary. Without it a hung server would leave the user on the
// progress bar forever.
const MAX_POLL_DURATION_MS = 5 * 60_000;

// Helper: build the offline-aware "we lost connection" message used by all
// transient-network branches in the poll loop. navigator.onLine is right
// >95% of the time on mobile, which is good enough for messaging.
function buildLostConnectionResult(): AuditServiceResult {
  const offline = typeof navigator !== 'undefined' && navigator.onLine === false;
  return {
    success: false,
    error: offline
      ? "You appear to be offline. Reconnect to the internet and tap Try again."
      : "We lost connection to the audit server while your scan was running. Tap Try again — your scan will pick up where it left off.",
    code: 'NETWORK_ERROR',
  };
}

// ── Shared poll loop ──────────────────────────────────────────────────────────
async function pollUntilDone(
  jobId: string,
  startTime: number,
  signal?: AbortSignal,
): Promise<AuditServiceResult> {
  let consecutiveErrors = 0;

  while (true) {
    if (signal?.aborted) {
      return { success: false, error: 'Scan cancelled.', code: 'NETWORK_ERROR' };
    }

    // Absolute time cap — fires regardless of whether polls are succeeding
    // (handles "PSI hung at pending" cases the retry counter can't catch).
    if (Date.now() - startTime > MAX_POLL_DURATION_MS) {
      return {
        success: false,
        error: 'The audit is taking unusually long — the site may be very slow or temporarily unreachable. Please try again in a moment.',
        code: 'TIMEOUT',
      };
    }

    // Wait before next poll; back-off doubles on each consecutive error
    const waitMs = consecutiveErrors > 0
      ? Math.min(POLL_INTERVAL_MS * Math.pow(2, consecutiveErrors - 1), 20_000)
      : POLL_INTERVAL_MS;

    await new Promise<void>(resolve => {
      const t = setTimeout(resolve, waitMs);
      signal?.addEventListener('abort', () => { clearTimeout(t); resolve(); }, { once: true });
    });

    if (signal?.aborted) {
      return { success: false, error: 'Scan cancelled.', code: 'NETWORK_ERROR' };
    }

    try {
      const pollRes = await fetch(`/api/audit/${jobId}`, { signal: signal ?? null });

      // 404 = job evicted from the in-memory map (server restart, or job
      // TTL expired). This is a *permanent* failure for this jobId — no
      // amount of retrying will recover. Use a distinct code (JOB_NOT_FOUND)
      // so the caller can decide how to surface it: an active scan should
      // show a "tap Try again" message, while a silent resume from
      // sessionStorage should just clear the stale entry and stay idle.
      if (pollRes.status === 404) {
        return {
          success: false,
          error: 'Your scan was interrupted (likely a brief server restart). Please tap Try again to start a new scan.',
          code: 'JOB_NOT_FOUND',
        };
      }

      if (!pollRes.ok && pollRes.status !== 202 && pollRes.status !== 422) {
        // Server-side hiccup (5xx or unexpected status). Retry with back-off,
        // then surface the same offline-aware message the catch-branch uses
        // so users get a consistent, actionable explanation.
        consecutiveErrors++;
        if (consecutiveErrors >= MAX_POLL_RETRIES) {
          return buildLostConnectionResult();
        }
        continue;
      }

      consecutiveErrors = 0; // reset on success

      const body = await pollRes.json() as {
        status: string;
        result?: AuditReport;
        error?: string;
        scannedAt?: string;
        serverLocation?: string;
      };

      if (body.status === 'pending') continue;

      if (body.status === 'error') {
        if (body.error === 'psi_unavailable') {
          // This path is now a safety net — the engine normally continues
          // with structural-only data when PSI fails. If this fires, it means
          // the probe itself also failed (gate rejection + PSI both down).
          return {
            success: false,
            error: "Google's PageSpeed servers are busy right now. Your site's structural signals were captured — please try again in a minute for full Lighthouse scores.",
            code: 'PSI_UNAVAILABLE',
          };
        }
        return {
          success: false,
          error: body.error ?? 'The audit could not be completed. Please try again.',
          code: 'SERVER_ERROR',
        };
      }

      if (body.status === 'done' && body.result) {
        return {
          success: true,
          data: body.result,
          meta: {
            requestId: jobId,
            servedAt: new Date().toISOString(),
            latencyMs: Date.now() - startTime,
            ...(body.scannedAt !== undefined ? { scannedAt: body.scannedAt } : {}),
            ...(body.serverLocation !== undefined ? { serverLocation: body.serverLocation } : {}),
          },
        };
      }
    } catch (err) {
      if (err instanceof Error && err.name === 'AbortError') {
        return { success: false, error: 'Scan cancelled.', code: 'NETWORK_ERROR' };
      }
      consecutiveErrors++;
      if (consecutiveErrors >= MAX_POLL_RETRIES) {
        return buildLostConnectionResult();
      }
      // Otherwise loop and retry with back-off
    }
  }
}

// ── Resume a job that was already submitted (e.g. after page reload) ──────────
export async function resumeAudit(jobId: string, signal?: AbortSignal): Promise<AuditServiceResult> {
  return pollUntilDone(jobId, Date.now(), signal);
}

export async function runAudit(request: AuditRequest): Promise<AuditServiceResult> {
  const startTime = Date.now();

  let normalizedUrl: string;
  try {
    const raw = request.url.trim();
    normalizedUrl = raw.startsWith('http') ? raw : `https://${raw}`;
    new URL(normalizedUrl); // validate
  } catch {
    return {
      success: false,
      error: 'Please enter a valid website URL (e.g. https://example.com)',
      code: 'INVALID_URL',
    };
  }

  const psiApiKey = (() => {
    try { return localStorage.getItem('scanora_psi_api_key') || undefined; } catch { return undefined; }
  })();

  try {
    // ── Step 1: Submit job ────────────────────────────────────────────────────
    const submitRes = await fetch('/api/audit', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ url: normalizedUrl, psiApiKey }),
      signal: request.signal ?? null,
    });

    if (!submitRes.ok) {
      const body = await submitRes.json().catch(() => ({ error: 'Audit failed' })) as { error?: string };
      return {
        success: false,
        error: body.error ?? 'The audit could not be completed. Please try again.',
        code: submitRes.status >= 500 ? 'SERVER_ERROR' : 'INVALID_URL',
      };
    }

    const { jobId } = await submitRes.json() as { jobId: string };

    // Persist jobId so the page can resume if it reloads mid-scan. The `v`
    // field is a schema version — if the resume logic ever changes shape,
    // bumping this number causes older clients to silently discard stale
    // entries instead of trying to interpret them.
    try { sessionStorage.setItem('scanora_active_job', JSON.stringify({ v: 2, jobId, url: normalizedUrl, startedAt: startTime })); } catch { /* ignore */ }

    // ── Step 2: Poll until done ───────────────────────────────────────────────
    const result = await pollUntilDone(jobId, startTime, request.signal);

    // Clear persisted job on completion (success or terminal error)
    try { sessionStorage.removeItem('scanora_active_job'); } catch { /* ignore */ }

    return result;

  } catch (err) {
    if (err instanceof Error && err.name === 'AbortError') {
      return { success: false, error: 'Scan cancelled.', code: 'NETWORK_ERROR' };
    }
    const offline = typeof navigator !== 'undefined' && navigator.onLine === false;
    return {
      success: false,
      error: offline
        ? "You appear to be offline. Reconnect to the internet and tap Try again."
        : "Couldn't start the scan — please check your connection and try again. If the issue persists, the audit server may be momentarily busy.",
      code: 'NETWORK_ERROR',
    };
  }
}
