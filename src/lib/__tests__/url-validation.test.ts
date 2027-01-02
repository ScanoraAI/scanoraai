import { describe, it, expect } from 'vitest';
import { isValidWebUrl } from '../url-validation';

describe('isValidWebUrl', () => {
  describe('valid URLs', () => {
    it('accepts a bare domain and adds https://', () => {
      const r = isValidWebUrl('example.org');
      expect(r.valid).toBe(true);
      expect(r.normalized).toBe('https://example.org');
    });

    it('accepts a fully-qualified https URL', () => {
      const r = isValidWebUrl('https://google.com');
      expect(r.valid).toBe(true);
      expect(r.normalized).toBe('https://google.com');
    });

    it('lower-cases the hostname', () => {
      const r = isValidWebUrl('https://EXAMPLE.org');
      expect(r.valid).toBe(true);
      expect(r.normalized).toBe('https://example.org');
    });

    it('strips a trailing slash on root paths', () => {
      const r = isValidWebUrl('https://example.org/');
      expect(r.valid).toBe(true);
      expect(r.normalized).toBe('https://example.org');
    });

    it('preserves non-root paths and search', () => {
      const r = isValidWebUrl('https://example.org/blog?id=1');
      expect(r.valid).toBe(true);
      expect(r.normalized).toBe('https://example.org/blog?id=1');
    });

    it('accepts the standard ports and rejects every other port', () => {
      // The restriction is the deliberate behaviour: see the docstring and the
      // guard commit 4999f3a. This assertion used to demand the opposite and
      // was stale, not evidence of a regression.
      const implicit = isValidWebUrl('https://example.org');
      expect(implicit.valid).toBe(true);
      expect(implicit.normalized).toBe('https://example.org');

      const explicit443 = isValidWebUrl('https://example.org:443');
      expect(explicit443.valid).toBe(true);
      expect(explicit443.normalized).toBe('https://example.org');

      const explicit80 = isValidWebUrl('http://example.org:80');
      expect(explicit80.valid).toBe(true);
      expect(explicit80.normalized).toBe('http://example.org');

      const other = isValidWebUrl('https://example.org:8443');
      expect(other.valid).toBe(false);
      expect(other.reason).toMatch(/standard web ports/);
    });

    it('accepts subdomains of single dictionary words', () => {
      // SINGLE_WORD_BLOCKLIST only fires when no subdomain is present (parts.length === 2)
      // blog.test.dev has 3 parts so the blocklist does not fire; .dev is a real TLD
      const r = isValidWebUrl('blog.test.dev');
      expect(r.valid).toBe(true);

      const r2 = isValidWebUrl('blog.hello.io');
      expect(r2.valid).toBe(true);
    });

    it('accepts real .dev domains', () => {
      expect(isValidWebUrl('web.dev').valid).toBe(true);
      expect(isValidWebUrl('vite.dev').valid).toBe(true);
      expect(isValidWebUrl('https://web.dev').valid).toBe(true);
    });

    it('accepts ccTLDs and new gTLDs', () => {
      // ccTLDs
      expect(isValidWebUrl('bbc.co.uk').valid).toBe(true);
      expect(isValidWebUrl('google.co.in').valid).toBe(true);
      expect(isValidWebUrl('yahoo.co.jp').valid).toBe(true);
      expect(isValidWebUrl('amazon.com.br').valid).toBe(true);
      expect(isValidWebUrl('spiegel.de').valid).toBe(true);
      expect(isValidWebUrl('lemonde.fr').valid).toBe(true);
      expect(isValidWebUrl('baidu.com.cn').valid).toBe(true);
      // New gTLDs
      expect(isValidWebUrl('myapp.io').valid).toBe(true);
      expect(isValidWebUrl('startup.ai').valid).toBe(true);
      expect(isValidWebUrl('store.app').valid).toBe(true);
      expect(isValidWebUrl('blog.tech').valid).toBe(true);
      expect(isValidWebUrl('news.online').valid).toBe(true);
      expect(isValidWebUrl('shop.store').valid).toBe(true);
    });

    it('keeps http:// when explicitly given', () => {
      const r = isValidWebUrl('http://example.org');
      expect(r.valid).toBe(true);
      expect(r.normalized).toBe('http://example.org');
    });
  });

  describe('rejected URLs', () => {
    it('rejects empty string', () => {
      expect(isValidWebUrl('').valid).toBe(false);
      expect(isValidWebUrl('   ').valid).toBe(false);
    });

    it('rejects sentences (multiple words)', () => {
      const r = isValidWebUrl('this is a sentence');
      expect(r.valid).toBe(false);
      expect(r.reason).toMatch(/doesn't look like a URL/);
    });

    it('rejects pure IPv4 addresses', () => {
      const r = isValidWebUrl('192.168.1.1');
      expect(r.valid).toBe(false);
      expect(r.reason).toMatch(/IP address/);
    });

    it('rejects single-segment hostnames', () => {
      const r = isValidWebUrl('justaword');
      expect(r.valid).toBe(false);
      expect(r.reason).toMatch(/extension/);
    });

    it('rejects localhost variants', () => {
      expect(isValidWebUrl('localhost').valid).toBe(false);
      expect(isValidWebUrl('http://localhost').valid).toBe(false);
      expect(isValidWebUrl('https://app.localhost').valid).toBe(false);
    });

    it('rejects fake / reserved TLDs', () => {
      expect(isValidWebUrl('site.test').valid).toBe(false);
      expect(isValidWebUrl('site.local').valid).toBe(false);
      expect(isValidWebUrl('site.invalid').valid).toBe(false);
      expect(isValidWebUrl('site.example').valid).toBe(false);
      expect(isValidWebUrl('site.dev').valid).toBe(false);
    });

    it('rejects single-word dictionary domains without subdomain', () => {
      expect(isValidWebUrl('hello.com').valid).toBe(false);
      expect(isValidWebUrl('test.com').valid).toBe(false);
      expect(isValidWebUrl('foo.com').valid).toBe(false);
    });

    it('rejects single-character TLDs', () => {
      const r = isValidWebUrl('site.x');
      expect(r.valid).toBe(false);
    });

    it('returns user-friendly reasons (no jargon)', () => {
      const r = isValidWebUrl('192.168.1.1');
      expect(r.reason).not.toMatch(/regex|hostname|RFC/i);
    });
  });
});
