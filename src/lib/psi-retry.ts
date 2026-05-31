/**
 * PSI Retry helper
 *
 * Why: The previous fetchSingleRun() did one attempt per run and gave up.
 * That meant every transient blip (network glitch, brief 5xx, ECONNRESET,
 * single 429 spike) became a failed run. Across 5 parallel runs, even a
 * 10% transient-failure rate visibly degrades reports.
 *
 * Strategy: retry ONLY on conditions known to be transient — never retry
 * a 4xx (other than 429), never retry a parsed-but-empty PSI response,
 * never retry on AbortError caused by our own timeout.
 *
 * Backoff is exponential with jitter and capped — three attempts total
 * (one initial + two retries) with delays around 250ms and 750ms. The
 * total worst-case time added per run is ~1s, which fits well inside the
 * existing 120s per-run timeout.
 *
 * Retry-After honour
 * ------------------
 * If the server explicitly tells us how long to wait via the `Retry-After`
 * response header (RFC 7231), we honour it instead of computing our own
 * backoff. Two formats are accepted:
 *   - delta-seconds:  "Retry-After: 30"          → wait 30s
 *   - HTTP-date:      "Retry-After: Wed, 21 Oct" → wait until that date
 * The second form is rare for PSI but well-formed clients should support
 * both. We cap the honoured delay at 30s — if PSI says "wait an hour" we
 * fail the run instead of holding the user's audit job for an hour.
 *
 * The cap also defends against a malicious or misconfigured upstream
 * (e.g. a CDN in front of PSI returning a deliberately huge Retry-After).
 *
 * The retry policy is intentionally narrow. Aggressive retries on
 * non-transient errors waste user time and quota — we'd rather surface
 * a real failure than mask it.
 */

export type RetryClassification =
  | { retryable: true; reason: 'rate_limit' | 'server_error' | 'network' | 'timeout'; retryAfterMs?: number }
  | { retryable: false; reason: string };

const MAX_ATTEMPTS = 3;
const BASE_DELAY_MS = 250;
const MAX_RETRY_AFTER_MS = 30_000; // hard cap on honoured Retry-After

/**
 * Parse an HTTP Retry-After header value into milliseconds.
 * Returns null if absent or malformed. Caps at MAX_RETRY_AFTER_MS.
 *
 * Accepts both delta-seconds (RFC 7231 §7.1.3 "120") and HTTP-date
 * ("Wed, 21 Oct 2026 07:28:00 GMT"). Negative or zero values clamp to 0.
 */
export function parseRetryAfter(headerValue: string | null | undefined, now: number = Date.now()): number | null {
  if (!headerValue) return null;
  const trimmed = headerValue.trim();
  if (!trimmed) return null;

  // delta-seconds form: a non-negative integer
  if (/^\d+$/.test(trimmed)) {
    const secs = parseInt(trimmed, 10);
    if (!Number.isFinite(secs) || secs < 0) return null;
    return Math.min(secs * 1000, MAX_RETRY_AFTER_MS);
  }

  // Reject any other purely-numeric form (negative, fractional, scientific)
  // before falling through to Date.parse — Date.parse('-5') succeeds as a
  // year, which would silently produce a bogus delay.
  if (/^[-+]?\d*\.?\d+([eE][-+]?\d+)?$/.test(trimmed)) {
    return null;
  }

  // HTTP-date form: try Date.parse
  const target = Date.parse(trimmed);
  if (Number.isNaN(target)) return null;
  const deltaMs = target - now;
  if (deltaMs <= 0) return 0;
  return Math.min(deltaMs, MAX_RETRY_AFTER_MS);
}

/** Classify an HTTP status. Used by both retry and pool cooldown decisions. */
export function classifyHttpStatus(status: number): RetryClassification {
  if (status === 429) return { retryable: true, reason: 'rate_limit' };
  if (status >= 500 && status < 600) return { retryable: true, reason: 'server_error' };
  if (status >= 200 && status < 300) return { retryable: false, reason: 'success' };
  return { retryable: false, reason: `http_${status}` };
}

/** Classify an Error. Used to decide whether to retry on a thrown exception. */
export function classifyError(err: unknown): RetryClassification {
  if (!(err instanceof Error)) return { retryable: false, reason: 'unknown' };

  // Our own timeout via AbortController — do NOT retry, it'll just hit the
  // same wall again and burn another 120s.
  if (err.name === 'AbortError') return { retryable: false, reason: 'abort' };

  // Tagged HTTP errors: a fetch wrapper can throw an Error with `.status`
  // and `.retryAfterMs` set so this function can classify it as a
  // rate-limit / server-error and propagate the server's suggested delay.
  const tagged = err as { status?: number; retryAfterMs?: number };
  if (typeof tagged.status === 'number') {
    const httpClass = classifyHttpStatus(tagged.status);
    if (httpClass.retryable) {
      const retryAfterMs = typeof tagged.retryAfterMs === 'number' && tagged.retryAfterMs >= 0
        ? Math.min(tagged.retryAfterMs, MAX_RETRY_AFTER_MS)
        : undefined;
      return {
        retryable: true,
        reason: httpClass.reason,
        ...(retryAfterMs !== undefined ? { retryAfterMs } : {}),
      };
    }
    // Tagged but not retryable — propagate the original reason.
    return httpClass;
  }

  // Node fetch network errors. The exact shape varies by runtime; check
  // for common transient codes via the cause chain or message.
  const msg = err.message.toLowerCase();
  const cause = (err as { cause?: { code?: string } }).cause;
  const code = cause?.code;

  if (code === 'ECONNRESET' || code === 'ETIMEDOUT' || code === 'EAI_AGAIN' ||
      code === 'ECONNREFUSED' || code === 'ENOTFOUND') {
    return { retryable: true, reason: 'network' };
  }

  if (msg.includes('econnreset') || msg.includes('etimedout') ||
      msg.includes('socket hang up') || msg.includes('network')) {
    return { retryable: true, reason: 'network' };
  }

  return { retryable: false, reason: 'unknown' };
}

/** Compute backoff delay with full jitter. attempt is 1-indexed. */
export function backoffDelayMs(attempt: number): number {
  const base = BASE_DELAY_MS * Math.pow(3, attempt - 1); // 250, 750, 2250
  // Full jitter: random in [0, base]. Reduces thundering-herd if many
  // parallel runs all retry at the same instant.
  return Math.floor(Math.random() * base);
}

/**
 * Run an operation with retry on transient failures.
 *
 * The operation receives the attempt number (1-indexed) so it can log
 * the attempt for debugging. It returns either a successful value or
 * a "soft failure" (null/undefined) — soft failures are not retried by
 * default; only thrown errors classified as retryable are.
 *
 * If a retryable error carries a Retry-After hint (via the
 * `retryAfterMs` field on the thrown Error), we honour that delay
 * instead of computing our own jittered backoff. This stops us from
 * retrying into another 429 just because our random jitter rolled low.
 *
 * If the caller wants to retry on a soft failure (e.g. an HTTP 429 that
 * returns null instead of throwing), they should throw a tagged error
 * instead and let classifyError handle it.
 */
export async function withRetry<T>(
  op: (attempt: number) => Promise<T>,
  opts: { maxAttempts?: number; onRetry?: (attempt: number, classification: RetryClassification, delayMs: number) => void } = {},
): Promise<T> {
  const max = opts.maxAttempts ?? MAX_ATTEMPTS;
  let lastErr: unknown;
  for (let attempt = 1; attempt <= max; attempt++) {
    try {
      return await op(attempt);
    } catch (err) {
      lastErr = err;
      const c = classifyError(err);
      if (!c.retryable || attempt === max) {
        throw err;
      }
      // Prefer the server-suggested delay when present, otherwise fall back
      // to jittered exponential backoff. Both are bounded by MAX_RETRY_AFTER_MS.
      const delay = (c.retryable && typeof c.retryAfterMs === 'number')
        ? c.retryAfterMs
        : backoffDelayMs(attempt);
      opts.onRetry?.(attempt, c, delay);
      await new Promise((r) => setTimeout(r, delay));
    }
  }
  // Unreachable, but TS needs this.
  throw lastErr;
}

export const _internal = {
  MAX_ATTEMPTS,
  BASE_DELAY_MS,
  MAX_RETRY_AFTER_MS,
};
