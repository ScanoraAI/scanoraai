/**
 * Which measurement method produced a stored report?
 *
 * The stored record cannot answer that today. audit_results (db/schema.ts)
 * has no revision, no commit and no method column, and the only in-blob hint
 * is metadata.engineVersion, which the orchestrator stamps as the literal
 * string "10.0" for every report it writes whatever code is deployed. So:
 *
 *   - a date decides nothing. Two reports either side of the 1 Jan 2027
 *     change carry the same "10.0".
 *   - engineVersion decides nothing on its own. A report that never recorded
 *     a method and one that genuinely ran v10 are indistinguishable.
 *
 * The only honest classification is therefore driven by an explicit,
 * persisted marker. pre and post require one; everything else is unknown,
 * and unknown is the common case for rows written before a marker existed.
 * Nothing here infers, backfills or invents a method.
 */

export type ReportRevision = 'pre' | 'post' | 'unknown';

/** Marker written into a report's metadata to record the method explicitly. */
export const REVISION_FIELD = 'measurementRevision';

/** The two marker values this module understands. */
export const REVISION_MARKERS = {
  pre: 'legacy-desktop-clamp',
  post: 'mobile-lighthouse-1',
} as const;

export type ReportRevisionMarker = (typeof REVISION_MARKERS)[keyof typeof REVISION_MARKERS];

export interface ReportRevisionClassification {
  revision: ReportRevision;
  /** The persisted marker the decision rests on, when there is one. */
  marker: string | null;
  /**
   * Everything the record offered, including what was considered and
   * rejected. Kept so a UI can say "not recorded" without guessing, and so a
   * reviewer can see why a row landed in unknown.
   */
  evidence: string[];
}

const PRE_MARKERS = new Set<string>([REVISION_MARKERS.pre]);
const POST_MARKERS = new Set<string>([REVISION_MARKERS.post]);

function readMarker(value: unknown): string | null {
  if (typeof value !== 'string') return null;
  const trimmed = value.trim();
  return trimmed ? trimmed : null;
}

/**
 * Classifies a stored report (the object persisted in audit_results.reportJson,
 * or the same shape as returned by /api/report/:id).
 *
 * Never throws and never guesses: anything it cannot prove from a persisted
 * marker comes back as 'unknown'.
 */
export function classifyReportRevision(report: unknown): ReportRevisionClassification {
  const evidence: string[] = [];
  if (!report || typeof report !== 'object') {
    evidence.push('no-report-object');
    return { revision: 'unknown', marker: null, evidence };
  }

  const record = report as Record<string, unknown>;
  const metadata =
    record.metadata && typeof record.metadata === 'object'
      ? (record.metadata as Record<string, unknown>)
      : null;

  const marker = readMarker(metadata?.[REVISION_FIELD]);
  if (metadata?.[REVISION_FIELD] !== undefined && marker === null) {
    evidence.push('revision-marker-empty');
  }
  if (!metadata) {
    evidence.push('no-metadata');
  }

  // Date is recorded but is never decisive on its own.
  if (typeof record.scannedAt === 'string' || typeof record.scannedAt === 'number') {
    evidence.push('scannedAt-present-not-decisive');
  }

  // engineVersion is a hand-stamped literal, not a code identity.
  const engineVersion = readMarker(metadata?.engineVersion);
  if (engineVersion !== null) {
    evidence.push(`engineVersion-${engineVersion}-not-a-method-identifier`);
  }

  if (marker !== null) {
    if (POST_MARKERS.has(marker)) {
      return { revision: 'post', marker, evidence: [...evidence, 'explicit-marker'] };
    }
    if (PRE_MARKERS.has(marker)) {
      return { revision: 'pre', marker, evidence: [...evidence, 'explicit-marker'] };
    }
    // An unrecognised marker is not evidence of either method.
    evidence.push(`unrecognised-marker-${marker}`);
  }

  return { revision: 'unknown', marker, evidence };
}

/** The label a report page may show. Never claims a method it cannot prove. */
export function revisionLabel(classification: ReportRevisionClassification): string {
  switch (classification.revision) {
    case 'post':
      return 'Measured with the current method (mobile Lighthouse score only).';
    case 'pre':
      return 'Measured under the previous method: Lighthouse performance could come from the desktop run, and category scores were clamped to 8-96.';
    default:
      return 'The measurement method for this report was not recorded, so it is not labelled as either method.';
  }
}
