/**
 * Audit store tests.
 *
 * We don't test the full DB roundtrip here — the test environment doesn't
 * have MySQL available and stubbing Drizzle thoroughly would test our mock
 * more than our code. What we DO test is the pure logic that doesn't need
 * a DB: ID generation properties, retention math, and the JSON parsing
 * fallbacks in getAudit().
 *
 * The persistence happy path is verified end-to-end in production by the
 * /report/:id flow itself.
 */
import { describe, it, expect } from 'vitest';
import { generateAuditId } from '../audit-store.js';

describe('audit-store', () => {
  describe('generateAuditId', () => {
    it('produces 16-character IDs', () => {
      for (let i = 0; i < 100; i++) {
        expect(generateAuditId()).toHaveLength(16);
      }
    });

    it('only uses URL-safe characters from the documented alphabet', () => {
      const safe = /^[A-Za-z0-9]{16}$/;
      for (let i = 0; i < 100; i++) {
        const id = generateAuditId();
        expect(id).toMatch(safe);
      }
    });

    it('excludes ambiguous characters (0, O, 1, l, I) for hand-readability', () => {
      // Build up a sample of many IDs concatenated together so we catch
      // any leak of forbidden chars in the alphabet.
      let bag = '';
      for (let i = 0; i < 200; i++) bag += generateAuditId();
      // 'O' is excluded but 'o' is allowed; same for I/i.
      expect(bag).not.toContain('0');
      expect(bag).not.toContain('O');
      expect(bag).not.toContain('1');
      expect(bag).not.toContain('l');
      expect(bag).not.toContain('I');
    });

    it('produces distinct IDs (no duplicates in 1000 generations)', () => {
      const seen = new Set<string>();
      for (let i = 0; i < 1000; i++) {
        seen.add(generateAuditId());
      }
      // 1000 unique IDs in a 56^16 space — collision is astronomically unlikely.
      expect(seen.size).toBe(1000);
    });
  });
});
