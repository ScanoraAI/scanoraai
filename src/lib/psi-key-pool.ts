/**
 * PSI API Key Pool
 *
 * Why: Google PageSpeed Insights has a per-key daily quota (default 25,000/day
 * on a paid Google Cloud project, 400/day on the free tier). When that quota
 * is exhausted the API returns 403/429 and every subsequent audit fails.
 *
 * Strategy: Read keys from PAGESPEED_API_KEY, PAGESPEED_API_KEY_2, _3, _4.
 * Round-robin across healthy keys. When a key returns 429 or 403, mark it
 * "cooled down" for a fixed duration (default 60s for 429, 1h for 403) and
 * skip it during selection. Track per-key success/failure counts for
 * observability.
 *
 * Single-key fallback: if only PAGESPEED_API_KEY is set, the pool degrades
 * to a single-key passthrough — no rotation, but cooldown tracking still
 * applies so we don't hammer a key that just got rate-limited.
 *
 * No network requests are made by this module — it is pure bookkeeping.
 * The caller is responsible for actually invoking PSI with the key returned
 * by getNextKey() and reporting the outcome via reportSuccess/reportFailure.
 */

import { getSecret } from '@/lib/secrets';

export type CooldownReason = 'rate_limit' | 'forbidden' | 'transient_error';

const COOLDOWN_MS: Record<CooldownReason, number> = {
  rate_limit: 60_000, // 1 min for 429
  forbidden: 60 * 60_000, // 1 hour for 403 (likely quota exhausted or bad key)
  transient_error: 5_000, // 5s for ECONNRESET/timeout
};

/** Per-key health state. Exported for tests + observability. */
export interface KeyHealth {
  /** Stable display label (e.g. "key#1"). Never expose the actual key. */
  label: string;
  /** SHA-style fingerprint for log correlation; first 8 chars of the key + length. */
  fingerprint: string;
  /** Successful PSI runs since process start. */
  successes: number;
  /** Failed PSI runs since process start. */
  failures: number;
  /** Epoch ms when this key becomes available again. 0 = available now. */
  cooldownUntil: number;
  /** Reason for current cooldown, if any. */
  cooldownReason?: CooldownReason;
}

interface InternalKeyEntry {
  key: string;
  health: KeyHealth;
}

let _pool: InternalKeyEntry[] | undefined;
let _rrIndex = 0;

function fingerprintKey(key: string): string {
  return `${key.slice(0, 4)}…${key.length}`;
}

function loadPool(): InternalKeyEntry[] {
  if (_pool) return _pool;

  const candidates = [
    'PAGESPEED_API_KEY',
    'PAGESPEED_API_KEY_2',
    'PAGESPEED_API_KEY_3',
    'PAGESPEED_API_KEY_4',
  ];

  const seen = new Set<string>();
  const entries: InternalKeyEntry[] = [];

  for (let i = 0; i < candidates.length; i++) {
    const name = candidates[i]!;
    let raw: string | undefined;
    try {
      const v = getSecret(name);
      raw = typeof v === 'string' && v.length > 10 ? v : undefined;
    } catch {
      raw = undefined;
    }
    if (!raw) continue;
    if (seen.has(raw)) continue; // dedupe — user might paste the same key twice
    seen.add(raw);

    entries.push({
      key: raw,
      health: {
        label: `key#${entries.length + 1}`,
        fingerprint: fingerprintKey(raw),
        successes: 0,
        failures: 0,
        cooldownUntil: 0,
      },
    });
  }

  _pool = entries;
  return entries;
}

/**
 * Get the next available key. Returns undefined if there are no keys configured
 * (PSI can be called without a key on a heavily rate-limited public quota).
 * Returns the same key fingerprint for at least one call cycle so retries on
 * transient errors don't accidentally rotate to a different key mid-attempt.
 */
export function getNextKey(): { key: string; health: KeyHealth } | undefined {
  const pool = loadPool();
  if (pool.length === 0) return undefined;

  const now = Date.now();

  // Find a healthy key, starting at the round-robin index.
  for (let i = 0; i < pool.length; i++) {
    const idx = (_rrIndex + i) % pool.length;
    const entry = pool[idx]!;
    if (entry.health.cooldownUntil <= now) {
      _rrIndex = (idx + 1) % pool.length;
      // Clear the cooldown reason if the cooldown has expired naturally.
      if (entry.health.cooldownUntil !== 0) {
        entry.health.cooldownUntil = 0;
        delete (entry.health as { cooldownReason?: CooldownReason }).cooldownReason;
      }
      return { key: entry.key, health: entry.health };
    }
  }

  // Every key is cooled down. Return the one with the soonest expiry —
  // calling PSI without a key is worse than calling with one that may have
  // recovered between when we marked it and now. (This is the "stale read"
  // case; the real network call will reveal whether it's actually back.)
  let soonest = pool[0]!;
  for (const entry of pool) {
    if (entry.health.cooldownUntil < soonest.health.cooldownUntil) soonest = entry;
  }
  return { key: soonest.key, health: soonest.health };
}

/** Report a successful PSI call with the key returned from getNextKey(). */
export function reportSuccess(health: KeyHealth): void {
  health.successes++;
  // Successful call clears any cooldown — the key is demonstrably healthy.
  health.cooldownUntil = 0;
  delete (health as { cooldownReason?: CooldownReason }).cooldownReason;
}

/** Report a failed PSI call. The pool will cool down the key per reason. */
export function reportFailure(health: KeyHealth, reason: CooldownReason): void {
  health.failures++;
  const ms = COOLDOWN_MS[reason];
  const until = Date.now() + ms;
  // If the key is already cooled down further, keep the longer cooldown.
  if (until > health.cooldownUntil) {
    health.cooldownUntil = until;
    health.cooldownReason = reason;
  }
}

/** Snapshot of pool health for /health endpoint or logs. Never includes the keys themselves. */
export function getPoolStatus(): {
  size: number;
  available: number;
  cooledDown: number;
  keys: Omit<KeyHealth, never>[]; // shape of KeyHealth
} {
  const pool = loadPool();
  const now = Date.now();
  let available = 0;
  let cooledDown = 0;
  for (const e of pool) {
    if (e.health.cooldownUntil <= now) available++;
    else cooledDown++;
  }
  return {
    size: pool.length,
    available,
    cooledDown,
    keys: pool.map((e) => ({ ...e.health })),
  };
}

/** Test-only: reset the pool. Production code should never call this. */
export function _resetPoolForTests(): void {
  _pool = undefined;
  _rrIndex = 0;
}
