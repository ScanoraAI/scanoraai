/**
 * Which addresses this server may talk to.
 *
 * Split out of ssrf-guard.ts so the pinned connector can import the address
 * rules without importing the fetch layer that imports it back. One definition
 * of "private or reserved" for every caller: the guard, the pinned request, and
 * the direct TLS probes.
 */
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
