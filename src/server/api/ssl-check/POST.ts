/**
 * POST /api/ssl-check
 *
 * Real-time TLS Certificate & HTTP Security Header Inspector.
 * Uses node:tls for live certificate chain inspection and fetch() for
 * the 7 core HTTP security headers.
 */
import type { Request, Response } from 'express';
import tls from 'node:tls';
import { checkRateLimit } from '../../lib/rate-limiter.js';
import { assertPublicHostname, safeFetch, SsrfError } from '../../lib/ssrf-guard.js';
import { PinnedRequestError, resolveValidated } from '../../lib/pinned-request.js';

function sanitizeHost(input: string): string | null {
  let clean = input.trim().toLowerCase();
  clean = clean.replace(/^https?:\/\//, '');
  clean = clean.split('/')[0] ?? '';
  clean = clean.split(':')[0] ?? '';
  clean = clean.replace(/\.+$/, '');
  if (!clean || clean.length > 253) return null;
  if (!/^[a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?(\.[a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?)+$/.test(clean)) {
    return null;
  }
  return clean;
}

const BROWSER_UA =
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36';

interface TlsInfo {
  available: boolean;
  issuer: string | null;
  subject: string | null;
  validFrom: string | null;
  validTo: string | null;
  daysRemaining: number | null;
  selfSigned: boolean;
  hostnameMatches: boolean;
  chainTrusted: boolean;
  chainLength: number;
  protocol: string | null;
  cipher: string | null;
  sans: string[];
  fingerprint256: string | null;
}

function emptyTlsInfo(protocol: string | null = null): TlsInfo {
  return {
    available: false,
    issuer: null,
    subject: null,
    validFrom: null,
    validTo: null,
    daysRemaining: null,
    selfSigned: false,
    hostnameMatches: false,
    chainTrusted: false,
    chainLength: 0,
    protocol,
    cipher: null,
    sans: [],
    fingerprint256: null,
  };
}

function inspectTlsHost(host: string, address: string): Promise<TlsInfo> {
  return new Promise((resolve) => {
    let settled = false;
    const finish = (info: TlsInfo) => {
      if (settled) return;
      settled = true;
      resolve(info);
    };

    const timer = setTimeout(() => {
      socket.destroy();
      finish(emptyTlsInfo());
    }, 5_000);

    const socket = tls.connect(
      {
        // Connect to the address the guard resolved and validated, and check
        // the chain against the host, not the address.
        host: address,
        port: 443,
        servername: host,
        rejectUnauthorized: false,
      },
      () => {
        clearTimeout(timer);
        try {
          const cert = socket.getPeerCertificate(true);
          if (!cert || Object.keys(cert).length === 0) {
            finish(emptyTlsInfo(socket.getProtocol() ?? null));
            return;
          }
          let chainLength = 0;
          let cur: tls.DetailedPeerCertificate | undefined = cert;
          const seenFp = new Set<string>();
          while (cur && cur.fingerprint256 && !seenFp.has(cur.fingerprint256) && chainLength < 8) {
            seenFp.add(cur.fingerprint256);
            chainLength += 1;
            cur = cur.issuerCertificate as tls.DetailedPeerCertificate | undefined;
          }
          const issuerObj = cert.issuer as { O?: string; CN?: string } | undefined;
          const subjectObj = cert.subject as { CN?: string } | undefined;
          const validTo = cert.valid_to ?? null;
          const validFrom = cert.valid_from ?? null;
          const daysRemaining = validTo
            ? Math.floor((new Date(validTo).getTime() - Date.now()) / (1000 * 60 * 60 * 24))
            : null;
          const selfSigned = JSON.stringify(cert.subject) === JSON.stringify(cert.issuer);
          const authError = String(socket.authorizationError ?? '').toUpperCase();
          const hostnameMatches = socket.authorized || authError !== 'ERR_TLS_CERT_ALTNAME_INVALID';
          const cipherInfo = socket.getCipher();
          const sans = (cert.subjectaltname ?? '')
            .split(',')
            .map((s) => s.trim().replace(/^DNS:/i, ''))
            .filter(Boolean)
            .slice(0, 12);

          finish({
            available: true,
            issuer: issuerObj?.O ?? issuerObj?.CN ?? 'Unknown',
            subject: subjectObj?.CN ?? host,
            validFrom,
            validTo,
            daysRemaining,
            selfSigned,
            hostnameMatches,
            chainTrusted: socket.authorized === true,
            chainLength,
            protocol: socket.getProtocol() ?? null,
            cipher: cipherInfo?.name ?? null,
            sans,
            fingerprint256: cert.fingerprint256 ?? null,
          });
        } catch {
          finish(emptyTlsInfo());
        } finally {
          socket.destroy();
        }
      },
    );

    socket.on('error', () => {
      clearTimeout(timer);
      socket.destroy();
      finish(emptyTlsInfo());
    });
  });
}

async function inspectTls(domain: string): Promise<TlsInfo> {
  const primaryTarget = await resolveValidated(domain).catch(() => null);
  const primary = primaryTarget ? await inspectTlsHost(domain, primaryTarget.address) : emptyTlsInfo();
  if (primary.available || domain.startsWith('www.')) return primary;
  const wwwHost = `www.${domain}`;
  const wwwTarget = await resolveValidated(wwwHost).catch(() => null);
  return wwwTarget ? inspectTlsHost(wwwHost, wwwTarget.address) : emptyTlsInfo();
}

async function checkHttpRedirect(domain: string): Promise<{ redirectsToHttps: boolean; statusCode: number | null; location: string | null }> {
  const targets = domain.startsWith('www.') ? [domain] : [domain, `www.${domain}`];
  for (const host of targets) {
    try {
      const r = await safeFetch(`http://${host}`, {
        method: 'HEAD',
        signal: AbortSignal.timeout(4_000),
        headers: { 'User-Agent': BROWSER_UA },
        maxRedirects: 0,
      });
      const loc = r.headers.get('location');
      const redirectsToHttps =
        r.status >= 300 && r.status < 400 && Boolean(loc && loc.toLowerCase().startsWith('https://'));
      if (redirectsToHttps || r.status > 0) {
        return { redirectsToHttps, statusCode: r.status, location: loc };
      }
    } catch {
      continue;
    }
  }
  return { redirectsToHttps: false, statusCode: null, location: null };
}

const SECURITY_HEADERS = [
  { key: 'strict-transport-security', label: 'Strict-Transport-Security (HSTS)', weight: 10, purpose: 'Forces HTTPS and prevents protocol downgrade attacks.' },
  { key: 'content-security-policy', label: 'Content-Security-Policy (CSP)', weight: 8, purpose: 'Mitigates XSS and unauthorized script injection.' },
  { key: 'x-frame-options', label: 'X-Frame-Options', weight: 7, purpose: 'Prevents clickjacking via unauthorized iframe embedding (or via CSP frame-ancestors).' },
  { key: 'x-content-type-options', label: 'X-Content-Type-Options', weight: 6, purpose: 'Stops MIME-type sniffing exploits.' },
  { key: 'referrer-policy', label: 'Referrer-Policy', weight: 4, purpose: 'Controls how much referrer URL data leaks on outbound links.' },
  { key: 'permissions-policy', label: 'Permissions-Policy', weight: 3, purpose: 'Restricts browser APIs like camera, mic, and geolocation.' },
  { key: 'cross-origin-opener-policy', label: 'Cross-Origin-Opener-Policy (COOP)', weight: 2, purpose: 'Isolates top-level browsing context against Spectre-style leaks.' },
] as const;

async function fetchSecurityHeaders(domain: string): Promise<{ reachable: boolean; statusCode: number | null; headers: Record<string, string> }> {
  const candidates = domain.startsWith('www.') ? [`https://${domain}`] : [`https://${domain}`, `https://www.${domain}`];
  for (const url of candidates) {
    try {
      const r = await safeFetch(url, {
        method: 'GET',
        signal: AbortSignal.timeout(6_000),
        headers: {
          'User-Agent': BROWSER_UA,
          Accept: 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
          'Accept-Language': 'en-US,en;q=0.9',
        },
      });
      const map: Record<string, string> = {};
      r.headers.forEach((v, k) => {
        map[k.toLowerCase()] = v;
      });
      return { reachable: true, statusCode: r.status, headers: map };
    } catch {
      continue;
    }
  }
  return { reachable: false, statusCode: null, headers: {} };
}

export default async function handler(req: Request, res: Response): Promise<void> {
  try {
    const ip = (req.headers['x-forwarded-for'] as string | undefined)?.split(',')[0]?.trim()
      ?? req.socket?.remoteAddress
      ?? 'unknown';
    const rl = checkRateLimit(ip, 20, 10 * 60 * 1000, 'ssl-check');
    if (!rl.allowed) {
      res.status(429).json({ error: `Rate limit reached. Please wait ${rl.retryAfterSecs} seconds.` });
      return;
    }

    const body = (req.body ?? {}) as { domain?: string };
    const domain = sanitizeHost(body.domain ?? '');
    if (!domain) {
      res.status(400).json({ error: 'Please enter a valid domain name (e.g. scanoraai.com).' });
      return;
    }

    try {
      await assertPublicHostname(domain);
    } catch (err) {
      if (err instanceof SsrfError) {
        res.status(400).json({ error: err.message });
        return;
      }
      if (err instanceof PinnedRequestError && err.code === 'dns') {
        res.status(400).json({ error: 'That domain could not be resolved. Check the spelling and try again.' });
        return;
      }
      throw err;
    }

    const [tlsInfo, httpHeaders, httpRedirect] = await Promise.all([
      inspectTls(domain),
      fetchSecurityHeaders(domain),
      checkHttpRedirect(domain),
    ]);

    const cspRaw = httpHeaders.headers['content-security-policy'] ?? '';
    const hasCspFrameAncestors = /\bframe-ancestors\b/i.test(cspRaw);

    const headerChecks = SECURITY_HEADERS.map((h) => {
      let value = httpHeaders.headers[h.key] ?? null;
      let present = Boolean(value);
      if (h.key === 'x-frame-options' && !present && hasCspFrameAncestors) {
        present = true;
        value = 'Covered by CSP frame-ancestors';
      }
      return {
        key: h.key,
        label: h.label,
        purpose: h.purpose,
        present,
        value,
        weight: h.weight,
      };
    });

    const hstsValue = httpHeaders.headers['strict-transport-security'] ?? '';
    const hstsMaxAgeMatch = hstsValue.match(/max-age=(\d+)/i);
    const hstsMaxAge = hstsMaxAgeMatch ? Number(hstsMaxAgeMatch[1]) : 0;
    const hstsQuality = {
      present: Boolean(hstsValue),
      maxAgeSeconds: hstsMaxAge,
      includeSubDomains: /includeSubDomains/i.test(hstsValue),
      preload: /\bpreload\b/i.test(hstsValue),
      strong: hstsMaxAge >= 31536000,
    };

    // SSL-Labs-aligned 100-pt model: 60 pts TLS/Transport + 40 pts Security Headers
    const certValid =
      tlsInfo.available &&
      !tlsInfo.selfSigned &&
      tlsInfo.hostnameMatches &&
      (tlsInfo.daysRemaining ?? 0) > 0;

    let tlsScore = 0;
    if (certValid) tlsScore += 35;
    if (tlsInfo.protocol === 'TLSv1.3') tlsScore += 15;
    else if (tlsInfo.protocol === 'TLSv1.2') tlsScore += 10;
    if (httpRedirect.redirectsToHttps) tlsScore += 10;

    const headerScore = headerChecks.reduce((acc, h) => acc + (h.present ? h.weight : 0), 0);
    let score = tlsScore + headerScore;
    if (!certValid) {
      score = Math.min(score, 30);
    }

    const grade =
      score >= 90 ? 'A+' :
      score >= 80 ? 'A' :
      score >= 65 ? 'B' :
      score >= 50 ? 'C' :
      score >= 35 ? 'D' : 'F';

    res.json({
      domain,
      checkedAt: new Date().toISOString(),
      score,
      tlsScore,
      headerScore,
      grade,
      tls: tlsInfo,
      httpRedirect,
      hstsQuality,
      reachable: httpHeaders.reachable,
      statusCode: httpHeaders.statusCode,
      headers: headerChecks,
    });
  } catch (err) {
    console.error('[ssl-check.error]', err instanceof Error ? err.message : err);
    res.status(500).json({ error: 'SSL & security check failed. Please try again.' });
  }
}
