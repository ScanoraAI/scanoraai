/**
 * Server-side SSRF protection for outbound probes and fetches.
 *
 * Validates that a target hostname does not resolve to loopback, private,
 * link-local, CGNAT, or reserved IPv4/IPv6 ranges, and follows HTTP redirects
 * manually while re-validating every redirect hop.
 */
import dns from 'node:dns/promises';
import net from 'node:net';

export class SsrfError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'SsrfError';
  }
}

function ipv4ToInt(ip: string): number | null {
  const parts = ip.split('.');
  if (parts.length !== 4) return null;
  let out = 0;
  for (const part of parts) {
    if (!/^\d{1,3}$/.test(part)) return null;
    const n = Number(part);
    if (n < 0 || n > 255) return null;
    out = (out << 8) | n;
  }
  return out >>> 0;
}

export function isPrivateOrReservedIp(ip: string): boolean {
  const clean = ip.trim().toLowerCase().replace(/^\[|\]$/g, '');
  const version = net.isIP(clean);
  if (version === 0) return true;

  if (version === 4) {
    const n = ipv4ToInt(clean);
    if (n === null) return true;
    const o1 = (n >>> 24) & 0xff;
    const o2 = (n >>> 16) & 0xff;
    if (o1 === 0) return true; // 0.0.0.0/8
    if (o1 === 10) return true; // 10.0.0.0/8
    if (o1 === 100 && o2 >= 64 && o2 <= 127) return true; // 100.64.0.0/10 CGNAT
    if (o1 === 127) return true; // 127.0.0.0/8 loopback
    if (o1 === 169 && o2 === 254) return true; // 169.254.0.0/16 link-local / metadata
    if (o1 === 172 && o2 >= 16 && o2 <= 31) return true; // 172.16.0.0/12
    if (o1 === 192 && o2 === 0 && ((n >>> 8) & 0xff) === 0) return true; // 192.0.0.0/24
    if (o1 === 192 && o2 === 168) return true; // 192.168.0.0/16
    if (o1 === 198 && (o2 === 18 || o2 === 19)) return true; // 198.18.0.0/15
    if (o1 >= 224) return true; // multicast + reserved
    return false;
  }

  // IPv6
  if (clean === '::' || clean === '::1') return true;
  if (clean.startsWith('::ffff:')) {
    const v4Part = clean.slice(7);
    if (net.isIP(v4Part) === 4) return isPrivateOrReservedIp(v4Part);
    return true;
  }
  if (clean.startsWith('fc') || clean.startsWith('fd')) return true; // ULA fc00::/7
  if (clean.startsWith('fe8') || clean.startsWith('fe9') || clean.startsWith('fea') || clean.startsWith('feb')) {
    return true; // link-local fe80::/10
  }
  if (clean.startsWith('ff')) return true; // multicast
  return false;
}

export async function assertPublicHostname(hostname: string): Promise<void> {
  const cleanHost = hostname.trim().toLowerCase().replace(/^\[|\]$/g, '');
  if (!cleanHost || cleanHost === 'localhost' || cleanHost.endsWith('.localhost')) {
    throw new SsrfError('Localhost targets are not allowed.');
  }
  if (net.isIP(cleanHost) !== 0) {
    if (isPrivateOrReservedIp(cleanHost)) {
      throw new SsrfError('Private or reserved IP targets are not allowed.');
    }
    return;
  }

  let records: Array<{ address: string }>;
  try {
    records = await dns.lookup(cleanHost, { all: true });
  } catch {
    throw new SsrfError(`Could not resolve public IP for host: ${cleanHost}`);
  }

  if (!records || records.length === 0) {
    throw new SsrfError(`No DNS records found for host: ${cleanHost}`);
  }

  for (const rec of records) {
    if (isPrivateOrReservedIp(rec.address)) {
      throw new SsrfError('Target resolves to a private or reserved IP address.');
    }
  }
}

export async function safeFetch(
  url: string,
  init: RequestInit & { maxRedirects?: number } = {},
): Promise<Response> {
  const { maxRedirects = 5, redirect: _ignoredRedirect, ...restInit } = init;
  let currentUrl = url;

  for (let hop = 0; hop <= maxRedirects; hop++) {
    let parsed: URL;
    try {
      parsed = new URL(currentUrl);
    } catch {
      throw new SsrfError('Invalid target URL.');
    }
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
      throw new SsrfError('Unsupported URL protocol.');
    }
    if (parsed.username || parsed.password) {
      throw new SsrfError('Credentials in URL are not allowed.');
    }
    if (parsed.port && parsed.port !== '80' && parsed.port !== '443') {
      throw new SsrfError('Non-standard HTTP/HTTPS ports are not allowed.');
    }

    await assertPublicHostname(parsed.hostname);

    const res = await fetch(currentUrl, {
      ...restInit,
      redirect: 'manual',
    });

    if (res.status >= 300 && res.status < 400) {
      const location = res.headers.get('location');
      if (!location || hop >= maxRedirects) {
        return res;
      }
      // Cancel unread redirect body to avoid socket leaks
      void res.body?.cancel().catch(() => undefined);
      currentUrl = new URL(location, currentUrl).toString();
      continue;
    }

    return res;
  }

  throw new SsrfError('Too many redirects.');
}
