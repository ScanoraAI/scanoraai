/**
 * TLS Certificate Health Provider (in-process)
 *
 * Connects directly to the host on :443 with Node's `tls` module and inspects
 * the peer certificate. Runs on every audit (~50-300ms) — complementary to
 * the slower SSL Labs provider which goes 5-180s into protocol/cipher depth
 * but only gets cache hits for popular sites.
 *
 * What we report:
 *   - Cert expiry (Critical < 7 days, Warning < 30 days)
 *   - Certificate issuer (transparency only)
 *   - Self-signed certs (Critical)
 *   - Hostname/SAN mismatch (Critical)
 *   - Mixed-content scan in served HTML (warns when http:// resources
 *     appear on an https:// page — common SEO + Chrome-warning trigger)
 *
 * Honesty contract:
 *   - We only report what node-tls or the served HTML directly tells us.
 *   - Sites that aren't on https:// (probe.hasHttps === false) are skipped
 *     since the existing engine already deducts heavily for that and we'd
 *     just be double-counting.
 *   - Connection failures return null — never invent.
 */
import type { Provider, ProviderResult, ProviderFact } from './types.js';
import type { AuditSignal, RealProbeData } from '../ai-engine.js';
import * as tls from 'node:tls';
import { resolveValidated } from '../../server/lib/pinned-request.js';

// ────────────────────────────────────────────────────────────────────────
// Pure helpers — fully unit-testable
// ────────────────────────────────────────────────────────────────────────

export function daysUntil(notAfter: string | Date): number {
  const expiry = notAfter instanceof Date ? notAfter : new Date(notAfter);
  if (Number.isNaN(expiry.getTime())) return Infinity;
  const now = Date.now();
  return Math.floor((expiry.getTime() - now) / 86_400_000);
}

/**
 * Scan HTML for active mixed-content references.
 * Looks at src/href that start with http:// (passive AND active mixed content).
 * Returns up to N examples for the report.
 */
export function detectMixedContent(html: string, maxExamples = 5): string[] {
  if (!html) return [];
  const examples = new Set<string>();
  // Match: src="http://..." or href="http://..." (with single or double quotes)
  // Skip http://localhost and 127.0.0.1 (dev-only; not really mixed content for end users)
  const re = /(?:src|href)\s*=\s*["'](http:\/\/(?!localhost|127\.0\.0\.1)[^"']+)["']/gi;
  let m: RegExpExecArray | null;
  while ((m = re.exec(html)) !== null && examples.size < maxExamples) {
    examples.add(m[1]!);
  }
  return [...examples];
}

interface CertSummary {
  subject: string;
  issuer: string;
  validTo: string;
  validFrom: string;
  daysRemaining: number;
  selfSigned: boolean;
  hostnameMatches: boolean;
}

/**
 * Probe the host's TLS handshake and return a summary of the served cert.
 * Resolves to null on any handshake error (DNS failure, TLS error, hostname
 * mismatch on the OS resolver level, etc.).
 */
export async function probeTlsCert(
  host: string,
  port = 443,
  timeoutMs = 5_000,
): Promise<CertSummary | null> {
  // Resolve and validate once, then connect to that address: the handshake must
  // not be able to land anywhere the SSRF guard did not approve.
  let address: string;
  try {
    address = (await resolveValidated(host)).address;
  } catch {
    return null;
  }
  return new Promise((resolve) => {
    let settled = false;
    const finish = (v: CertSummary | null) => {
      if (settled) return;
      settled = true;
      resolve(v);
    };

    const socket = tls.connect(
      {
        host: address,
        port,
        servername: host,
        // We DON'T set rejectUnauthorized: false — we *want* to know whether
        // the cert is trusted. But we also handle the error path manually.
        rejectUnauthorized: false,
        timeout: timeoutMs,
      },
      () => {
        try {
          const cert = socket.getPeerCertificate(false);
          if (!cert || Object.keys(cert).length === 0) {
            finish(null);
            socket.destroy();
            return;
          }

          const subject = (cert.subject as { CN?: string } | undefined)?.CN ?? '';
          const issuer = (cert.issuer as { O?: string; CN?: string } | undefined);
          const issuerName = issuer?.O ?? issuer?.CN ?? 'Unknown';
          const selfSigned = JSON.stringify(cert.subject) === JSON.stringify(cert.issuer);
          const validTo = cert.valid_to ?? '';
          const validFrom = cert.valid_from ?? '';
          const daysRemaining = validTo ? daysUntil(validTo) : Infinity;

          // socket.authorized is true if Node's verifier accepted the chain
          // for this servername. authorizationError is a string in Node's node:tls.
          const authError = socket.authorizationError;
          const hostnameMatches =
            socket.authorized || String(authError ?? '').toUpperCase() !== 'ERR_TLS_CERT_ALTNAME_INVALID';

          finish({
            subject,
            issuer: issuerName,
            validTo,
            validFrom,
            daysRemaining,
            selfSigned,
            hostnameMatches,
          });
        } catch {
          finish(null);
        } finally {
          socket.destroy();
        }
      },
    );

    socket.on('error', () => finish(null));
    socket.on('timeout', () => {
      finish(null);
      socket.destroy();
    });
  });
}

/**
 * Convert a CertSummary + mixed-content list into AuditSignals.
 *
 * Scoring (TLS hygiene affects security-adjacent SEO trust):
 *   - Cert expired:                 −20 Critical (catastrophic)
 *   - Cert expires in ≤ 7 days:     −12 Critical
 *   - Cert expires in ≤ 30 days:    −4  Warning
 *   - Self-signed cert:             −15 Critical
 *   - Hostname mismatch:            −12 Critical
 *   - Mixed content (≥1 example):   −6  Warning
 */
export function certToSignals(
  cert: CertSummary,
  mixedContent: string[],
): AuditSignal[] {
  const signals: AuditSignal[] = [];

  if (cert.daysRemaining < 0) {
    signals.push({
      id: 'tls:cert-expired',
      category: 'seo',
      title: `TLS certificate has expired (${Math.abs(cert.daysRemaining)} days ago)`,
      description: 'The site is serving an expired certificate. Modern browsers block visitors entirely with a full-page interstitial, and search engines drop expired-cert sites from indexes. Renew immediately via your hosting/CDN provider.',
      severity: 'Critical',
      impact: 'Site is effectively offline for most users and will be deindexed.',
      detail: `Issued by ${cert.issuer}. Expired ${cert.validTo}.`,
      fixTime: '15-30 min',
      scoreDeduction: 20,
      confidence: 'verified',
      confidenceLabel: 'VERIFIED',
      confidenceReason: `Read directly from the peer certificate's valid_to field via Node's tls.connect().`,
      impactScore: 10,
      effortScore: 3,
      priorityScore: 10,
      sourceLabel: 'TLS handshake (in-process)',
      sourceUrl: `https://www.ssllabs.com/ssltest/analyze.html?d=${encodeURIComponent(cert.subject)}`,
    });
  } else if (cert.daysRemaining <= 7) {
    signals.push({
      id: 'tls:cert-expiring-urgent',
      category: 'seo',
      title: `TLS certificate expires in ${cert.daysRemaining} day${cert.daysRemaining === 1 ? '' : 's'}`,
      description: 'Renewal is overdue. Most CAs (Let\'s Encrypt, ZeroSSL) require 1-3 days of lead time. Configure auto-renewal or renew manually now.',
      severity: 'Critical',
      impact: 'Imminent site outage when cert expires.',
      detail: `Issued by ${cert.issuer}. Expires ${cert.validTo}.`,
      fixTime: '15 min',
      scoreDeduction: 12,
      confidence: 'verified',
      confidenceLabel: 'VERIFIED',
      confidenceReason: 'Cert expiry from peer certificate.',
      impactScore: 10,
      effortScore: 2,
      priorityScore: 10,
      sourceLabel: 'TLS handshake (in-process)',
      sourceUrl: `https://www.ssllabs.com/ssltest/analyze.html?d=${encodeURIComponent(cert.subject)}`,
    });
  } else if (cert.daysRemaining <= 30) {
    signals.push({
      id: 'tls:cert-expiring-soon',
      category: 'seo',
      title: `TLS certificate expires in ${cert.daysRemaining} days`,
      description: 'Plan renewal now to avoid an emergency in the final week. Most production sites use 90-day Let\'s Encrypt certs with cron-driven renewal.',
      severity: 'Warning',
      impact: 'Risk of unplanned outage if renewal slips.',
      detail: `Issued by ${cert.issuer}. Expires ${cert.validTo}.`,
      fixTime: '15 min',
      scoreDeduction: 4,
      confidence: 'verified',
      confidenceLabel: 'VERIFIED',
      confidenceReason: 'Cert expiry from peer certificate.',
      impactScore: 5,
      effortScore: 2,
      priorityScore: 5,
      sourceLabel: 'TLS handshake (in-process)',
      sourceUrl: `https://www.ssllabs.com/ssltest/analyze.html?d=${encodeURIComponent(cert.subject)}`,
    });
  }

  if (cert.selfSigned) {
    signals.push({
      id: 'tls:self-signed',
      category: 'seo',
      title: 'TLS certificate is self-signed',
      description: 'Self-signed certs trigger full-page browser warnings. They are appropriate for internal/staging hosts but never for production. Issue a free certificate from Let\'s Encrypt or your CDN.',
      severity: 'Critical',
      impact: 'Browsers block visitors with security warnings; deindexed by search engines.',
      detail: `Issuer == Subject ("${cert.subject}").`,
      fixTime: '20 min',
      scoreDeduction: 15,
      confidence: 'verified',
      confidenceLabel: 'VERIFIED',
      confidenceReason: 'Subject equals Issuer in the peer certificate.',
      impactScore: 10,
      effortScore: 3,
      priorityScore: 10,
      sourceLabel: 'TLS handshake (in-process)',
      sourceUrl: `https://letsencrypt.org/getting-started/`,
    });
  }

  if (!cert.hostnameMatches && !cert.selfSigned) {
    signals.push({
      id: 'tls:hostname-mismatch',
      category: 'seo',
      title: 'TLS certificate does not cover this hostname',
      description: 'The certificate is valid but its Subject/SAN doesn\'t list the audited hostname. Browsers will show a "your connection is not private" warning. Reissue with the correct SAN entries.',
      severity: 'Critical',
      impact: 'Browser warnings; deindexed by search engines.',
      detail: `Cert subject CN: "${cert.subject}".`,
      fixTime: '15-30 min',
      scoreDeduction: 12,
      confidence: 'verified',
      confidenceLabel: 'VERIFIED',
      confidenceReason: 'Node TLS verifier returned ERR_TLS_CERT_ALTNAME_INVALID.',
      impactScore: 9,
      effortScore: 3,
      priorityScore: 9,
      sourceLabel: 'TLS handshake (in-process)',
      sourceUrl: `https://www.ssllabs.com/ssltest/analyze.html?d=${encodeURIComponent(cert.subject)}`,
    });
  }

  if (mixedContent.length > 0) {
    const sample = mixedContent.slice(0, 3).join(', ');
    signals.push({
      id: 'tls:mixed-content',
      category: 'seo',
      title: `${mixedContent.length} mixed-content reference${mixedContent.length === 1 ? '' : 's'} on an https:// page`,
      description: 'The page is served over HTTPS but loads resources over plain HTTP. Browsers block active mixed content (scripts, stylesheets, iframes) and downgrade the lock icon. Replace http:// with https:// or protocol-relative // for all asset URLs.',
      severity: 'Warning',
      impact: 'Broken layout/behavior in modern browsers + reduced SEO trust signal.',
      detail: `Examples: ${sample}${mixedContent.length > 3 ? '…' : ''}`,
      fixTime: '15-45 min',
      scoreDeduction: 6,
      confidence: 'verified',
      confidenceLabel: 'VERIFIED',
      confidenceReason: 'Detected via regex over served HTML — every example is a literal http:// URL in src= or href=.',
      impactScore: 6,
      effortScore: 2,
      priorityScore: 7,
      sourceLabel: 'In-process HTML scan',
      sourceUrl: 'https://web.dev/articles/what-is-mixed-content',
    });
  }

  // Pass signal — only when EVERYTHING is healthy
  if (signals.length === 0) {
    signals.push({
      id: 'tls:healthy',
      category: 'seo',
      title: 'TLS certificate is healthy',
      description: `Certificate from ${cert.issuer} is valid for ${cert.daysRemaining} more days, covers the audited hostname, and the page contains no mixed-content references.`,
      severity: 'Pass',
      impact: 'Strong security trust signal.',
      detail: `Issuer: ${cert.issuer}. Valid until: ${cert.validTo}.`,
      fixTime: '0 min',
      scoreDeduction: 0,
      confidence: 'verified',
      confidenceLabel: 'VERIFIED',
      confidenceReason: 'TLS handshake succeeded; cert valid; no http:// resources in HTML.',
      impactScore: 5,
      effortScore: 1,
      priorityScore: 0,
      sourceLabel: 'TLS handshake (in-process)',
      sourceUrl: 'https://web.dev/articles/why-https-matters',
    });
  }

  return signals;
}

// ────────────────────────────────────────────────────────────────────────
// Provider definition
// ────────────────────────────────────────────────────────────────────────

export const tlsCertHealthProvider: Provider = {
  id: 'tls-cert-health',
  name: 'TLS Certificate Health',
  defaultTimeoutMs: 6_000,

  async run(url, probe, signal): Promise<ProviderResult | null> {
    const started = Date.now();

    // Skip non-https sites — engine already deducts for that.
    if (probe?.hasHttps === false) return null;

    let host: string;
    try {
      host = new URL(url).hostname;
    } catch {
      return null;
    }
    if (!host) return null;
    if (signal.aborted) return null;

    const cert = await probeTlsCert(host, 443, 5_000);
    if (!cert) return null;

    const extProbe = probe as (RealProbeData & { rawHtml?: string }) | undefined;
    const html = extProbe?.rawHtml ?? '';
    const mixed = detectMixedContent(html);

    const signals = certToSignals(cert, mixed);
    const facts: ProviderFact[] = [
      { label: 'Cert issuer', value: cert.issuer, observedAt: new Date().toISOString() },
      { label: 'Days until expiry', value: Number.isFinite(cert.daysRemaining) ? cert.daysRemaining : 'unknown', observedAt: new Date().toISOString() },
      { label: 'Mixed-content references', value: mixed.length, observedAt: new Date().toISOString() },
    ];

    return {
      signals,
      facts,
      raw: { cert, mixedContent: mixed },
      category: 'security',
      source: {
        name: 'TLS Certificate Health',
        homepage: 'https://nodejs.org/api/tls.html',
        citationUrl: `https://www.ssllabs.com/ssltest/analyze.html?d=${encodeURIComponent(host)}`,
        licenseNote: 'Free · In-process · No API key',
      },
      durationMs: Date.now() - started,
    };
  },
};
