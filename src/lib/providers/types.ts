/**
 * Third-party provider contract for engine 7.0.
 *
 * Every external integration (Mozilla Observatory, W3C, SSL Labs, axe-core,
 * Wappalyzer, etc.) implements this single interface so the orchestrator
 * can run them in parallel, time them out, and merge their outputs into the
 * AuditReport without any module-specific glue code.
 *
 * Honesty contract:
 *   - run() MUST NOT throw. If the upstream is rate-limited, blocked,
 *     timed out, or returns malformed data, return `null`.
 *   - Every signal a provider emits has confidence='verified' if and
 *     only if it traces to a populated upstream field. No invented data.
 *   - `source.citationUrl` MUST link to a public page where the user
 *     can independently verify our number against the upstream's own UI.
 *   - Provider results never mutate the report directly; the orchestrator
 *     does the merge so we have one place to enforce the contract.
 */
import type { AuditSignal, Category, RealProbeData } from '../ai-engine.js';

/** Sentinel categories for new dimensions not in the v6 type set. */
export type ExtendedCategory = Category | 'html' | 'sustainability' | 'security';

export interface ProviderSource {
  /** Display name shown in source badges, e.g. "Mozilla Observatory". */
  name: string;
  /** Provider homepage — shown as "Powered by ..." attribution. */
  homepage: string;
  /**
   * Public URL where the user can re-run the same check on their own site
   * and see the same answer. Critical for credibility — a user can copy
   * their domain into observatory.mozilla.org and verify our grade.
   */
  citationUrl: string;
  /** Short license/cost string, e.g. "Free · No API key". */
  licenseNote: string;
}

export interface ProviderFact {
  label: string;
  value: string | number | boolean | null;
  /** When this fact came from the provider (ISO timestamp). */
  observedAt: string;
}

export interface ProviderResult {
  /** Provider-emitted signals, ready to merge into the report. */
  signals: AuditSignal[];
  /** Pure-information facts (no scoring impact) for the transparency UI. */
  facts: ProviderFact[];
  /**
   * Optional grade the provider produced (e.g. Mozilla "B+", SSL Labs "A").
   * Surfaced as a separate panel — never mixed into the engine score average.
   */
  grade?: {
    letter: string;
    numeric?: number;
    summary: string;
  };
  /** Untouched upstream response — surfaced to the user via /api/audit/:id/raw. */
  raw: unknown;
  /** Which category this provider's signals belong to. */
  category: ExtendedCategory;
  /** Source attribution metadata. */
  source: ProviderSource;
  /** Wall-clock time the provider call took (ms). */
  durationMs: number;
}

export interface Provider {
  /** Stable id used in logs and the dataSources map. */
  id: string;
  /** Human-readable name. */
  name: string;
  /** Default per-provider timeout in ms. Orchestrator enforces it. */
  defaultTimeoutMs: number;
  /** Public reason for a deliberately disabled provider; never invoke it. */
  unavailableReason?: string;
  /**
   * Execute the provider against `url` and the existing `probe` data.
   * MUST resolve to `null` on any failure — never throw.
   *
   * @param signal Cancellation signal from the orchestrator's timeout.
   */
  run(url: string, probe: RealProbeData | undefined, signal: AbortSignal): Promise<ProviderResult | null>;
}

/**
 * Wrap a fetch with a per-provider timeout that respects the orchestrator's
 * outer signal too. Used inside every provider so timeouts are uniform.
 */
export async function fetchWithProviderTimeout(
  input: RequestInfo | URL,
  init: RequestInit | undefined,
  timeoutMs: number,
  outerSignal: AbortSignal,
): Promise<Response> {
  const ac = new AbortController();
  const timer = setTimeout(() => ac.abort(new Error('provider-timeout')), timeoutMs);
  const onOuterAbort = () => ac.abort(outerSignal.reason);
  outerSignal.addEventListener('abort', onOuterAbort, { once: true });
  try {
    return await fetch(input, { ...init, signal: ac.signal });
  } finally {
    clearTimeout(timer);
    outerSignal.removeEventListener('abort', onOuterAbort);
  }
}
