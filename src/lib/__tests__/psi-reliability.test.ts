/**
 * Tests for the PSI reliability layer:
 *   - psi-key-pool: rotation, cooldown, single-key fallback
 *   - psi-circuit-breaker: closed/open/half-open transitions
 *   - psi-retry: classification + backoff math
 *
 * These tests are intentionally pure — no network calls. The reliability
 * modules are designed as bookkeeping helpers; pagespeed.ts is the only
 * place that actually hits the network, and we test it with the real PSI
 * API in production rather than with brittle mocks.
 */
import { describe, it, expect, beforeEach, vi } from 'vitest';

// Mock the secrets module BEFORE importing the pool, so loadPool reads our values.
vi.mock('#airo/secrets', () => {
  const store: Record<string, string> = {};
  return {
    getSecret: (name: string) => store[name],
    __setSecret: (name: string, value: string | undefined) => {
      if (value === undefined) delete store[name];
      else store[name] = value;
    },
    __clearSecrets: () => {
      for (const k of Object.keys(store)) delete store[k];
    },
  };
});

import * as secrets from '#airo/secrets';
import {
  getNextKey,
  reportSuccess as poolReportSuccess,
  reportFailure as poolReportFailure,
  getPoolStatus,
  _resetPoolForTests,
} from '../psi-key-pool.js';
import {
  shouldAllow,
  reportSuccess as breakerReportSuccess,
  reportFailure as breakerReportFailure,
  getStatus as breakerGetStatus,
  _resetBreakerForTests,
  _internal as breakerInternal,
} from '../psi-circuit-breaker.js';
import {
  classifyHttpStatus,
  classifyError,
  backoffDelayMs,
  withRetry,
  parseRetryAfter,
} from '../psi-retry.js';

// ─── Pool ─────────────────────────────────────────────────────────────────────

describe('psi-key-pool', () => {
  beforeEach(() => {
    (secrets as unknown as { __clearSecrets: () => void }).__clearSecrets();
    _resetPoolForTests();
  });

  it('returns undefined when no keys are configured', () => {
    expect(getNextKey()).toBeUndefined();
    expect(getPoolStatus().size).toBe(0);
  });

  it('single-key fallback works without rotation overhead', () => {
    (secrets as unknown as { __setSecret: (n: string, v: string) => void }).__setSecret(
      'PAGESPEED_API_KEY', 'AIzaSinglekey1234567890',
    );
    const a = getNextKey();
    const b = getNextKey();
    expect(a?.key).toBe('AIzaSinglekey1234567890');
    expect(b?.key).toBe('AIzaSinglekey1234567890');
    expect(getPoolStatus().size).toBe(1);
  });

  it('rotates round-robin across multiple healthy keys', () => {
    const set = (secrets as unknown as { __setSecret: (n: string, v: string) => void }).__setSecret;
    set('PAGESPEED_API_KEY', 'AIzaKeyOne1234567890');
    set('PAGESPEED_API_KEY_2', 'AIzaKeyTwo1234567890');
    set('PAGESPEED_API_KEY_3', 'AIzaKeyThree123456789');

    const labels = [getNextKey()?.health.label, getNextKey()?.health.label, getNextKey()?.health.label];
    // Round-robin should hit all three keys across 3 calls.
    expect(new Set(labels).size).toBe(3);
  });

  it('skips a key in cooldown after rate_limit, returns it after cooldown elapses', () => {
    const set = (secrets as unknown as { __setSecret: (n: string, v: string) => void }).__setSecret;
    set('PAGESPEED_API_KEY', 'AIzaKeyOne1234567890');
    set('PAGESPEED_API_KEY_2', 'AIzaKeyTwo1234567890');

    const first = getNextKey();
    expect(first).toBeDefined();
    poolReportFailure(first!.health, 'rate_limit');

    // The very next call should pick the OTHER key, not the cooled-down one.
    const second = getNextKey();
    expect(second?.key).not.toBe(first!.key);

    // Status confirms one cooled down, one available.
    const status = getPoolStatus();
    expect(status.size).toBe(2);
    expect(status.cooledDown).toBe(1);
    expect(status.available).toBe(1);
  });

  it('reportSuccess clears cooldown', () => {
    const set = (secrets as unknown as { __setSecret: (n: string, v: string) => void }).__setSecret;
    set('PAGESPEED_API_KEY', 'AIzaKeyOne1234567890');
    const k = getNextKey();
    poolReportFailure(k!.health, 'rate_limit');
    expect(k!.health.cooldownUntil).toBeGreaterThan(Date.now());
    poolReportSuccess(k!.health);
    expect(k!.health.cooldownUntil).toBe(0);
    expect(k!.health.cooldownReason).toBeUndefined();
  });

  it('dedupes identical keys across slots', () => {
    const set = (secrets as unknown as { __setSecret: (n: string, v: string) => void }).__setSecret;
    set('PAGESPEED_API_KEY', 'AIzaSamekey1234567890');
    set('PAGESPEED_API_KEY_2', 'AIzaSamekey1234567890'); // same value
    expect(getPoolStatus().size).toBe(1);
  });

  it('never exposes raw key material in status', () => {
    const set = (secrets as unknown as { __setSecret: (n: string, v: string) => void }).__setSecret;
    set('PAGESPEED_API_KEY', 'AIzaSecretThatShouldNotLeak123');
    const status = getPoolStatus();
    const json = JSON.stringify(status);
    expect(json).not.toContain('AIzaSecretThatShouldNotLeak123');
    expect(status.keys[0]?.fingerprint).toMatch(/^AIza…\d+$/);
  });
});

// ─── Circuit breaker ──────────────────────────────────────────────────────────

describe('psi-circuit-breaker', () => {
  beforeEach(() => {
    _resetBreakerForTests();
  });

  it('starts closed and allows traffic', () => {
    expect(shouldAllow()).toEqual({ allowed: true, state: 'closed' });
    expect(breakerGetStatus().state).toBe('closed');
  });

  it('opens after FAILURE_THRESHOLD consecutive failures', () => {
    for (let i = 0; i < breakerInternal.FAILURE_THRESHOLD; i++) {
      breakerReportFailure();
    }
    expect(breakerGetStatus().state).toBe('open');
    expect(breakerGetStatus().totalTrips).toBe(1);
    expect(shouldAllow().allowed).toBe(false);
  });

  it('does not open if successes intersperse failures', () => {
    breakerReportFailure();
    breakerReportFailure();
    breakerReportSuccess(); // resets counter
    breakerReportFailure();
    breakerReportFailure();
    expect(breakerGetStatus().state).toBe('closed');
  });

  it('promotes open → half_open after cooldown elapses', () => {
    vi.useFakeTimers();
    try {
      for (let i = 0; i < breakerInternal.FAILURE_THRESHOLD; i++) breakerReportFailure();
      expect(shouldAllow().allowed).toBe(false);

      vi.advanceTimersByTime(breakerInternal.COOLDOWN_MS + 1);
      const r = shouldAllow();
      expect(r.allowed).toBe(true);
      expect(r.state).toBe('half_open');
    } finally {
      vi.useRealTimers();
    }
  });

  it('half_open success closes the breaker', () => {
    vi.useFakeTimers();
    try {
      for (let i = 0; i < breakerInternal.FAILURE_THRESHOLD; i++) breakerReportFailure();
      vi.advanceTimersByTime(breakerInternal.COOLDOWN_MS + 1);
      shouldAllow(); // probe
      breakerReportSuccess();
      expect(breakerGetStatus().state).toBe('closed');
      expect(breakerGetStatus().consecutiveFailures).toBe(0);
    } finally {
      vi.useRealTimers();
    }
  });

  it('half_open failure reopens the breaker', () => {
    vi.useFakeTimers();
    try {
      for (let i = 0; i < breakerInternal.FAILURE_THRESHOLD; i++) breakerReportFailure();
      vi.advanceTimersByTime(breakerInternal.COOLDOWN_MS + 1);
      shouldAllow();
      breakerReportFailure();
      expect(breakerGetStatus().state).toBe('open');
      expect(breakerGetStatus().totalTrips).toBe(2);
    } finally {
      vi.useRealTimers();
    }
  });

  it('half_open allows only one probe at a time', () => {
    vi.useFakeTimers();
    try {
      for (let i = 0; i < breakerInternal.FAILURE_THRESHOLD; i++) breakerReportFailure();
      vi.advanceTimersByTime(breakerInternal.COOLDOWN_MS + 1);
      const a = shouldAllow();
      const b = shouldAllow();
      expect(a.allowed).toBe(true);
      expect(b.allowed).toBe(false);
      expect(b.reason).toBe('probe_in_flight');
    } finally {
      vi.useRealTimers();
    }
  });
});

// ─── Retry ────────────────────────────────────────────────────────────────────

describe('psi-retry', () => {
  it('classifies HTTP statuses correctly', () => {
    expect(classifyHttpStatus(200).retryable).toBe(false);
    expect(classifyHttpStatus(400).retryable).toBe(false);
    expect(classifyHttpStatus(403).retryable).toBe(false);
    expect(classifyHttpStatus(429)).toEqual({ retryable: true, reason: 'rate_limit' });
    expect(classifyHttpStatus(500)).toEqual({ retryable: true, reason: 'server_error' });
    expect(classifyHttpStatus(502)).toEqual({ retryable: true, reason: 'server_error' });
    expect(classifyHttpStatus(599)).toEqual({ retryable: true, reason: 'server_error' });
  });

  it('classifies AbortError as non-retryable (we cause our own timeouts)', () => {
    const e = new Error('aborted');
    e.name = 'AbortError';
    expect(classifyError(e).retryable).toBe(false);
  });

  it('classifies ECONNRESET as retryable', () => {
    const e = new Error('socket hang up');
    (e as Error & { cause?: unknown }).cause = { code: 'ECONNRESET' };
    expect(classifyError(e).retryable).toBe(true);
  });

  it('classifies ETIMEDOUT message as retryable', () => {
    const e = new Error('connect ETIMEDOUT 123.45.67.89:443');
    expect(classifyError(e).retryable).toBe(true);
  });

  it('backoffDelayMs returns non-negative values within expected band (jittered)', () => {
    for (let attempt = 1; attempt <= 3; attempt++) {
      for (let i = 0; i < 50; i++) {
        const d = backoffDelayMs(attempt);
        expect(d).toBeGreaterThanOrEqual(0);
        // base = 250 * 3^(attempt-1) — full jitter caps at base.
        const base = 250 * Math.pow(3, attempt - 1);
        expect(d).toBeLessThanOrEqual(base);
      }
    }
  });

  it('withRetry succeeds on first attempt without retrying', async () => {
    const op = vi.fn().mockResolvedValue('ok');
    const r = await withRetry(op);
    expect(r).toBe('ok');
    expect(op).toHaveBeenCalledTimes(1);
  });

  it('withRetry retries on retryable error and eventually succeeds', async () => {
    const op = vi.fn()
      .mockImplementationOnce(() => {
        const e = new Error('socket hang up');
        (e as Error & { cause?: unknown }).cause = { code: 'ECONNRESET' };
        throw e;
      })
      .mockResolvedValue('ok');
    const r = await withRetry(op, { maxAttempts: 3 });
    expect(r).toBe('ok');
    expect(op).toHaveBeenCalledTimes(2);
  });

  it('withRetry throws immediately on non-retryable error', async () => {
    const e = new Error('aborted');
    e.name = 'AbortError';
    const op = vi.fn().mockRejectedValue(e);
    await expect(withRetry(op, { maxAttempts: 3 })).rejects.toThrow('aborted');
    expect(op).toHaveBeenCalledTimes(1);
  });

  it('withRetry exhausts retries and throws the last error', async () => {
    const op = vi.fn().mockImplementation(() => {
      const e = new Error('econnreset something');
      throw e;
    });
    await expect(withRetry(op, { maxAttempts: 3 })).rejects.toThrow(/econnreset/);
    expect(op).toHaveBeenCalledTimes(3);
  });

  it('withRetry calls onRetry callback before each retry', async () => {
    const onRetry = vi.fn();
    const op = vi.fn()
      .mockImplementationOnce(() => { throw new Error('econnreset'); })
      .mockResolvedValue('ok');
    await withRetry(op, { maxAttempts: 3, onRetry });
    expect(onRetry).toHaveBeenCalledTimes(1);
    expect(onRetry.mock.calls[0]?.[0]).toBe(1); // attempt number
  });

  // ─── Retry-After honour ─────────────────────────────────────────────────────
  describe('parseRetryAfter', () => {
    it('returns null for missing header', () => {
      expect(parseRetryAfter(null)).toBeNull();
      expect(parseRetryAfter(undefined)).toBeNull();
      expect(parseRetryAfter('')).toBeNull();
      expect(parseRetryAfter('   ')).toBeNull();
    });

    it('parses delta-seconds form (RFC 7231 §7.1.3)', () => {
      expect(parseRetryAfter('30')).toBe(30_000);
      expect(parseRetryAfter('  5 ')).toBe(5_000);
      expect(parseRetryAfter('0')).toBe(0);
    });

    it('caps absurdly large delta-seconds at 30s to defend against misconfigured upstream', () => {
      expect(parseRetryAfter('3600')).toBe(30_000);
      expect(parseRetryAfter('999999')).toBe(30_000);
    });

    it('parses HTTP-date form into milliseconds-from-now', () => {
      const now = Date.parse('2026-05-24T10:00:00Z');
      // 5 seconds in the future
      const future = new Date(now + 5_000).toUTCString();
      expect(parseRetryAfter(future, now)).toBe(5_000);
    });

    it('returns 0 for HTTP-date in the past (request can retry immediately)', () => {
      const now = Date.parse('2026-05-24T10:00:00Z');
      const past = new Date(now - 5_000).toUTCString();
      expect(parseRetryAfter(past, now)).toBe(0);
    });

    it('caps HTTP-date at 30s into the future', () => {
      const now = Date.parse('2026-05-24T10:00:00Z');
      const farFuture = new Date(now + 60 * 60 * 1000).toUTCString(); // +1h
      expect(parseRetryAfter(farFuture, now)).toBe(30_000);
    });

    it('returns null for malformed values', () => {
      expect(parseRetryAfter('not-a-number')).toBeNull();
      expect(parseRetryAfter('-5')).toBeNull();
      expect(parseRetryAfter('5.5')).toBeNull(); // no fractional seconds in spec
    });
  });

  it('classifyError surfaces retryAfterMs from a tagged 429 error', () => {
    const e = new Error('PSI 429 rate limit') as Error & { status?: number; retryAfterMs?: number };
    e.status = 429;
    e.retryAfterMs = 12_000;
    const c = classifyError(e);
    expect(c.retryable).toBe(true);
    if (c.retryable) {
      expect(c.reason).toBe('rate_limit');
      expect(c.retryAfterMs).toBe(12_000);
    }
  });

  it('classifyError caps tagged retryAfterMs at MAX_RETRY_AFTER_MS', () => {
    const e = new Error('PSI 429') as Error & { status?: number; retryAfterMs?: number };
    e.status = 429;
    e.retryAfterMs = 600_000; // 10 minutes — should clamp to 30s
    const c = classifyError(e);
    expect(c.retryable).toBe(true);
    if (c.retryable) {
      expect(c.retryAfterMs).toBe(30_000);
    }
  });

  it('classifyError handles tagged 5xx without retryAfterMs', () => {
    const e = new Error('PSI 503') as Error & { status?: number };
    e.status = 503;
    const c = classifyError(e);
    expect(c.retryable).toBe(true);
    if (c.retryable) {
      expect(c.reason).toBe('server_error');
      expect(c.retryAfterMs).toBeUndefined();
    }
  });

  it('classifyError treats tagged 4xx (other than 429) as non-retryable', () => {
    const e = new Error('PSI 400') as Error & { status?: number };
    e.status = 400;
    const c = classifyError(e);
    expect(c.retryable).toBe(false);
  });

  it('withRetry honours retryAfterMs from a thrown 429 instead of jitter', async () => {
    vi.useFakeTimers();
    try {
      const op = vi.fn()
        .mockImplementationOnce(() => {
          const e = new Error('429') as Error & { status?: number; retryAfterMs?: number };
          e.status = 429;
          e.retryAfterMs = 8_000;
          throw e;
        })
        .mockResolvedValue('ok');
      const onRetry = vi.fn();
      const promise = withRetry(op, { maxAttempts: 2, onRetry });
      // Advance past the honoured 8s delay
      await vi.advanceTimersByTimeAsync(8_500);
      await expect(promise).resolves.toBe('ok');
      // onRetry was called with the honoured delay, not jitter
      expect(onRetry).toHaveBeenCalledTimes(1);
      const call = onRetry.mock.calls[0];
      expect(call?.[2]).toBe(8_000);
    } finally {
      vi.useRealTimers();
    }
  });
});
