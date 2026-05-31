/**
 * POST /api/competitor-benchmark
 *
 * Body: { userUrl: string, rivalUrl: string }
 *
 * Runs the standard 5-run mobile PSI pipeline against BOTH URLs in parallel
 * and returns a head-to-head comparison (LCP, CLS, INP, TBT, FCP, perf
 * score). Always mobile, single strategy — desktop would double the cost
 * without proportional value (mobile PSI is the SEO-relevant signal).
 *
 * Quota math:
 *   2 URLs × 5 runs × 1 strategy = 10 PSI calls per benchmark request.
 *   With 4 keys × 25,000/day = 100,000/day combined quota, that's 10,000
 *   benchmarks/day before we'd dent normal audit traffic — comfortable.
 *
 * Rate limiting:
 *   Aggressive: 1 benchmark per IP per 10 minutes. Two reasons:
 *     1. Each request burns 10 PSI calls — orders of magnitude more than
 *        a regular page view. We want to disincentivize scraping.
 *     2. A genuine user comparing themselves to a competitor doesn't need
 *        to do it 10 times in a row; once gives a reliable answer.
 *
 * Honesty:
 *   We never claim "you win" when fetchLighthouse returns null on either
 *   side — the comparator marks every row 'incomparable' and the headline
 *   says "no metrics could be compared". The user always knows when the
 *   answer is "we don't know" vs. "you won/lost".
 *
 * Responses:
 *   200 { benchmark: BenchmarkResult }
 *   400 { error } — missing/malformed URL, same URL on both sides
 *   429 { error, retryAfterSecs }
 *   500 { error } — unexpected error inside the comparator
 */
import type { Request, Response } from 'express';
import { fetchLighthouse } from '../../../lib/pagespeed.js';
import { compareToRival } from '../../../lib/competitor-benchmark.js';
import { checkRateLimit } from '../../lib/rate-limiter.js';

/** Validate + normalise a URL string. Returns null on failure. */
function normaliseUrl(input: unknown): string | null {
  if (typeof input !== 'string' || input.length === 0 || input.length > 2_048) return null;
  try {
    const u = new URL(input.trim());
    if (u.protocol !== 'http:' && u.protocol !== 'https:') return null;
    return u.toString();
  } catch {
    return null;
  }
}

export default async function handler(req: Request, res: Response): Promise<void> {
  // ── Rate limit ───────────────────────────────────────────────────────
  const ip = (req.headers['x-forwarded-for'] as string)?.split(',')[0]?.trim()
    || req.socket.remoteAddress
    || 'unknown';
  // 1 request per IP per 10 minutes. Each one costs 10 PSI calls; we want
  // strict bounds against accidental or adversarial repetition.
  const rl = checkRateLimit(ip, 1, 10 * 60_000, 'competitor-benchmark');
  if (!rl.allowed) {
    res.setHeader('Retry-After', String(rl.retryAfterSecs));
    void res.status(429).json({
      error: 'Benchmarking is rate-limited to 1 request per 10 minutes per IP. Please wait and try again.',
      retryAfterSecs: rl.retryAfterSecs,
    });
    return;
  }

  // ── Validate inputs ──────────────────────────────────────────────────
  const body = (req.body ?? {}) as { userUrl?: unknown; rivalUrl?: unknown };
  const userUrl = normaliseUrl(body.userUrl);
  const rivalUrl = normaliseUrl(body.rivalUrl);

  if (!userUrl || !rivalUrl) {
    void res.status(400).json({
      error: 'Both `userUrl` and `rivalUrl` must be valid http(s) URLs.',
    });
    return;
  }
  if (userUrl === rivalUrl) {
    void res.status(400).json({
      error: 'The user URL and rival URL must be different.',
    });
    return;
  }

  // ── Fetch both sides in parallel ─────────────────────────────────────
  // fetchLighthouse already runs the 5-run median pipeline internally; we
  // just need to call it once per URL and let it do its thing. Errors are
  // returned as null (fetchLighthouse never throws on PSI failure), so a
  // Promise.all here is safe — neither call can reject the other.
  let user, rival;
  try {
    [user, rival] = await Promise.all([
      fetchLighthouse(userUrl, 'mobile'),
      fetchLighthouse(rivalUrl, 'mobile'),
    ]);
  } catch (err) {
    // Defensive: any unexpected throw still gets a clean 500 instead of
    // an unhandled rejection.
    void res.status(500).json({
      error: 'PSI fetch failed unexpectedly.',
      detail: err instanceof Error ? err.message : 'unknown',
    });
    return;
  }

  // ── Run the comparator ───────────────────────────────────────────────
  // compareToRival is pure and tolerates null on either side; if PSI was
  // unavailable we'll get an "incomparable" verdict on every row and the
  // UI will show that honestly.
  let benchmark;
  try {
    benchmark = compareToRival(userUrl, rivalUrl, user, rival);
  } catch (err) {
    void res.status(500).json({
      error: 'Failed to compute benchmark.',
      detail: err instanceof Error ? err.message : 'unknown',
    });
    return;
  }

  void res.status(200).json({ benchmark });
}
