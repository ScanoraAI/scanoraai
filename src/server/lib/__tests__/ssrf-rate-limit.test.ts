import { describe, expect, it } from 'vitest';
import { isValidWebUrl } from '../../../lib/url-validation.js';
import { isPrivateOrReservedIp } from '../ssrf-guard.js';
import { checkRateLimit } from '../rate-limiter.js';

describe('SSRF guard and URL validation', () => {
  it.each([
    '127.0.0.1',
    '10.0.0.1',
    '172.16.5.4',
    '192.168.1.10',
    '169.254.169.254',
    '100.64.0.1',
    '0.0.0.0',
    '::1',
    '::',
    '::ffff:127.0.0.1',
    'fe80::1',
    'fc00::1',
    'fd12:3456::1',
  ])('flags %s as private or reserved IP', (ip) => {
    expect(isPrivateOrReservedIp(ip)).toBe(true);
  });

  it.each(['8.8.8.8', '1.1.1.1', '93.184.216.34', '2606:4700:4700::1111'])(
    'allows public IP %s',
    (ip) => {
      expect(isPrivateOrReservedIp(ip)).toBe(false);
    },
  );

  it.each([
    'http://[::ffff:127.0.0.1]/',
    'http://2130706433/',
    'http://0x7f000001/',
    'https://admin:secret@scanoraai.com',
    'https://scanoraai.com:22',
    'https://scanoraai.com:3306',
    'ftp://scanoraai.com',
  ])('rejects unsafe URL %s', (url) => {
    expect(isValidWebUrl(url).valid).toBe(false);
  });

  it('accepts normal public URLs', () => {
    expect(isValidWebUrl('https://scanoraai.com/pricing?ref=1').valid).toBe(true);
    expect(isValidWebUrl('cloudflare.com').normalized).toBe('https://cloudflare.com');
  });

  it('enforces checkRateLimit in writable temp/memory store', () => {
    const scope = `test-rl-${Date.now()}`;
    expect(checkRateLimit('198.51.100.1', 2, 60_000, scope).allowed).toBe(true);
    expect(checkRateLimit('198.51.100.1', 2, 60_000, scope).allowed).toBe(true);
    expect(checkRateLimit('198.51.100.1', 2, 60_000, scope).allowed).toBe(false);
  });
});
