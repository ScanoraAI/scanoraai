import { describe, it, expect, beforeEach, vi } from 'vitest';

// In-memory fs mock — keyed by absolute path. Replaces all reads/writes the
// audit-history module performs, so tests don't touch the real filesystem.
const fakeFs = new Map<string, string>();

vi.mock('fs', () => {
  const existsSync = vi.fn((p: string) => fakeFs.has(p) || p === '/private/audit-history');
  const readFileSync = vi.fn((p: string) => {
    if (!fakeFs.has(p)) throw new Error('ENOENT');
    return fakeFs.get(p) ?? '';
  });
  const writeFileSync = vi.fn((p: string, data: string) => {
    fakeFs.set(p, data);
  });
  const mkdirSync = vi.fn();
  return {
    default: { existsSync, readFileSync, writeFileSync, mkdirSync },
    existsSync,
    readFileSync,
    writeFileSync,
    mkdirSync,
  };
});

// Import AFTER the mock so the module picks up our fake fs.
import { saveHistory, loadHistory, computeDelta } from '../audit-history';

describe('audit-history', () => {
  beforeEach(() => {
    fakeFs.clear();
  });

  describe('saveHistory + loadHistory', () => {
    it('saves a single entry and returns it from loadHistory', () => {
      saveHistory('https://example.org', 80, '2026-01-01T00:00:00Z');
      const rec = loadHistory('https://example.org');
      expect(rec).not.toBeNull();
      expect(rec!.entries).toHaveLength(1);
      expect(rec!.entries[0]!.score).toBe(80);
    });

    it('appends multiple entries chronologically', () => {
      saveHistory('https://example.org', 70, '2026-01-01T00:00:00Z');
      saveHistory('https://example.org', 75, '2026-01-02T00:00:00Z');
      saveHistory('https://example.org', 80, '2026-01-03T00:00:00Z');
      const rec = loadHistory('https://example.org');
      expect(rec!.entries.map((e) => e.score)).toEqual([70, 75, 80]);
    });

    it('caps history at 20 entries (keeps the most recent)', () => {
      for (let i = 1; i <= 25; i++) {
        saveHistory('https://example.org', i, `2026-01-${String(i).padStart(2, '0')}T00:00:00Z`);
      }
      const rec = loadHistory('https://example.org');
      expect(rec!.entries).toHaveLength(20);
      // First retained entry is the 6th save (25 - 20 + 1).
      expect(rec!.entries[0]!.score).toBe(6);
      expect(rec!.entries[19]!.score).toBe(25);
    });

    it('keys URLs case-insensitively (via lowercased SHA-256)', () => {
      saveHistory('https://Example.ORG', 80, '2026-01-01T00:00:00Z');
      const rec = loadHistory('https://example.org');
      expect(rec).not.toBeNull();
      expect(rec!.entries).toHaveLength(1);
    });

    it('returns null for an unknown URL', () => {
      expect(loadHistory('https://never-saved.org')).toBeNull();
    });
  });

  describe('computeDelta', () => {
    it('returns null when no history exists', () => {
      expect(computeDelta('https://fresh.org', 75)).toBeNull();
    });

    it('reports an improvement (positive delta)', () => {
      saveHistory('https://example.org', 70, '2026-01-01T00:00:00Z');
      const delta = computeDelta('https://example.org', 85);
      expect(delta).not.toBeNull();
      expect(delta!.previousScore).toBe(70);
      expect(delta!.delta).toBe(15);
      expect(delta!.improved).toBe(true);
      expect(delta!.auditCount).toBe(2);
    });

    it('reports a regression (negative delta)', () => {
      saveHistory('https://example.org', 90, '2026-01-01T00:00:00Z');
      const delta = computeDelta('https://example.org', 75);
      expect(delta!.delta).toBe(-15);
      expect(delta!.improved).toBe(false);
    });

    it('reports zero delta as not-improved (strictly > 0)', () => {
      saveHistory('https://example.org', 80, '2026-01-01T00:00:00Z');
      const delta = computeDelta('https://example.org', 80);
      expect(delta!.delta).toBe(0);
      expect(delta!.improved).toBe(false);
    });

    it('uses the most recent saved entry as "previous"', () => {
      saveHistory('https://example.org', 60, '2026-01-01T00:00:00Z');
      saveHistory('https://example.org', 70, '2026-01-02T00:00:00Z');
      saveHistory('https://example.org', 80, '2026-01-03T00:00:00Z');
      const delta = computeDelta('https://example.org', 90);
      // "previous" is the latest saved (80), not the first (60).
      expect(delta!.previousScore).toBe(80);
      expect(delta!.delta).toBe(10);
    });

    it('exposes the full score history (oldest first)', () => {
      saveHistory('https://example.org', 60, '2026-01-01T00:00:00Z');
      saveHistory('https://example.org', 70, '2026-01-02T00:00:00Z');
      const delta = computeDelta('https://example.org', 80);
      expect(delta!.allScores.map((s) => s.score)).toEqual([60, 70]);
    });
  });
});
