/**
 * Persistent file-based rate limiter.
 *
 * Stores rate-limit state in /private/rate-limits/ so it survives server
 * restarts and Passenger `touch tmp/restart.txt` deploys. Falls back to
 * in-memory if the filesystem is unavailable (non-fatal).
 *
 * Each IP gets a small JSON file: { count, resetAt }.
 * Files are written atomically (write to .tmp, then rename) to avoid
 * partial reads on concurrent requests.
 *
 * Performance: file I/O adds ~1–2 ms per request on SSD. Acceptable for
 * an endpoint that is already doing 5 × PSI API calls (seconds of latency).
 */

import fs from 'fs';
import os from 'os';
import path from 'path';
import crypto from 'crypto';

const RATE_DIR = process.env.RATE_LIMIT_DIR || path.join(os.tmpdir(), 'scanoraai-rate-limits');

interface RateEntry {
  count: number;
  resetAt: number; // epoch ms
}

const memoryBuckets = new Map<string, RateEntry>();

function ensureDir(): void {
  try {
    if (!fs.existsSync(RATE_DIR)) {
      fs.mkdirSync(RATE_DIR, { recursive: true });
    }
  } catch { /* non-fatal */ }
}

/** Hash the IP so raw IPs are never stored on disk. Scope namespaces the
 *  bucket so different endpoints don't share counts (e.g. /api/scan and
 *  /api/report/:id each get their own quota per IP). */
function ipKey(ip: string, scope = 'default'): string {
  return crypto.createHash('sha256').update(`${scope}:${ip}`).digest('hex').slice(0, 24);
}

function entryPath(key: string): string {
  return path.join(RATE_DIR, `${key}.json`);
}

function readEntry(key: string): RateEntry | null {
  try {
    const p = entryPath(key);
    if (fs.existsSync(p)) {
      return JSON.parse(fs.readFileSync(p, 'utf-8')) as RateEntry;
    }
  } catch {
    /* fall through to in-memory store */
  }
  return memoryBuckets.get(key) ?? null;
}

function writeEntry(key: string, entry: RateEntry): void {
  memoryBuckets.set(key, entry);
  try {
    ensureDir();
    const p = entryPath(key);
    const tmp = `${p}.tmp`;
    fs.writeFileSync(tmp, JSON.stringify(entry), 'utf-8');
    fs.renameSync(tmp, p);
  } catch { /* in-memory fallback remains active */ }
}

/** Periodically purge expired entries so the directory doesn't grow unbounded */
export function startRateLimitCleanup(intervalMs = 5 * 60_000): void {
  const run = () => {
    const now = Date.now();
    for (const [k, v] of memoryBuckets.entries()) {
      if (now > v.resetAt) memoryBuckets.delete(k);
    }
    try {
      ensureDir();
      for (const file of fs.readdirSync(RATE_DIR)) {
        if (!file.endsWith('.json')) continue;
        try {
          const p = path.join(RATE_DIR, file);
          const entry = JSON.parse(fs.readFileSync(p, 'utf-8')) as RateEntry;
          if (now > entry.resetAt) fs.unlinkSync(p);
        } catch { /* skip corrupt files */ }
      }
    } catch { /* non-fatal */ }
  };
  setInterval(run, intervalMs).unref();
}

/**
 * Check and increment the rate limit for an IP within a named scope.
 * Returns { allowed: true } or { allowed: false, retryAfterSecs }.
 *
 * Scope namespacing: pass a stable string per endpoint (e.g. 'report-get',
 * 'scan-public') so each endpoint maintains its own per-IP counter.
 */
export function checkRateLimit(
  ip: string,
  limit: number,
  windowMs: number,
  scope = 'default',
): { allowed: true } | { allowed: false; retryAfterSecs: number } {
  const key = ipKey(ip, scope);
  const now = Date.now();

  let entry = readEntry(key);

  if (!entry || now > entry.resetAt) {
    // New window
    writeEntry(key, { count: 1, resetAt: now + windowMs });
    return { allowed: true };
  }

  if (entry.count >= limit) {
    const retryAfterSecs = Math.ceil((entry.resetAt - now) / 1000);
    return { allowed: false, retryAfterSecs };
  }

  entry = { count: entry.count + 1, resetAt: entry.resetAt };
  writeEntry(key, entry);
  return { allowed: true };
}
