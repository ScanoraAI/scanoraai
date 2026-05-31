/**
 * PSI Circuit Breaker
 *
 * Why: When Google PSI has a sustained outage (or our key pool is exhausted),
 * every audit call wastes time, burns process resources, and pollutes logs
 * with useless retry attempts. The circuit breaker detects sustained failure
 * and short-circuits subsequent calls until PSI recovers.
 *
 * States:
 *   CLOSED    — normal operation. Track failures.
 *   OPEN      — too many recent failures; reject all calls immediately.
 *   HALF_OPEN — cooldown elapsed; allow one probe. If it succeeds, close.
 *               If it fails, reopen for another cooldown.
 *
 * This is intentionally simple — no rolling time windows, no per-host
 * isolation. PSI is a single shared dependency, so the breaker is global.
 *
 * No network calls happen in this module. The caller checks shouldAllow()
 * before invoking PSI and reports outcomes via reportSuccess/reportFailure.
 */

export type BreakerState = 'closed' | 'open' | 'half_open';

const FAILURE_THRESHOLD = 5;
const COOLDOWN_MS = 30_000;

interface BreakerSnapshot {
  state: BreakerState;
  consecutiveFailures: number;
  openedAt: number | null;
  totalTrips: number;
  lastFailureAt: number | null;
  lastSuccessAt: number | null;
}

let _state: BreakerState = 'closed';
let _consecutiveFailures = 0;
let _openedAt: number | null = null;
let _totalTrips = 0;
let _lastFailureAt: number | null = null;
let _lastSuccessAt: number | null = null;
/** When in half_open, only one in-flight probe is allowed. */
let _probeInFlight = false;

/**
 * Returns true if the caller may attempt a PSI request.
 *
 * Side effect: when transitioning open → half_open, marks a probe as in-flight
 * so concurrent calls don't all probe at once. The caller MUST then call
 * either reportSuccess() or reportFailure() to release the probe slot.
 */
export function shouldAllow(): { allowed: boolean; state: BreakerState; reason?: string } {
  const now = Date.now();

  if (_state === 'closed') {
    return { allowed: true, state: 'closed' };
  }

  if (_state === 'open') {
    if (_openedAt !== null && now - _openedAt >= COOLDOWN_MS) {
      // Cooldown elapsed — promote to half_open and let exactly one probe through.
      _state = 'half_open';
      _probeInFlight = true;
      return { allowed: true, state: 'half_open' };
    }
    return { allowed: false, state: 'open', reason: 'cooldown_in_progress' };
  }

  // half_open
  if (_probeInFlight) {
    return { allowed: false, state: 'half_open', reason: 'probe_in_flight' };
  }
  _probeInFlight = true;
  return { allowed: true, state: 'half_open' };
}

export function reportSuccess(): void {
  _lastSuccessAt = Date.now();
  if (_state === 'half_open') {
    // Probe succeeded — fully close the breaker.
    _state = 'closed';
    _consecutiveFailures = 0;
    _openedAt = null;
    _probeInFlight = false;
    return;
  }
  // Closed: any success resets the failure counter.
  _consecutiveFailures = 0;
}

export function reportFailure(): void {
  _lastFailureAt = Date.now();
  _consecutiveFailures++;

  if (_state === 'half_open') {
    // Probe failed — reopen and wait another cooldown period.
    _state = 'open';
    _openedAt = Date.now();
    _totalTrips++;
    _probeInFlight = false;
    return;
  }

  if (_state === 'closed' && _consecutiveFailures >= FAILURE_THRESHOLD) {
    _state = 'open';
    _openedAt = Date.now();
    _totalTrips++;
  }
}

export function getStatus(): BreakerSnapshot {
  return {
    state: _state,
    consecutiveFailures: _consecutiveFailures,
    openedAt: _openedAt,
    totalTrips: _totalTrips,
    lastFailureAt: _lastFailureAt,
    lastSuccessAt: _lastSuccessAt,
  };
}

/** Test-only: reset breaker state. */
export function _resetBreakerForTests(): void {
  _state = 'closed';
  _consecutiveFailures = 0;
  _openedAt = null;
  _totalTrips = 0;
  _lastFailureAt = null;
  _lastSuccessAt = null;
  _probeInFlight = false;
}

export const _internal = {
  FAILURE_THRESHOLD,
  COOLDOWN_MS,
};
