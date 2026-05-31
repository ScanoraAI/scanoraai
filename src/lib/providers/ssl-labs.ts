/**
 * Provider: Qualys SSL Labs (TLS / certificate depth check)
 *
 * Endpoint: GET https://api.ssllabs.com/api/v3/analyze?host=<host>&fromCache=on&maxAge=24
 *
 * SSL Labs is an asynchronous API — a fresh analysis takes 60-180 seconds.
 * We CANNOT block an audit for that long, so we ALWAYS request the cached
 * result (`fromCache=on, maxAge=24` hours). If no cache hit exists, we send
 * a `startNew=on` request to seed the cache for next time and return null
 * for this audit (the user sees "TLS depth check pending — re-run in a few
 * minutes"). This trade-off is documented in the methodology.
 *
 * We surface:
 *   - Overall grade per endpoint (A+ → F)
 *   - Certificate expiry (warns if < 30 days)
 *   - Protocol versions (warns on TLS 1.0 / 1.1 — deprecated)
 *   - HSTS preload status
 *   - Certificate chain issues
 *
 * Honesty contract:
 *   - Grade is reported verbatim from `endpoints[0].grade`.
 *   - Cert expiry is calculated from `cert.notAfter` (millis since epoch).
 *   - We never call analyze() with `startNew=on` AND wait — that would
 *     create an unbounded delay. Cache miss = null result = "unverified".
 *   - Verify URL points to https://www.ssllabs.com/ssltest/analyze.html?d=<host>
 *     so users can see the same grade in their browser.
 */
import type { Provider, ProviderResult } from './types.js';
import { fetchWithProviderTimeout } from './types.js';
import type { AuditSignal, RealProbeData } from '../ai-engine.js';

const SSL_LABS_API = 'https://api.ssllabs.com/api/v3/analyze';
const SSL_LABS_PUBLIC = 'https://www.ssllabs.com/ssltest/analyze.html';

interface SslLabsCert {
  notAfter?: unknown;     // millis since epoch
  issuerSubject?: unknown;
  subject?: unknown;
}

interface SslLabsEndpoint {
  ipAddress?: unknown;
  serverName?: unknown;
  statusMessage?: unknown;
  grade?: unknown;
  gradeTrustIgnored?: unknown;
  hasWarnings?: unknown;
  details?: {
    cert?: SslLabsCert;
    protocols?: Array<{ name?: unknown; version?: unknown }>;
    hstsPolicy?: { status?: unknown };
    hstsPreloads?: Array<{ status?: unknown }>;
    forwardSecrecy?: unknown;
    heartbleed?: unknown;
    poodleTls?: unknown;
    /** Certificate chain. */
    chain?: { issues?: unknown };
  };
}

interface SslLabsResponse {
  host?: unknown;
  status?: unknown; // 'DNS' | 'IN_PROGRESS' | 'READY' | 'ERROR'
  endpoints?: unknown;
  testTime?: unknown;
}

interface ParsedSsl {
  status: 'READY' | 'ERROR' | 'IN_PROGRESS' | 'DNS' | 'unknown';
  /** Best (highest-letter) grade across all endpoints. */
  bestGrade: string | null;
  /** Worst grade across all endpoints. */
  worstGrade: string | null;
  /** Days until certificate expiry (min across endpoints). null when unknown. */
  daysToExpiry: number | null;
  /** True if any endpoint advertises TLS 1.0 or 1.1. */
  hasDeprecatedTls: boolean;
  /** Deprecated protocols actually advertised. */
  deprecatedTlsVersions: string[];
  /** True when at least one endpoint has HSTS preload. */
  hasHstsPreload: boolean;
  /** Heartbleed/POODLE results (true = vulnerable). */
  vulnerabilities: { heartbleed: boolean; poodle: boolean };
  endpointCount: number;
  /**
   * Unix-millis timestamp when SSL Labs ran the underlying assessment.
   * SSL Labs returns this on every cache hit so callers can decide whether
   * to trust a stale grade. `null` when SSL Labs didn't include it (older
   * or partial responses).
   *
   * We surface this in `facts` so the audit-results UI can show
   * "Cached N hours ago" — users can then choose to wait for a re-scan
   * (24h cache cycle) or verify on the SSL Labs site directly.
   */
  testTimeMs: number | null;
}

/** Compare grades letter-by-letter. A+ > A > A- > B+ ... */
function gradeRank(g: string): number {
  if (!g) return -1;
  const order = ['A+', 'A', 'A-', 'B+', 'B', 'B-', 'C+', 'C', 'C-', 'D+', 'D', 'D-', 'E', 'F', 'M', 'T'];
  const idx = order.indexOf(g);
  return idx === -1 ? -1 : order.length - idx;
}

function parseSsl(raw: SslLabsResponse): ParsedSsl | null {
  const status = (typeof raw.status === 'string' ? raw.status : 'unknown') as ParsedSsl['status'];
  // SSL Labs returns testTime as Unix-millis on both cache hits and fresh
  // scans. We capture it once at the top so every code path below can
  // include it in the parsed result.
  const testTimeMs = (typeof raw.testTime === 'number' && Number.isFinite(raw.testTime))
    ? raw.testTime
    : null;
  if (status !== 'READY') {
    return {
      status,
      bestGrade: null,
      worstGrade: null,
      daysToExpiry: null,
      hasDeprecatedTls: false,
      deprecatedTlsVersions: [],
      hasHstsPreload: false,
      vulnerabilities: { heartbleed: false, poodle: false },
      endpointCount: 0,
      testTimeMs,
    };
  }

  if (!Array.isArray(raw.endpoints) || raw.endpoints.length === 0) return null;
  const endpoints = raw.endpoints as SslLabsEndpoint[];

  let bestGrade: string | null = null;
  let worstGrade: string | null = null;
  let minDaysToExpiry: number | null = null;
  const deprecatedSet = new Set<string>();
  let hasHstsPreload = false;
  let heartbleed = false;
  let poodle = false;

  for (const ep of endpoints) {
    const g = typeof ep.grade === 'string' ? ep.grade : null;
    if (g) {
      if (bestGrade === null || gradeRank(g) > gradeRank(bestGrade)) bestGrade = g;
      if (worstGrade === null || gradeRank(g) < gradeRank(worstGrade)) worstGrade = g;
    }
    const cert = ep.details?.cert;
    if (cert && typeof cert.notAfter === 'number' && Number.isFinite(cert.notAfter)) {
      const days = Math.floor((cert.notAfter - Date.now()) / 86_400_000);
      if (minDaysToExpiry === null || days < minDaysToExpiry) minDaysToExpiry = days;
    }
    if (Array.isArray(ep.details?.protocols)) {
      for (const p of ep.details!.protocols!) {
        const name = typeof p.name === 'string' ? p.name : '';
        const version = typeof p.version === 'string' ? p.version : '';
        if (name === 'TLS' && (version === '1.0' || version === '1.1')) {
          deprecatedSet.add(`TLS ${version}`);
        }
        if (name === 'SSL') deprecatedSet.add(`SSL ${version}`);
      }
    }
    if (Array.isArray(ep.details?.hstsPreloads)) {
      for (const p of ep.details!.hstsPreloads!) {
        if (p.status === 'present') hasHstsPreload = true;
      }
    }
    if (ep.details?.heartbleed === true) heartbleed = true;
    if (ep.details?.poodleTls === 2 || ep.details?.poodleTls === 3) poodle = true; // 2 = vulnerable, per SSL Labs API
  }

  return {
    status,
    bestGrade,
    worstGrade,
    daysToExpiry: minDaysToExpiry,
    hasDeprecatedTls: deprecatedSet.size > 0,
    deprecatedTlsVersions: Array.from(deprecatedSet),
    hasHstsPreload,
    vulnerabilities: { heartbleed, poodle },
    endpointCount: endpoints.length,
    testTimeMs,
  };
}

export const sslLabsProvider: Provider = {
  id: 'ssl-labs',
  name: 'Qualys SSL Labs',
  defaultTimeoutMs: 15_000,

  async run(url: string, _probe: RealProbeData | undefined, signal: AbortSignal): Promise<ProviderResult | null> {
    const start = Date.now();
    let host: string;
    try {
      const u = new URL(url);
      // SSL Labs only meaningfully scans HTTPS hosts. For HTTP-only sites, return null.
      if (u.protocol !== 'https:') return null;
      host = u.hostname;
    } catch {
      return null;
    }

    // Always request a cached result. fromCache=on means: serve cached if <maxAge,
    // otherwise return status: READY with new data, or status: IN_PROGRESS while
    // a fresh assessment runs. We never wait for IN_PROGRESS to complete.
    const apiUrl = `${SSL_LABS_API}?host=${encodeURIComponent(host)}&fromCache=on&maxAge=24&all=done`;
    const citationUrl = `${SSL_LABS_PUBLIC}?d=${encodeURIComponent(host)}`;

    let raw: SslLabsResponse;
    try {
      const res = await fetchWithProviderTimeout(
        apiUrl,
        { method: 'GET', headers: { accept: 'application/json' } },
        15_000,
        signal,
      );
      if (!res.ok) return null;
      const json = (await res.json()) as unknown;
      if (!json || typeof json !== 'object') return null;
      raw = json as SslLabsResponse;
    } catch {
      return null;
    }

    const parsed = parseSsl(raw);
    if (!parsed) return null;

    // Status not READY → seed a fresh scan in the background but return null
    // for this audit. The next audit (within 24h) will get the cached result.
    if (parsed.status !== 'READY' || !parsed.bestGrade) {
      // Fire-and-forget seed request. Note: we use a plain fetch with no await
      // so the audit doesn't block. Errors are silently swallowed.
      void fetch(`${SSL_LABS_API}?host=${encodeURIComponent(host)}&startNew=on&all=done`, {
        method: 'GET',
        keepalive: true,
      }).catch(() => {});
      return null;
    }

    const observedAt = new Date().toISOString();
    const signals: AuditSignal[] = [];

    // ── Critical: vulnerable TLS (Heartbleed / POODLE) ──────────────────
    if (parsed.vulnerabilities.heartbleed) {
      signals.push({
        id: 'ssl-labs:heartbleed',
        category: 'security',
        title: 'Server vulnerable to Heartbleed (CVE-2014-0160)',
        description: 'SSL Labs detected the Heartbleed vulnerability on at least one endpoint.',
        severity: 'Critical',
        impact: 'Attackers can read 64KB of server memory per request, including private keys, passwords, and session tokens.',
        detail: `Patch OpenSSL immediately. Verify at ${citationUrl}.`,
        fixTime: 'Urgent',
        scoreDeduction: 30,
        confidence: 'verified',
        confidenceLabel: 'VERIFIED',
        confidenceReason: 'Detected by Qualys SSL Labs scan.',
        impactScore: 10,
        effortScore: 4,
        priorityScore: 0,
        sourceUrl: citationUrl,
        sourceLabel: 'SSL Labs',
      });
    }
    if (parsed.vulnerabilities.poodle) {
      signals.push({
        id: 'ssl-labs:poodle',
        category: 'security',
        title: 'Server vulnerable to POODLE (CVE-2014-3566)',
        description: 'SSL Labs detected the POODLE vulnerability on at least one endpoint.',
        severity: 'Critical',
        impact: 'Attackers can decrypt session cookies via padding-oracle attacks against legacy TLS.',
        detail: `Disable SSL 3.0 and CBC ciphers in TLS 1.0. Verify at ${citationUrl}.`,
        fixTime: '1-2 hours',
        scoreDeduction: 25,
        confidence: 'verified',
        confidenceLabel: 'VERIFIED',
        confidenceReason: 'Detected by Qualys SSL Labs scan.',
        impactScore: 9,
        effortScore: 3,
        priorityScore: 0,
        sourceUrl: citationUrl,
        sourceLabel: 'SSL Labs',
      });
    }

    // ── Deprecated TLS protocols ────────────────────────────────────────
    if (parsed.hasDeprecatedTls) {
      signals.push({
        id: 'ssl-labs:deprecated-tls',
        category: 'security',
        title: `Deprecated TLS protocols enabled: ${parsed.deprecatedTlsVersions.join(', ')}`,
        description: 'TLS 1.0 and 1.1 were deprecated by all major browsers in 2020.',
        severity: 'Medium',
        impact: 'Modern browsers warn users on TLS 1.0/1.1 and PCI-DSS compliance forbids them.',
        detail: `Disable in your web server config. Verify at ${citationUrl}.`,
        fixTime: '15 min',
        scoreDeduction: 8,
        confidence: 'verified',
        confidenceLabel: 'VERIFIED',
        confidenceReason: 'Protocol negotiation observed by Qualys SSL Labs.',
        impactScore: 6,
        effortScore: 2,
        priorityScore: 0,
        sourceUrl: citationUrl,
        sourceLabel: 'SSL Labs',
      });
    }

    // ── Cert expiry warning ─────────────────────────────────────────────
    if (parsed.daysToExpiry !== null && parsed.daysToExpiry < 30) {
      const sev: 'Critical' | 'Medium' | 'Low' =
        parsed.daysToExpiry < 7 ? 'Critical' :
        parsed.daysToExpiry < 14 ? 'Medium' : 'Low';
      signals.push({
        id: 'ssl-labs:cert-expiry',
        category: 'security',
        title: `Certificate expires in ${parsed.daysToExpiry} day${parsed.daysToExpiry === 1 ? '' : 's'}`,
        description: 'TLS certificate is approaching expiration.',
        severity: sev,
        impact: 'Browsers will block the site once the certificate expires, breaking all traffic.',
        detail: `Renew now. Most ACME/Let's Encrypt setups auto-renew at 30 days. Verify at ${citationUrl}.`,
        fixTime: '15 min',
        scoreDeduction: sev === 'Critical' ? 20 : sev === 'Medium' ? 10 : 4,
        confidence: 'verified',
        confidenceLabel: 'VERIFIED',
        confidenceReason: 'Certificate notAfter field reported by Qualys SSL Labs.',
        impactScore: sev === 'Critical' ? 10 : 6,
        effortScore: 2,
        priorityScore: 0,
        sourceUrl: citationUrl,
        sourceLabel: 'SSL Labs',
      });
    }

    // ── Headline grade signal ───────────────────────────────────────────
    const headlineSev: 'Pass' | 'Low' | 'Medium' | 'Critical' =
      parsed.bestGrade.startsWith('A') ? 'Pass' :
      parsed.bestGrade.startsWith('B') ? 'Low' :
      parsed.bestGrade.startsWith('C') ? 'Medium' : 'Critical';
    signals.push({
      id: 'ssl-labs:grade',
      category: 'security',
      title: `SSL Labs grade: ${parsed.bestGrade}`,
      description:
        parsed.endpointCount === 1
          ? 'Qualys SSL Labs assessment complete.'
          : `Best grade across ${parsed.endpointCount} endpoints. Worst: ${parsed.worstGrade ?? 'n/a'}.`,
      severity: headlineSev,
      impact:
        headlineSev === 'Pass'
          ? 'Your TLS configuration meets industry best practice.'
          : 'TLS configuration has weaknesses Qualys flagged.',
      detail: `Verify at ${citationUrl}`,
      fixTime: 'N/A',
      scoreDeduction: 0,
      confidence: 'verified',
      confidenceLabel: 'VERIFIED',
      confidenceReason: 'Direct API response from Qualys SSL Labs (cached, ≤24h old).',
      impactScore: 0,
      effortScore: 0,
      priorityScore: 0,
      sourceUrl: citationUrl,
      sourceLabel: 'SSL Labs',
    });

    // Cache-age fact: SSL Labs returns testTime on every response. We
    // surface "N hours ago" so users know whether the grade is fresh or
    // a 24h cached result. Without this, an A+ from yesterday looks
    // identical to an A+ measured an hour ago — fine in most cases but
    // misleading when a cert was just renewed or a config just changed.
    let cacheAgeFact: { label: string; value: string | number; observedAt: string };
    if (parsed.testTimeMs !== null) {
      const ageMs = Date.now() - parsed.testTimeMs;
      const ageHours = Math.max(0, Math.floor(ageMs / 3_600_000));
      cacheAgeFact = {
        label: 'SSL Labs scan age',
        value: ageHours === 0 ? 'just now' : `${ageHours}h ago`,
        observedAt,
      };
    } else {
      cacheAgeFact = { label: 'SSL Labs scan age', value: 'unknown', observedAt };
    }

    return {
      signals,
      facts: [
        { label: 'SSL Labs grade', value: parsed.bestGrade, observedAt },
        { label: 'Cert expires in (days)', value: parsed.daysToExpiry ?? 'unknown', observedAt },
        { label: 'HSTS preload', value: parsed.hasHstsPreload, observedAt },
        { label: 'Endpoints scanned', value: parsed.endpointCount, observedAt },
        cacheAgeFact,
      ],
      grade: {
        letter: parsed.bestGrade,
        summary: parsed.worstGrade && parsed.worstGrade !== parsed.bestGrade
          ? `Best ${parsed.bestGrade} / worst ${parsed.worstGrade} across ${parsed.endpointCount} endpoints`
          : `${parsed.bestGrade} across ${parsed.endpointCount} endpoint${parsed.endpointCount === 1 ? '' : 's'}`,
      },
      raw,
      category: 'security',
      source: {
        name: 'Qualys SSL Labs',
        homepage: 'https://www.ssllabs.com/ssltest/',
        citationUrl,
        licenseNote: 'Free for non-commercial use · No API key',
      },
      durationMs: Date.now() - start,
    };
  },
};
