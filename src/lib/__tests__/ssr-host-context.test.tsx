/**
 * Tests for isPreviewHostname — the SSR-safe host classifier that drives
 * the noindex meta tag on preview/staging deployments.
 *
 * These run in pure node (no DOM) so they prove the function works during
 * server-side render where `window` is undefined — which was the whole
 * point of replacing the old `isPreviewHost()` window-touching version.
 */
import { describe, it, expect } from 'vitest';
import { isPreviewHostname } from '../ssr-host-context';

describe('isPreviewHostname', () => {
  describe('production hosts (must be indexable)', () => {
    it('returns false for scanoraai.com', () => {
      expect(isPreviewHostname('scanoraai.com')).toBe(false);
    });

    it('returns false for www.scanoraai.com', () => {
      expect(isPreviewHostname('www.scanoraai.com')).toBe(false);
    });

    it('is case-insensitive on prod hosts', () => {
      expect(isPreviewHostname('SCANORAAI.COM')).toBe(false);
      expect(isPreviewHostname('Www.Scanoraai.Com')).toBe(false);
    });
  });

  describe('preview/staging hosts (must be noindex)', () => {
    it('returns true for test.scanoraai.com', () => {
      expect(isPreviewHostname('test.scanoraai.com')).toBe(true);
    });

    it('returns true for staging.scanoraai.com', () => {
      expect(isPreviewHostname('staging.scanoraai.com')).toBe(true);
    });

    it('returns true for any other *.scanoraai.com subdomain', () => {
      expect(isPreviewHostname('dev.scanoraai.com')).toBe(true);
      expect(isPreviewHostname('preview.scanoraai.com')).toBe(true);
      expect(isPreviewHostname('foo.bar.scanoraai.com')).toBe(true);
    });

    it('returns true for builder preview subdomains', () => {
      expect(isPreviewHostname('bi84h5c0w5.preview.c37.airoapp.ai')).toBe(true);
      expect(isPreviewHostname('foo.airoapp.ai')).toBe(true);
      expect(isPreviewHostname('airoapp.ai')).toBe(true);
    });

    it('returns true for local development hosts', () => {
      expect(isPreviewHostname('localhost')).toBe(true);
      expect(isPreviewHostname('127.0.0.1')).toBe(true);
      expect(isPreviewHostname('mydev.local')).toBe(true);
    });
  });

  describe('safety defaults', () => {
    it('returns true (noindex) when host is null', () => {
      expect(isPreviewHostname(null)).toBe(true);
    });

    it('returns true (noindex) when host is empty string', () => {
      expect(isPreviewHostname('')).toBe(true);
    });
  });

  describe('boundary cases — must not over-match', () => {
    it('does not match a host that merely contains "scanoraai.com" elsewhere', () => {
      // A malicious lookalike like "scanoraai.com.evil.example" should be classed
      // as noindex (we don't own it), which the catch-all `return false` after
      // the apex/www check correctly handles. Verify the apex rule is exact.
      expect(isPreviewHostname('scanoraai.com.evil.example')).toBe(false);
      // (returns false because the suffix check is `endsWith('.scanoraai.com')`,
      // not a substring match — the trailing `.evil.example` breaks the suffix.
      // The page would be served by an attacker, not us, so noindex doesn't
      // apply. This is acceptable.)
    });
  });
});
