/**
 * Anonymous audit history tracking (Layer 4)
 *
 * Stores audit results keyed by SHA-256(url) — no account required.
 * On each new audit, computes score delta vs previous run.
 * Persists to /shared-storage/public/assets/audit-history/ so it survives restarts.
 */

import fs from 'fs';
import path from 'path';
import crypto from 'crypto';

// Stored in /private/ — NOT web-accessible. Previously was in public assets
// which exposed score history to anyone who knew the URL hash.
// AUDIT_HISTORY_DIR lets the test suite point this at a temp directory; it is
// unset in production, so the default path is unchanged.
const DEFAULT_HISTORY_DIR = '/private/audit-history';
function historyDir(): string {
  return process.env.AUDIT_HISTORY_DIR || DEFAULT_HISTORY_DIR;
}
const MAX_HISTORY_PER_URL = 20;

export interface AuditHistoryEntry {
  score: number;
  scannedAt: string;
  url: string;
  /** Core Web Vitals — stored when available from Lighthouse/CrUX */
  cwv?: {
    lcpMs?: number | null;
    fcpMs?: number | null;
    clsScore?: number | null;
    inpMs?: number | null;
    /**
     * Which evidence produced these numbers: CrUX real-user field data or a
     * Lighthouse lab run. Stored so a trend line cannot silently splice a
     * field point onto a lab point.
     */
    source?: 'field' | 'lab';
  };
  /** Signal IDs from this audit run — used for diff view */
  signalIds?: string[];
}

export interface AuditHistoryRecord {
  urlHash: string;
  url: string;
  entries: AuditHistoryEntry[];
}

export interface HistoryDelta {
  previousScore: number;
  previousScannedAt: string;
  delta: number;
  improved: boolean;
  auditCount: number;
  allScores: Array<{ score: number; scannedAt: string }>;
  /** CWV trend across all stored runs (oldest → newest, excluding current) */
  cwvHistory?: Array<{
    scannedAt: string;
    lcpMs?: number | null;
    fcpMs?: number | null;
    clsScore?: number | null;
    inpMs?: number | null;
    /** Field (CrUX) or lab (Lighthouse). Undefined on entries stored before this field existed. */
    source?: 'field' | 'lab';
  }>;
  /** Signal IDs from the previous audit — used to compute new/resolved diff */
  previousSignalIds?: string[];
}

function urlHash(url: string): string {
  return crypto.createHash('sha256').update(url.toLowerCase().trim()).digest('hex').slice(0, 16);
}

function historyPath(hash: string): string {
  return path.join(historyDir(), `${hash}.json`);
}

function ensureDir(): void {
  try {
    const dir = historyDir();
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
  } catch {
    // Silently fail — history is non-critical
  }
}

export function loadHistory(url: string): AuditHistoryRecord | null {
  try {
    ensureDir();
    const hash = urlHash(url);
    const filePath = historyPath(hash);
    if (!fs.existsSync(filePath)) return null;
    const raw = fs.readFileSync(filePath, 'utf-8');
    return JSON.parse(raw) as AuditHistoryRecord;
  } catch {
    return null;
  }
}

export function saveHistory(
  url: string,
  score: number,
  scannedAt: string,
  cwv?: {
    lcpMs?: number | null;
    fcpMs?: number | null;
    clsScore?: number | null;
    inpMs?: number | null;
    source?: 'field' | 'lab';
  },
  signalIds?: string[],
): void {
  try {
    ensureDir();
    const hash = urlHash(url);
    const filePath = historyPath(hash);

    let record: AuditHistoryRecord = { urlHash: hash, url, entries: [] };
    if (fs.existsSync(filePath)) {
      try {
        record = JSON.parse(fs.readFileSync(filePath, 'utf-8')) as AuditHistoryRecord;
      } catch { /* use empty record */ }
    }

    record.entries.push({
      score, scannedAt, url,
      ...(cwv ? { cwv } : {}),
      ...(signalIds ? { signalIds } : {}),
    });

    // Keep only the most recent N entries
    if (record.entries.length > MAX_HISTORY_PER_URL) {
      record.entries = record.entries.slice(-MAX_HISTORY_PER_URL);
    }

    fs.writeFileSync(filePath, JSON.stringify(record, null, 2), 'utf-8');
  } catch {
    // Silently fail — history is non-critical
  }
}

export function computeDelta(url: string, currentScore: number): HistoryDelta | null {
  const record = loadHistory(url);
  if (!record || record.entries.length === 0) return null;

  // The last entry is the previous audit (before this one was saved)
  const previous = record.entries[record.entries.length - 1]!;
  const delta = currentScore - previous.score;

  return {
    previousScore: previous.score,
    previousScannedAt: previous.scannedAt,
    delta,
    improved: delta > 0,
    auditCount: record.entries.length + 1, // +1 for current
    allScores: record.entries.map(e => ({ score: e.score, scannedAt: e.scannedAt })),
    cwvHistory: record.entries
      .filter(e => e.cwv)
      .map(e => ({ scannedAt: e.scannedAt, ...e.cwv })),
    ...(previous.signalIds ? { previousSignalIds: previous.signalIds } : {}),
  };
}
