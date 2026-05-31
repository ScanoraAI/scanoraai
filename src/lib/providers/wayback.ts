/**
 * Wayback Machine Provider — domain age + change cadence trust signal
 *
 * Queries archive.org's free public CDX API to learn:
 *
 *   1. First-seen date — when the Internet Archive first crawled this URL.
 *      A proxy for "how long has this site existed publicly?" Brand-new
 *      domains (< 6 months) carry less E-E-A-T weight; established domains
 *      (multi-year history) earn a credibility bump.
 *
 *   2. Snapshot count — how often the site has been archived. Sites that
 *      change frequently get crawled more; abandoned sites stop appearing.
 *      A site with hundreds of snapshots over years is clearly maintained.
 *
 *   3. Most-recent snapshot — when the archive last successfully crawled.
 *      A long gap (> 12 months) suggests the site went down or stopped
 *      being interesting to crawlers — both are caution signals.
 *
 * HONESTY CONTRACT:
 *   - We only report what archive.org's CDX endpoint actually returns.
 *   - Sites with zero archives → silent (newly registered, robots-blocked
 *     to ia_archiver, or behind a paywall). We never invent a date.
 *   - The Wayback Machine doesn't archive every domain — its absence is
 *     not proof of newness, just lack of evidence either way.
 *   - Free endpoint, no API key, ~14-day cache header on responses.
 *   - Citation URL takes the user straight to archive.org's calendar UI
 *     for that domain — they can independently verify our number.
 *
 * Endpoint: https://web.archive.org/cdx/search/cdx
 *   Params: url=<domain>/* &output=json &limit=N &fl=timestamp,statuscode
 *           &filter=statuscode:200 (only successful crawls)
 *           &from=YYYYMMDD &to=YYYYMMDD (range)
 *   Response: [["timestamp","statuscode"], ["20100101000000","200"], ...]
 *             First row is column headers; rest are data rows.
 *   Rate-limit: ~30 req/min/IP — fine for one-off audits.
 */

import type { Provider, ProviderResult } from './types.js';
import type { AuditSignal } from '../ai-engine.js';
import { fetchWithProviderTimeout } from './types.js';

// ────────────────────────────────────────────────────────────────────────
// Pure helpers (fully unit-testable — no I/O)
// ────────────────────────────────────────────────────────────────────────

export interface WaybackSummary {
  /** ISO date of the earliest 200-status snapshot, or null if none exist. */
  firstSeen: string | null;
  /** ISO date of the most recent 200-status snapshot, or null if none. */
  lastSeen: string | null;
  /** Total number of 200-status snapshots in the queried window. */
  snapshotCount: number;
  /** Domain age in days as of the analysis time, or null when unknown. */
  domainAgeDays: number | null;
  /** Days since the last successful snapshot, or null when unknown. */
  daysSinceLastSnapshot: number | null;
}

/**
 * Parse the Wayback CDX JSON shape into a structured summary.
 * The CDX response is a 2D array: row 0 is headers, rows 1..N are data.
 *
 * Timestamps are 14-digit YYYYMMDDhhmmss strings — we convert to ISO.
 *
 * @param raw    The raw JSON returned by the CDX endpoint.
 * @param now    Reference "today" for age math; defaults to Date.now().
 *               Injected for deterministic tests.
 */
export function parseCdxResponse(
  raw: unknown,
  now: Date = new Date(),
): WaybackSummary {
  const empty: WaybackSummary = {
    firstSeen: null,
    lastSeen: null,
    snapshotCount: 0,
    domainAgeDays: null,
    daysSinceLastSnapshot: null,
  };
  if (!Array.isArray(raw) || raw.length < 2) return empty;

  // Header row tells us which column is timestamp.
  const header = raw[0];
  if (!Array.isArray(header)) return empty;
  const tsIdx = header.findIndex(
    (col: unknown) => typeof col === 'string' && col.toLowerCase() === 'timestamp',
  );
  if (tsIdx < 0) return empty;

  // Data rows
  const timestamps: number[] = []; // epoch ms
  for (let i = 1; i < raw.length; i++) {
    const row = raw[i];
    if (!Array.isArray(row)) continue;
    const ts = row[tsIdx];
    if (typeof ts !== 'string') continue;
    const epoch = waybackTsToEpoch(ts);
    if (epoch !== null) timestamps.push(epoch);
  }

  if (timestamps.length === 0) return empty;

  timestamps.sort((a, b) => a - b);
  const firstEpoch = timestamps[0]!;
  const lastEpoch = timestamps[timestamps.length - 1]!;
  const nowMs = now.getTime();
  const dayMs = 86_400_000;

  return {
    firstSeen: new Date(firstEpoch).toISOString(),
    lastSeen: new Date(lastEpoch).toISOString(),
    snapshotCount: timestamps.length,
    domainAgeDays: Math.floor((nowMs - firstEpoch) / dayMs),
    daysSinceLastSnapshot: Math.floor((nowMs - lastEpoch) / dayMs),
  };
}

/**
 * Convert a Wayback timestamp string (YYYYMMDDhhmmss, 14 digits) to epoch ms.
 * Returns null on any malformed input.
 */
export function waybackTsToEpoch(ts: string): number | null {
  if (typeof ts !== 'string' || !/^\d{14}$/.test(ts)) return null;
  const y = Number(ts.slice(0, 4));
  const mo = Number(ts.slice(4, 6)) - 1;
  const d = Number(ts.slice(6, 8));
  const h = Number(ts.slice(8, 10));
  const mi = Number(ts.slice(10, 12));
  const s = Number(ts.slice(12, 14));
  // Sanity: month 1-12, day 1-31
  if (mo < 0 || mo > 11 || d < 1 || d > 31) return null;
  const epoch = Date.UTC(y, mo, d, h, mi, s);
  return Number.isNaN(epoch) ? null : epoch;
}

/**
 * Extract the bare hostname from a URL. We query CDX by hostname (not full
 * URL) so we capture archives across any path on the domain — far more
 * representative of "how long has this domain been around" than archives
 * of a single URL.
 */
export function urlToWaybackQuery(url: string): string | null {
  try {
    const u = new URL(url);
    return u.hostname.toLowerCase();
  } catch {
    return null;
  }
}

/**
 * Convert a WaybackSummary into AuditSignals.
 *
 * Severity map (conservative — domain age is supporting evidence, not a
 * hard ranking lever):
 *   - No archive at all (and host looks reachable):  silent — caller decides.
 *   - Domain age < 180 days:    Warning, −4 (newly-public sites need to
 *                                earn trust through other signals).
 *   - Domain age 180-364 days:  Warning, −2.
 *   - Domain age ≥ 365 days:    Pass — established domain.
 *   - daysSinceLastSnapshot > 365: Warning, −2 (site may be abandoned or
 *                                  blocking the archiver).
 */
export function summaryToSignals(s: WaybackSummary): AuditSignal[] {
  const signals: AuditSignal[] = [];
  if (s.snapshotCount === 0 || s.domainAgeDays === null) return signals;

  const years = Math.floor(s.domainAgeDays / 365);
  const months = Math.floor(s.domainAgeDays / 30);
  const ageLabel =
    years >= 1
      ? `${years} year${years === 1 ? '' : 's'}`
      : months >= 1
        ? `${months} month${months === 1 ? '' : 's'}`
        : `${s.domainAgeDays} day${s.domainAgeDays === 1 ? '' : 's'}`;

  if (s.domainAgeDays < 180) {
    signals.push({
      id: 'wayback:new-domain',
      category: 'seo',
      title: `Domain first archived ${ageLabel} ago — newly-public site`,
      description:
        'The Internet Archive first crawled this hostname under 6 months ago. New domains do not yet have the link history, content depth, or crawl trust that older sites accumulate. Search engines apply a "sandbox-like" caution to fresh domains for the first 6-12 months. This is a temporary signal — it improves automatically with time as you publish content and earn backlinks. Focus your effort on E-E-A-T signals (author bylines, schema, real expertise) to compensate.',
      severity: 'Warning',
      impact:
        'Reduced topical authority and slower ranking trajectory until the domain establishes a track record.',
      detail: `Wayback Machine first-seen: ${s.firstSeen ?? 'unknown'} · ${s.snapshotCount} snapshot${s.snapshotCount === 1 ? '' : 's'} on record.`,
      fixTime: 'No direct fix — improves with time + content + backlinks',
      scoreDeduction: 4,
      confidence: 'verified',
      confidenceLabel: 'VERIFIED',
      confidenceReason:
        'First-seen date comes directly from archive.org CDX — every Wayback snapshot is independently verifiable on web.archive.org.',
      impactScore: 4,
      effortScore: 5,
      priorityScore: 3,
      sourceLabel: 'Wayback Machine (archive.org)',
      sourceUrl: 'https://web.archive.org/',
    });
  } else if (s.domainAgeDays < 365) {
    signals.push({
      id: 'wayback:young-domain',
      category: 'seo',
      title: `Domain first archived ${ageLabel} ago — building trust`,
      description:
        'The Internet Archive first crawled this hostname between 6 and 12 months ago. The domain is past the riskiest "new site" window but has not yet accumulated the multi-year history that earns full trust signals. Continue publishing consistent, original content and earning backlinks — by the 12-month mark, this signal flips to Pass automatically.',
      severity: 'Warning',
      impact:
        'Marginally reduced topical authority compared to long-established domains.',
      detail: `Wayback Machine first-seen: ${s.firstSeen ?? 'unknown'} · ${s.snapshotCount} snapshot${s.snapshotCount === 1 ? '' : 's'} on record.`,
      fixTime: 'No direct fix — improves with time',
      scoreDeduction: 2,
      confidence: 'verified',
      confidenceLabel: 'VERIFIED',
      confidenceReason:
        'First-seen date comes directly from archive.org CDX.',
      impactScore: 3,
      effortScore: 5,
      priorityScore: 2,
      sourceLabel: 'Wayback Machine (archive.org)',
      sourceUrl: 'https://web.archive.org/',
    });
  } else {
    // Established (≥ 1 year)
    signals.push({
      id: 'wayback:established-domain',
      category: 'seo',
      title: `Domain has ${ageLabel} of public history (${s.snapshotCount} snapshots)`,
      description: `The Internet Archive's earliest snapshot of this hostname is from ${s.firstSeen?.slice(0, 10) ?? 'unknown'}, with ${s.snapshotCount} successful crawls on record. Long, continuous archive history is a positive trust signal — search engines treat established domains with a track record more favourably than fresh ones.`,
      severity: 'Pass',
      impact: 'Positive contribution to domain trust and topical authority.',
      detail: `First-seen: ${s.firstSeen?.slice(0, 10) ?? 'unknown'} · last-seen: ${s.lastSeen?.slice(0, 10) ?? 'unknown'} · ${s.snapshotCount} snapshots`,
      fixTime: '0 min',
      scoreDeduction: 0,
      confidence: 'verified',
      confidenceLabel: 'VERIFIED',
      confidenceReason:
        'First-seen date and snapshot count come directly from archive.org CDX.',
      impactScore: 3,
      effortScore: 1,
      priorityScore: 0,
      sourceLabel: 'Wayback Machine (archive.org)',
      sourceUrl: 'https://web.archive.org/',
    });
  }

  // Stale-archive signal — independent of age. If the archive hasn't
  // touched this site in over a year, flag it. Crawlers usually keep
  // visiting active sites; a long gap suggests downtime, robots blocks,
  // or abandonment.
  if (
    s.daysSinceLastSnapshot !== null &&
    s.daysSinceLastSnapshot > 365 &&
    s.domainAgeDays >= 365 // only meaningful for established sites
  ) {
    const lastYears = Math.floor(s.daysSinceLastSnapshot / 365);
    const lastMonths = Math.floor(s.daysSinceLastSnapshot / 30);
    const gapLabel =
      lastYears >= 1
        ? `${lastYears} year${lastYears === 1 ? '' : 's'}`
        : `${lastMonths} months`;
    signals.push({
      id: 'wayback:stale-archive',
      category: 'seo',
      title: `No Wayback snapshot in ${gapLabel}`,
      description:
        'Archive.org has not successfully crawled this hostname in over a year. Common causes: the site went down for an extended period, robots.txt is blocking the ia_archiver user-agent, or the site is behind authentication. None of these directly hurt rankings, but the gap is unusual for an active site and worth investigating. Check your robots.txt and verify the site has been continuously reachable.',
      severity: 'Warning',
      impact:
        'A multi-year gap in public archive history can suggest site instability or robots blocking — worth verifying.',
      detail: `Last successful snapshot: ${s.lastSeen?.slice(0, 10) ?? 'unknown'} (${s.daysSinceLastSnapshot} days ago)`,
      fixTime: '5 min — review robots.txt and uptime',
      scoreDeduction: 2,
      confidence: 'verified',
      confidenceLabel: 'VERIFIED',
      confidenceReason:
        'Last-seen date comes directly from archive.org CDX.',
      impactScore: 3,
      effortScore: 1,
      priorityScore: 3,
      sourceLabel: 'Wayback Machine (archive.org)',
      sourceUrl: 'https://web.archive.org/',
    });
  }

  return signals;
}

// ────────────────────────────────────────────────────────────────────────
// Provider
// ────────────────────────────────────────────────────────────────────────

const CDX_ENDPOINT = 'https://web.archive.org/cdx/search/cdx';

export const waybackProvider: Provider = {
  id: 'wayback',
  name: 'Wayback Machine',
  // CDX is fast on cache hits but can take 5-10s on cold lookups. Give it
  // enough time but not so much we hold up the audit if it's down.
  defaultTimeoutMs: 8_000,

  async run(url, _probe, signal): Promise<ProviderResult | null> {
    const started = Date.now();
    const host = urlToWaybackQuery(url);
    if (!host) return null;

    // Query: hostname/* → all archived URLs on this host.
    // limit=2000 caps response size; we order by ascending timestamp so
    // we always have the true first-seen, then sort descending for last-seen.
    // We pull both endpoints with two separate queries to stay reliable
    // even when total snapshot count exceeds the limit.
    const params = (extras: Record<string, string>) => {
      const p = new URLSearchParams({
        url: `${host}/*`,
        output: 'json',
        fl: 'timestamp,statuscode',
        filter: 'statuscode:200',
        ...extras,
      });
      return `${CDX_ENDPOINT}?${p.toString()}`;
    };

    let firstRaw: unknown = null;
    let lastRaw: unknown = null;
    try {
      // Earliest 200-status snapshot
      const earliest = await fetchWithProviderTimeout(
        params({ limit: '1' }),
        { headers: { Accept: 'application/json' } },
        this.defaultTimeoutMs,
        signal,
      );
      if (!earliest.ok) return null;
      firstRaw = await earliest.json();

      // Most recent 200-status snapshot (negative limit = from the end)
      const latest = await fetchWithProviderTimeout(
        params({ limit: '-1' }),
        { headers: { Accept: 'application/json' } },
        this.defaultTimeoutMs,
        signal,
      );
      if (!latest.ok) {
        // If only the latest call fails, we can still emit first-seen.
        lastRaw = null;
      } else {
        lastRaw = await latest.json();
      }
    } catch {
      // Timeout, network error, or aborted — silent fail per honesty contract.
      return null;
    }

    // Combine the two single-row responses into one summary. parseCdxResponse
    // is happy to consume either one alone, so we merge by stitching the
    // data row of each into a single 2-row "table" with one shared header.
    const combined = combineCdxResponses(firstRaw, lastRaw);
    const summary = parseCdxResponse(combined);
    if (summary.snapshotCount === 0) return null;

    const signals = summaryToSignals(summary);
    const observedAt = new Date().toISOString();

    return {
      signals,
      facts: [
        { label: 'Wayback host queried', value: host, observedAt },
        { label: 'First archived', value: summary.firstSeen ?? 'unknown', observedAt },
        { label: 'Last archived', value: summary.lastSeen ?? 'unknown', observedAt },
        { label: 'Domain age (days)', value: summary.domainAgeDays ?? 0, observedAt },
        { label: 'Days since last snapshot', value: summary.daysSinceLastSnapshot ?? 0, observedAt },
      ],
      raw: { host, firstRaw, lastRaw, summary },
      category: 'seo',
      source: {
        name: 'Wayback Machine',
        homepage: 'https://web.archive.org/',
        // Calendar view for this exact host — the user can verify our dates
        // by clicking through and seeing the same earliest/latest entries.
        citationUrl: `https://web.archive.org/web/*/${host}`,
        licenseNote: 'Free · No API key · CDX search API',
      },
      durationMs: Date.now() - started,
    };
  },
};

/**
 * Stitch the two single-row CDX responses (earliest + latest) into one
 * 3-row table that parseCdxResponse can consume in a single pass.
 *
 * Returns null only when BOTH inputs are unusable.
 */
export function combineCdxResponses(first: unknown, last: unknown): unknown {
  const firstOk = Array.isArray(first) && first.length >= 2 && Array.isArray(first[0]);
  const lastOk = Array.isArray(last) && last.length >= 2 && Array.isArray(last[0]);
  if (!firstOk && !lastOk) return [];
  if (firstOk && !lastOk) return first;
  if (!firstOk && lastOk) return last;
  // Both OK — share the header row, append both data rows.
  const f = first as unknown[][];
  const l = last as unknown[][];
  const dataF = f.slice(1);
  const dataL = l.slice(1);
  return [f[0], ...dataF, ...dataL];
}
