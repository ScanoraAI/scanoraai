/**
 * Audit result persistence layer.
 *
 * Wraps the audit_results table with:
 *   - saveAudit()   — write a completed audit to DB (called from the job runner)
 *   - getAudit()    — read by ID for /api/report/:id
 *   - generateAuditId() — short URL-safe IDs (NOT job IDs — those stay UUID)
 *   - ensureAuditResultsTable() — defensive auto-create on first use, so a
 *     deployment without the 0003 migration applied still works
 *
 * Design choices:
 *   - IDs are 16-char URL-safe base62 (no dashes, no underscores, never
 *     confused with job IDs). Generated from crypto.randomBytes for
 *     unforgeable uniqueness.
 *   - Retention: 90 days for free scans, NULL (indefinite) for paid scans
 *     linked to an order. Computed at save time and stored as expires_at.
 *   - Errors are swallowed and logged. Persistence failure must NEVER
 *     break a successful audit — the user already saw their report. We
 *     just lose the shareable link.
 */

import { randomBytes } from 'node:crypto';
import { sql } from 'drizzle-orm';
import { eq } from 'drizzle-orm';
import { db } from './db/client.js';
import { auditResults } from './db/schema.js';

// ─── ID generation ────────────────────────────────────────────────────────────

const ID_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789';
// 56 chars × 16 positions = 56^16 ≈ 5.6×10^27 possible IDs. Collision-free
// in practice. Excludes 0/O/1/l/I to stay readable when copied by hand.

export function generateAuditId(): string {
  const bytes = randomBytes(16);
  let id = '';
  for (let i = 0; i < 16; i++) {
    id += ID_ALPHABET[bytes[i]! % ID_ALPHABET.length];
  }
  return id;
}

// ─── Defensive table creation ─────────────────────────────────────────────────

let _tableEnsured = false;

/**
 * Run a CREATE TABLE IF NOT EXISTS the first time we touch this table.
 * Idempotent — MySQL will no-op if the table already exists from the
 * 0003 migration. This means the feature works even on environments
 * where the migration hasn't been manually applied yet.
 */
async function ensureAuditResultsTable(): Promise<void> {
  if (_tableEnsured) return;
  try {
    await db.execute(sql.raw(`
      CREATE TABLE IF NOT EXISTS \`audit_results\` (
        \`id\`            varchar(24)  NOT NULL,
        \`url\`           varchar(512) NOT NULL,
        \`user_id\`       varchar(36)  NULL,
        \`report_json\`   longtext     NOT NULL,
        \`raw_psi_json\`  longtext     NULL,
        \`overall_score\` int          NULL,
        \`scanned_at\`    timestamp    NOT NULL,
        \`expires_at\`    timestamp    NULL,
        \`created_at\`    timestamp    NOT NULL DEFAULT CURRENT_TIMESTAMP,
        PRIMARY KEY (\`id\`)
      )
    `));
    // Indexes are created separately so a partial failure on indexes
    // doesn't block the table itself. Each is idempotent via IF NOT EXISTS
    // pattern in MySQL — but MySQL's CREATE INDEX doesn't support that
    // directly, so we swallow "already exists" errors instead.
    for (const ix of [
      `CREATE INDEX \`audit_results_user_id_idx\` ON \`audit_results\` (\`user_id\`)`,
      `CREATE INDEX \`audit_results_expires_at_idx\` ON \`audit_results\` (\`expires_at\`)`,
      `CREATE INDEX \`audit_results_url_idx\` ON \`audit_results\` (\`url\`)`,
    ]) {
      try { await db.execute(sql.raw(ix)); }
      catch { /* duplicate index — fine */ }
    }
    _tableEnsured = true;
  } catch (err) {
    // Don't lock _tableEnsured = true on failure — we want to retry next call.
    console.warn('[audit-store] ensureAuditResultsTable failed:', err instanceof Error ? err.message : err);
  }
}

// ─── Public API ───────────────────────────────────────────────────────────────

const FREE_SCAN_RETENTION_MS = 90 * 24 * 60 * 60 * 1000; // 90 days

export interface SaveAuditInput {
  /** Pre-generated ID (so the caller can include it in the report itself). */
  id: string;
  url: string;
  /** Logged-in user, if any. */
  userId?: string | null;
  /** The full AuditReport object. */
  report: unknown;
  /** Raw PSI response (may be null when Lighthouse was unavailable). */
  rawPsiResponse?: unknown;
  /** Overall score, denormalized for fast queries. */
  overallScore?: number | null;
  /** ISO timestamp when the audit completed. */
  scannedAt: string;
  /** True if this audit is tied to a paid order — never expires. */
  isPaid?: boolean;
}

/**
 * Persist a completed audit. Returns true on success, false on failure.
 * Failure is non-fatal — the caller should already have the in-memory
 * job result available; persistence is purely for shareable links.
 */
export async function saveAudit(input: SaveAuditInput): Promise<boolean> {
  try {
    await ensureAuditResultsTable();

    const expiresAt = input.isPaid
      ? null
      : new Date(Date.now() + FREE_SCAN_RETENTION_MS);

    await db.insert(auditResults).values({
      id: input.id,
      url: input.url.slice(0, 512),
      userId: input.userId ?? null,
      reportJson: JSON.stringify(input.report),
      rawPsiJson: input.rawPsiResponse != null ? JSON.stringify(input.rawPsiResponse) : null,
      overallScore: input.overallScore ?? null,
      scannedAt: new Date(input.scannedAt),
      expiresAt,
    });

    return true;
  } catch (err) {
    // ER_DUP_ENTRY is fine — caller may have retried with the same ID.
    const msg = err instanceof Error ? err.message : String(err);
    if (msg.includes('ER_DUP_ENTRY') || msg.includes('Duplicate entry')) {
      return true;
    }
    console.warn('[audit-store] saveAudit failed:', msg);
    return false;
  }
}

export interface AuditRecord {
  id: string;
  url: string;
  userId: string | null;
  report: unknown;
  rawPsiResponse: unknown;
  overallScore: number | null;
  scannedAt: string;
  expiresAt: string | null;
  createdAt: string;
}

/**
 * Look up a saved audit by ID. Returns null if not found or expired.
 * Expired rows are NOT auto-deleted here — that's the cleanup job's
 * problem. We just refuse to serve them.
 */
export async function getAudit(id: string): Promise<AuditRecord | null> {
  if (!id || typeof id !== 'string' || id.length > 24) return null;
  try {
    await ensureAuditResultsTable();
    const rows = await db.select().from(auditResults).where(eq(auditResults.id, id)).limit(1);
    const row = rows[0];
    if (!row) return null;

    // Refuse to serve expired audits even if cleanup hasn't deleted them yet.
    if (row.expiresAt && row.expiresAt.getTime() < Date.now()) {
      return null;
    }

    let report: unknown = null;
    let rawPsi: unknown = null;
    try { report = JSON.parse(row.reportJson); } catch { report = null; }
    try { rawPsi = row.rawPsiJson ? JSON.parse(row.rawPsiJson) : null; } catch { rawPsi = null; }

    return {
      id: row.id,
      url: row.url,
      userId: row.userId,
      report,
      rawPsiResponse: rawPsi,
      overallScore: row.overallScore,
      scannedAt: row.scannedAt.toISOString(),
      expiresAt: row.expiresAt ? row.expiresAt.toISOString() : null,
      createdAt: row.createdAt.toISOString(),
    };
  } catch (err) {
    console.warn('[audit-store] getAudit failed:', err instanceof Error ? err.message : err);
    return null;
  }
}

// ─── Raw-payload retention (30 days) ─────────────────────────────────────────

/**
 * How long the unedited provider payload (raw_psi_json) is kept.
 * The report row itself lives for the 90-day shareable-link window; the raw
 * payload only exists for verification and debugging, and /privacy promises
 * it is deleted within 30 days. Before this job existed the payload was only
 * deleted when the row expired at 90 days, so the published promise and the
 * code disagreed. This is the code catching up to the promise.
 */
const RAW_PAYLOAD_RETENTION_DAYS = 30;

/**
 * Blank raw provider payloads older than RAW_PAYLOAD_RETENTION_DAYS.
 * Leaves the row, its report_json, score and expiry untouched, so shareable
 * report links keep working for the full 90 days.
 * Returns the number of rows scrubbed.
 */
export async function scrubRawPayloads(): Promise<number> {
  try {
    await ensureAuditResultsTable();
    const result = await db.execute(
      sql`UPDATE audit_results
          SET raw_psi_json = NULL
          WHERE raw_psi_json IS NOT NULL
            AND created_at < (NOW() - INTERVAL ${sql.raw(String(RAW_PAYLOAD_RETENTION_DAYS))} DAY)`,
    );
    const header = (result as unknown as Array<{ affectedRows?: number }>)[0];
    return header?.affectedRows ?? 0;
  } catch (err) {
    console.warn('[audit-store] scrubRawPayloads failed:', err instanceof Error ? err.message : err);
    return 0;
  }
}

/**
 * Delete expired audits. Call from a cron or admin endpoint.
 * Returns the number of rows deleted.
 */
export async function cleanupExpiredAudits(): Promise<number> {
  try {
    await ensureAuditResultsTable();
    const result = await db.execute(
      sql`DELETE FROM audit_results WHERE expires_at IS NOT NULL AND expires_at < NOW()`,
    );
    // mysql2 returns [ResultSetHeader, undefined]; affectedRows lives there.
    const header = (result as unknown as Array<{ affectedRows?: number }>)[0];
    return header?.affectedRows ?? 0;
  } catch (err) {
    console.warn('[audit-store] cleanupExpiredAudits failed:', err instanceof Error ? err.message : err);
    return 0;
  }
}
