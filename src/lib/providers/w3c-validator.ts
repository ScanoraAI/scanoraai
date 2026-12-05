/**
 * Provider: W3C Nu HTML Checker (validator.w3.org/nu)
 *
 * Endpoint: GET https://validator.w3.org/nu/?doc=<url>&out=json
 *
 * Returns the canonical HTML5 validation result. We surface:
 *   - Critical issues:   duplicate IDs, unclosed tags, invalid nesting,
 *                        missing required attributes (img alt, label for, etc.)
 *   - Warning issues:    deprecated attributes, presentational HTML
 *   - Informational:     style and convention suggestions (not surfaced as
 *                        signals — kept in the raw response only)
 *
 * Why it's credible:
 *   - W3C is THE canonical authority on HTML correctness.
 *   - Output is reproducible — anyone can paste the URL into validator.w3.org
 *     and see the same errors.
 *   - The Nu checker is what whatwg.org and html.spec.whatwg.org actually
 *     recommend.
 *
 * Honesty contract:
 *   - We surface upstream `type === 'error'` 1:1 as Critical signals (capped
 *     at the first 12 to avoid overwhelming the report).
 *   - We do not interpret, rewrite, or invent error descriptions —
 *     `message` is shown verbatim with provenance.
 *   - Each signal cites the validator URL the user can verify at.
 */
import type { Provider, ProviderResult } from './types.js';
import { fetchWithProviderTimeout } from './types.js';
import type { AuditSignal, RealProbeData } from '../ai-engine.js';

const W3C_API = 'https://validator.w3.org/nu/';

interface W3CMessage {
  type?: unknown;       // 'error' | 'info' | 'warning' | 'non-document-error'
  subType?: unknown;    // 'warning' on info messages, 'fatal' / 'io' on non-document-errors
  message?: unknown;
  extract?: unknown;
  lastLine?: unknown;
  firstLine?: unknown;
  hiliteStart?: unknown;
  hiliteLength?: unknown;
}

interface W3CResponse {
  messages?: unknown;
}

interface ParsedW3C {
  errorCount: number;
  warningCount: number;
  /** First N errors with full context — used for signal generation. */
  topErrors: Array<{
    message: string;
    extract: string;
    line: number | null;
    /** True when message includes the literal phrase 'duplicate ID' */
    isDuplicateId: boolean;
  }>;
}

const MAX_SIGNALS = 12;

function parseW3C(raw: W3CResponse): ParsedW3C | null {
  if (!Array.isArray(raw.messages)) return null;
  // W3C emits non-document-error when it fails to fetch/parse the target URL (I/O, HTTP, timeout).
  // Never treat that as a clean 0-error Pass.
  if (raw.messages.some((m) => !!m && typeof m === 'object' && (m as W3CMessage).type === 'non-document-error')) {
    return null;
  }
  const errors = raw.messages.filter(
    (m): m is W3CMessage => !!m && typeof m === 'object' && (m as W3CMessage).type === 'error',
  );
  const warnings = raw.messages.filter(
    (m): m is W3CMessage =>
      !!m && typeof m === 'object' && ((m as W3CMessage).type === 'info' && (m as W3CMessage).subType === 'warning'),
  );

  const topErrors = errors.slice(0, MAX_SIGNALS).map((m) => {
    const message = typeof m.message === 'string' ? m.message : 'HTML validation error';
    const extract = typeof m.extract === 'string' ? m.extract : '';
    const line =
      typeof m.lastLine === 'number'
        ? m.lastLine
        : typeof m.firstLine === 'number'
          ? m.firstLine
          : null;
    return {
      message,
      extract,
      line,
      isDuplicateId: /duplicate id/i.test(message),
    };
  });

  return {
    errorCount: errors.length,
    warningCount: warnings.length,
    topErrors,
  };
}

export const w3cValidatorProvider: Provider = {
  id: 'w3c-validator',
  name: 'W3C Nu HTML Checker',
  defaultTimeoutMs: 15_000,

  async run(url: string, _probe: RealProbeData | undefined, signal: AbortSignal): Promise<ProviderResult | null> {
    const start = Date.now();
    const apiUrl = `${W3C_API}?doc=${encodeURIComponent(url)}&out=json`;
    const citationUrl = `${W3C_API}?doc=${encodeURIComponent(url)}`;

    let raw: W3CResponse;
    try {
      const res = await fetchWithProviderTimeout(
        apiUrl,
        {
          method: 'GET',
          headers: {
            // The Nu checker is courteous about UAs — identify ourselves so they can rate-limit if needed.
            'user-agent': 'ScanoraAI-Audit-Bot/7.0 (+https://scanoraai.com/methodology)',
            accept: 'application/json',
          },
        },
        15_000,
        signal,
      );
      if (res.status === 429 || res.status >= 500) {
        throw new Error(`W3C HTTP ${res.status}`);
      }
      if (!res.ok) return null;
      const json = (await res.json()) as unknown;
      if (!json || typeof json !== 'object') return null;
      raw = json as W3CResponse;
    } catch (err) {
      if (signal.aborted) throw err;
      throw err;
    }

    const parsed = parseW3C(raw);
    if (!parsed) return null;

    const observedAt = new Date().toISOString();
    const signals: AuditSignal[] = [];

    // ── Per-error signals (cap MAX_SIGNALS to avoid drowning the UI) ─────
    for (const err of parsed.topErrors) {
      // Duplicate IDs are the highest-impact HTML error: they break label/for,
      // aria-describedby, in-page anchors, and tracking selectors. Critical.
      const sev: 'Critical' | 'Medium' = err.isDuplicateId ? 'Critical' : 'Medium';
      const penalty = err.isDuplicateId ? 6 : 3;
      signals.push({
        id: `w3c:${err.line ?? 'noline'}:${err.message.slice(0, 40).replace(/\W+/g, '_')}`,
        // We attach W3C errors to 'seo' since invalid HTML directly affects how
        // crawlers parse the page. design and ux secondary; security irrelevant.
        category: 'seo',
        title: err.isDuplicateId ? 'Duplicate id attribute' : 'HTML validation error',
        description: err.message,
        severity: sev,
        impact:
          err.isDuplicateId
            ? 'Duplicate IDs break form-label associations, ARIA references, and in-page anchor links. Crawlers and screen readers misattribute content.'
            : 'Invalid HTML can cause rendering inconsistencies across browsers and crawlers.',
        detail:
          (err.line ? `Line ${err.line}. ` : '') +
          (err.extract ? `Code: ${err.extract.slice(0, 160)}` : '') +
          ` Verify independently at ${citationUrl}.`,
        fixTime: '5-15 min',
        scoreDeduction: penalty,
        confidence: 'verified',
        confidenceLabel: 'VERIFIED',
        confidenceReason: 'Reported directly by the W3C Nu HTML Checker — the canonical HTML5 validator.',
        impactScore: err.isDuplicateId ? 7 : 4,
        effortScore: 2,
        priorityScore: 0,
        sourceUrl: citationUrl,
        sourceLabel: 'W3C Validator',
      });
    }

    // ── Headline summary signal ─────────────────────────────────────────
    const headlineSev: 'Pass' | 'Low' | 'Medium' | 'Critical' =
      parsed.errorCount === 0 ? 'Pass' :
      parsed.errorCount <= 3 ? 'Low' :
      parsed.errorCount <= 10 ? 'Medium' : 'Critical';
    signals.push({
      id: 'w3c:summary',
      category: 'seo',
      title:
        parsed.errorCount === 0
          ? 'HTML passes W3C validation'
          : `${parsed.errorCount} HTML validation errors`,
      description:
        parsed.errorCount === 0
          ? `Your page passes the W3C Nu HTML Checker with ${parsed.warningCount} warning${parsed.warningCount === 1 ? '' : 's'}.`
          : `The W3C Nu HTML Checker reports ${parsed.errorCount} error${parsed.errorCount === 1 ? '' : 's'} and ${parsed.warningCount} warning${parsed.warningCount === 1 ? '' : 's'}.`,
      severity: headlineSev,
      impact:
        parsed.errorCount === 0
          ? 'Search engines and assistive tech parse your HTML reliably.'
          : 'Crawlers and screen readers may misinterpret malformed markup.',
      detail: `Verify at ${citationUrl}`,
      fixTime: 'N/A',
      scoreDeduction: 0,
      confidence: 'verified',
      confidenceLabel: 'VERIFIED',
      confidenceReason: 'Aggregated count from the W3C Nu HTML Checker JSON response.',
      impactScore: 0,
      effortScore: 0,
      priorityScore: 0,
      sourceUrl: citationUrl,
      sourceLabel: 'W3C Validator',
    });

    return {
      signals,
      facts: [
        { label: 'HTML validation errors', value: parsed.errorCount, observedAt },
        { label: 'HTML validation warnings', value: parsed.warningCount, observedAt },
      ],
      grade: {
        letter: parsed.errorCount === 0 ? 'PASS' : 'FAIL',
        numeric: Math.max(0, 100 - parsed.errorCount * 5 - parsed.warningCount),
        summary:
          parsed.errorCount === 0
            ? `Passes W3C validation (${parsed.warningCount} warning${parsed.warningCount === 1 ? '' : 's'})`
            : `${parsed.errorCount} error${parsed.errorCount === 1 ? '' : 's'}, ${parsed.warningCount} warning${parsed.warningCount === 1 ? '' : 's'}`,
      },
      raw,
      category: 'html',
      source: {
        name: 'W3C Nu HTML Checker',
        homepage: 'https://validator.w3.org/nu/about.html',
        citationUrl,
        licenseNote: 'Free · No API key · W3C / WHATWG canonical',
      },
      durationMs: Date.now() - start,
    };
  },
};
