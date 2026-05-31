/**
 * Circuit breaker state machine tests.
 *
 * The breaker's contract:
 *   - CLOSED on startup; allows all calls.
 *   - 5 consecutive failures trip it to OPEN; subsequent calls are rejected
 *     for COOLDOWN_MS (30s).
 *   - After cooldown, the FIRST shouldAllow() returns true with state
 *     'half_open' and marks a probe in-flight; concurrent callers get
 *     allowed=false until the probe reports an outcome.
 *   - A success in half_open closes the breaker.
 *   - A failure in half_open re-opens it for another full cooldown.
 *   - A success in closed always resets the consecutive-failure count.
 */
import { describe, it, expect, beforeEach, vi, afterEach } from 'vitest';
import {
  shouldAllow,
  reportSuccess,
  reportFailure,
  getStatus,
  _resetBreakerForTests,
  _internal,
} from '../psi-circuit-breaker.js';

describe('psi-circuit-breaker state machine', () => {
  beforeEach(() => {
    _resetBreakerForTests();
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
    _resetBreakerForTests();
  });

  it('starts closed and allows calls', () => {
    const r = shouldAllow();
    expect(r.allowed).toBe(true);
    expect(r.state).toBe('closed');
    expect(getStatus().state).toBe('closed');
    expect(getStatus().consecutiveFailures).toBe(0);
  });

  it('a single failure does not trip the breaker', () => {
    reportFailure();
    expect(getStatus().state).toBe('closed');
    expect(getStatus().consecutiveFailures).toBe(1);
    expect(shouldAllow().allowed).toBe(true);
  });

  it('opens after FAILURE_THRESHOLD consecutive failures', () => {
    for (let i = 0; i < _internal.FAILURE_THRESHOLD; i++) {
      reportFailure();
    }
    expect(getStatus().state).toBe('open');
    expect(getStatus().totalTrips).toBe(1);
    const r = shouldAllow();
    expect(r.allowed).toBe(false);
    expect(r.state).toBe('open');
    expect(r.reason).toBe('cooldown_in_progress');
  });

  it('a success in closed resets the failure counter', () => {
    reportFailure();
    reportFailure();
    reportFailure();
    expect(getStatus().consecutiveFailures).toBe(3);
    reportSuccess();
    expect(getStatus().consecutiveFailures).toBe(0);
    // Now four more failures should NOT trip — counter is back to zero.
    reportFailure();
    reportFailure();
    reportFailure();
    reportFailure();
    expect(getStatus().state).toBe('closed');
  });

  it('after cooldown, first call enters half_open and concurrent callers are blocked', () => {
    // Trip the breaker.
    for (let i = 0; i < _internal.FAILURE_THRESHOLD; i++) reportFailure();
    expect(getStatus().state).toBe('open');

    // Advance past cooldown.
    vi.advanceTimersByTime(_internal.COOLDOWN_MS + 100);

    const probe = shouldAllow();
    expect(probe.allowed).toBe(true);
    expect(probe.state).toBe('half_open');

    // Concurrent caller must be blocked because a probe is already in flight.
    const concurrent = shouldAllow();
    expect(concurrent.allowed).toBe(false);
    expect(concurrent.state).toBe('half_open');
    expect(concurrent.reason).toBe('probe_in_flight');
  });

  it('half_open success fully closes the breaker', () => {
    for (let i = 0; i < _internal.FAILURE_THRESHOLD; i++) reportFailure();
    vi.advanceTimersByTime(_internal.COOLDOWN_MS + 100);
    shouldAllow(); // enter half_open
    reportSuccess();
    expect(getStatus().state).toBe('closed');
    expect(getStatus().consecutiveFailures).toBe(0);
    // Subsequent calls allowed normally.
    expect(shouldAllow().allowed).toBe(true);
  });

  it('half_open failure re-opens for another full cooldown', () => {
    for (let i = 0; i < _internal.FAILURE_THRESHOLD; i++) reportFailure();
    vi.advanceTimersByTime(_internal.COOLDOWN_MS + 100);
    shouldAllow(); // enter half_open
    reportFailure();
    expect(getStatus().state).toBe('open');
    expect(getStatus().totalTrips).toBe(2);
    // Calls blocked again.
    expect(shouldAllow().allowed).toBe(false);

    // After ANOTHER full cooldown, half_open is reachable once more.
    vi.advanceTimersByTime(_internal.COOLDOWN_MS + 100);
    const probe2 = shouldAllow();
    expect(probe2.allowed).toBe(true);
    expect(probe2.state).toBe('half_open');
  });

  it('only ONE probe is in flight at a time across many concurrent calls', () => {
    for (let i = 0; i < _internal.FAILURE_THRESHOLD; i++) reportFailure();
    vi.advanceTimersByTime(_internal.COOLDOWN_MS + 100);

    let allowedCount = 0;
    for (let i = 0; i < 50; i++) {
      if (shouldAllow().allowed) allowedCount++;
    }
    expect(allowedCount).toBe(1);
  });

  it('reports last success/failure timestamps', () => {
    expect(getStatus().lastSuccessAt).toBeNull();
    expect(getStatus().lastFailureAt).toBeNull();
    reportFailure();
    expect(getStatus().lastFailureAt).not.toBeNull();
    reportSuccess();
    expect(getStatus().lastSuccessAt).not.toBeNull();
  });
});
