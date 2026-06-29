/**
 * Shared self-audit data resolver (server-only).
 *
 * Single source of truth for reading the last-good self-audit JSON that the
 * 7-day self-audit scheduler writes to shared storage. Used by BOTH:
 *
 *   - GET /api/transparency        (the public JSON feed)
 *   - entry-server SSR render      (so /transparency renders real scores on a
 *                                   direct / JS-disabled load instead of an
 *                                   infinite "Loading…" spinner)
 *
 * Keeping the resolve logic here guarantees the SSR snapshot and the API can
 * never disagree. This module touches `fs` and MUST only be imported from
 * server bundles (entry.ts API handlers, entry-server.tsx). Never import it
 * from a component that also runs in the browser.
 *
 * Honesty contract: we publish real measured numbers or an explicit
 * pending/failed state — never invented scores. All-zero stored data with no
 * completed runs is surfaced as `pending`, not as "we scored 0/100".
 */
import fs from 'fs';

export const SELF_AUDIT_PATH = '/shared-storage/public/assets/self-audit.json';

export interface SelfAuditData {
  /**
   * True when no real self-audit has run yet (or stored data is unreadable /
   * all-zero with no completed runs). The /transparency page renders a
   * "first audit pending" panel in this state instead of literal 0/0/0/0/0
   * score bars.
   */
  pending?: boolean;
  /**
   * Optional ISO timestamp of the last self-audit run that FAILED. When set,
   * the UI can show an honest "last run failed on {date}, retrying" message
   * rather than stale or invented numbers.
   */
  lastRunFailedAt?: string;
  scannedAt: string;
  scores: {
    overall: number;
    performance: number;
    seo: number;
    ux: number;
    design: number;
  };
  unfixedIssues: Array<{
    title: string;
    reason: string;
    severity: 'Critical' | 'Medium' | 'Low';
  }>;
  metadata: {
    runCount: number;
    scoreRange: string;
  };
}

export function getDefaultSelfAuditData(): SelfAuditData {
  return {
    pending: true,
    scannedAt: new Date().toISOString(),
    scores: { overall: 0, performance: 0, seo: 0, ux: 0, design: 0 },
    unfixedIssues: [
      {
        title: 'Self-audit not yet run',
        reason:
          'The first automated self-audit runs within a minute of server start, then refreshes every 7 days. Check back shortly.',
        severity: 'Low',
      },
    ],
    metadata: { runCount: 0, scoreRange: 'pending' },
  };
}

/**
 * Apply the defensive pending logic to a parsed payload. Exported so the
 * resolution rule is unit-testable without touching the filesystem.
 */
export function normalizeSelfAuditData(data: SelfAuditData): SelfAuditData {
  const allZero =
    data.scores?.overall === 0 &&
    data.scores?.performance === 0 &&
    data.scores?.seo === 0 &&
    data.scores?.ux === 0 &&
    data.scores?.design === 0;
  const noRuns = !data.metadata || data.metadata.runCount <= 0;
  if (allZero && noRuns) {
    return { ...data, pending: true };
  }
  return data;
}

/**
 * Read + resolve the last-good self-audit from disk. Never throws — on any
 * read/parse error returns the pending default so callers always have a
 * renderable, honest payload.
 */
export function resolveSelfAuditFromDisk(): SelfAuditData {
  try {
    if (fs.existsSync(SELF_AUDIT_PATH)) {
      const raw = fs.readFileSync(SELF_AUDIT_PATH, 'utf-8');
      const data = JSON.parse(raw) as SelfAuditData;
      return normalizeSelfAuditData(data);
    }
  } catch {
    /* fall through to default */
  }
  return getDefaultSelfAuditData();
}
