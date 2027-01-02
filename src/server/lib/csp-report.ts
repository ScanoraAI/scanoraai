/**
 * CSP violation reports — bounded, redacted, never raw.
 *
 * A browser's report body carries `document-uri`, which on a report page is
 * the access token, and `blocked-uri`/`source-file`, which can be any URL the
 * page touched. Logging the body verbatim therefore wrote private URLs into the
 * log. This module keeps a small, fixed set of fields and drops everything
 * else, so what reaches the log is bounded by construction rather than by a
 * slice of a JSON string.
 */
import { maskPathForLogs, maskReportPathsInText } from '../../lib/private-routes';

/** Longest value kept for any single field. */
export const CSP_FIELD_MAX = 160;

export interface RedactedCspReport {
  /** The directive that was violated, e.g. "img-src". */
  violatedDirective: string;
  /** The directive actually enforced, when the browser reports it. */
  effectiveDirective: string;
  /** "enforce" or "report". */
  disposition: string;
  /** Blocked URL, with any report path masked. */
  blockedUri: string;
  /** Source file, with any report path masked. */
  sourceFile: string;
  /** The document the violation happened on, reduced to a path and masked. */
  documentPath: string;
  /** Line number, or 0 when absent. */
  lineNumber: number;
}

function text(value: unknown, max = CSP_FIELD_MAX): string {
  if (typeof value !== 'string') return '';
  const trimmed = value.trim();
  if (!trimmed) return '';
  return trimmed.length > max ? `${trimmed.slice(0, max)}…` : trimmed;
}

function maskedText(value: unknown, max = CSP_FIELD_MAX): string {
  return maskReportPathsInText(text(value, max));
}

function pathOf(value: unknown): string {
  const raw = text(value, 512);
  if (!raw) return '';
  try {
    const url = new URL(raw);
    return maskPathForLogs(url.pathname);
  } catch {
    // Not a URL: treat it as a path and mask it the same way.
    return maskPathForLogs(raw);
  }
}

/**
 * Reduces a CSP report body to the bounded field set. Returns null when the
 * body carries nothing usable, so the caller can skip logging entirely.
 *
 * `document-uri` is deliberately not carried through: the path alone is enough
 * to tell a report page from a public one, and the full URI is the thing that
 * must not be written down.
 */
export function redactCspReport(body: unknown): RedactedCspReport | null {
  if (!body || typeof body !== 'object') return null;
  const root = body as Record<string, unknown>;
  const raw = (root['csp-report'] ?? root['body'] ?? root) as Record<string, unknown>;
  if (!raw || typeof raw !== 'object') return null;

  const report: RedactedCspReport = {
    violatedDirective: text(raw['violated-directive'] ?? raw['violatedDirective'], 64),
    effectiveDirective: text(raw['effective-directive'] ?? raw['effectiveDirective'], 64),
    disposition: text(raw['disposition'], 16),
    blockedUri: maskedText(raw['blocked-uri'] ?? raw['blockedURI']),
    sourceFile: maskedText(raw['source-file'] ?? raw['sourceFile']),
    documentPath: pathOf(raw['document-uri'] ?? raw['documentURL']),
    lineNumber: Number.isFinite(Number(raw['line-number'] ?? raw['lineNumber']))
      ? Math.max(0, Math.trunc(Number(raw['line-number'] ?? raw['lineNumber'])))
      : 0,
  };

  const hasSomething =
    report.violatedDirective !== '' ||
    report.effectiveDirective !== '' ||
    report.blockedUri !== '' ||
    report.documentPath !== '';
  return hasSomething ? report : null;
}
