/**
 * POST /api/ssl-check
 *
 * Real-time TLS Certificate & HTTP Security Header Inspector.
 * Uses node:tls for live certificate chain inspection and fetch() for
 * the 7 core HTTP security headers.
 */
import type { Request, Response } from 'express';
import tls from 'node:tls';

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

interface TlsInfo {
  available: boolean;
  issuer: string | null;
  subject: string | null;
  validFrom: string | null;
  validTo: string | null;
  daysRemaining: number | null;
  selfSigned: boolean;
  hostnameMatches: boolean;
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
    protocol,
    cipher: null,
    sans: [],
    fingerprint256: null,
  };
}

function inspectTls(host: string): Promise<TlsInfo> {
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
        host,
        port: 443,
        servername: host,
        rejectUnauthorized: false,
      },
      () => {
        clearTimeout(timer);
        try {
          const cert = socket.getPeerCertificate();
          if (!cert || Object.keys(cert).length === 0) {
            finish(emptyTlsInfo(socket.getProtocol() ?? null));
            return;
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

async function checkHttpRedirect(domain: string): Promise<{ redirectsToHttps: boolean; statusCode: number | null; location: string | null }> {
  try {
    const r = await fetch(`http://${domain}`, {
      method: 'HEAD',
      redirect: 'manual',
      signal: AbortSignal.timeout(4_000),
      headers: { 'User-Agent': 'ScanoraAI-Security/1.0' },
    });
    const loc = r.headers.get('location');
    const redirectsToHttps =
      r.status >= 300 && r.status < 400 && Boolean(loc && loc.toLowerCase().startsWith('https://'));
    return { redirectsToHttps, statusCode: r.status, location: loc };
  } catch {
    return { redirectsToHttps: false, statusCode: null, location: null };
  }
}

const SECURITY_HEADERS = [
  { key: 'strict-transport-security', label: 'Strict-Transport-Security (HSTS)', weight: 20, purpose: 'Forces HTTPS and prevents protocol downgrade attacks.' },
  { key: 'content-security-policy', label: 'Content-Security-Policy (CSP)', weight: 25, purpose: 'Mitigates XSS and unauthorized script injection.' },
  { key: 'x-frame-options', label: 'X-Frame-Options', weight: 15, purpose: 'Prevents clickjacking via unauthorized iframe embedding.' },
  { key: 'x-content-type-options', label: 'X-Content-Type-Options', weight: 15, purpose: 'Stops MIME-type sniffing exploits.' },
  { key: 'referrer-policy', label: 'Referrer-Policy', weight: 10, purpose: 'Controls how much referrer URL data leaks on outbound links.' },
  { key: 'permissions-policy', label: 'Permissions-Policy', weight: 10, purpose: 'Restricts browser APIs like camera, mic, and geolocation.' },
  { key: 'cross-origin-opener-policy', label: 'Cross-Origin-Opener-Policy (COOP)', weight: 5, purpose: 'Isolates top-level browsing context against Spectre-style leaks.' },
] as const;

export default async function handler(req: Request, res: Response): Promise<void> {
  try {
    const body = (req.body ?? {}) as { domain?: string };
    const domain = sanitizeHost(body.domain ?? '');
    if (!domain) {
      res.status(400).json({ error: 'Please enter a valid domain name (e.g. scanoraai.com).' });
      return;
    }

    const [tlsInfo, httpHeaders, httpRedirect] = await Promise.all([
      inspectTls(domain),
      (async () => {
        try {
          const r = await fetch(`https://${domain}`, {
            method: 'GET',
            redirect: 'follow',
            signal: AbortSignal.timeout(6_000),
            headers: { 'User-Agent': 'ScanoraAI-Security/1.0' },
          });
          const map: Record<string, string> = {};
          r.headers.forEach((v, k) => {
            map[k.toLowerCase()] = v;
          });
          return { reachable: true, statusCode: r.status, headers: map };
        } catch {
          return { reachable: false, statusCode: null, headers: {} as Record<string, string> };
        }
      })(),
      checkHttpRedirect(domain),
    ]);

    const headerChecks = SECURITY_HEADERS.map((h) => {
      const value = httpHeaders.headers[h.key] ?? null;
      return {
        key: h.key,
        label: h.label,
        purpose: h.purpose,
        present: Boolean(value),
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

    let score = headerChecks.reduce((acc, h) => acc + (h.present ? h.weight : 0), 0);
    if (!tlsInfo.available || tlsInfo.selfSigned || !tlsInfo.hostnameMatches || (tlsInfo.daysRemaining ?? 0) <= 0) {
      score = Math.min(score, 35);
    }

    const grade =
      score >= 90 ? 'A+' :
      score >= 80 ? 'A' :
      score >= 65 ? 'B' :
      score >= 50 ? 'C' :
      score >= 30 ? 'D' : 'F';

    res.json({
      domain,
      checkedAt: new Date().toISOString(),
      score,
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
