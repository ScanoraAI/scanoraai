/**
 * site-audit-store.ts — Persistence layer for multi-page site audits.
 *
 * Mirrors the design of audit-store.ts:
 *   - saveSiteAudit()       — write a completed site audit to DB
 *   - getSiteAudit()        — read by ID for /site-audit/:id
 *   - generateSiteAuditId() — short URL-safe IDs
 *   - ensureSiteAuditsTable() — defensive auto-create
 *
 * Errors are swallowed and logged. Persistence failure must NEVER break
 * a successful audit — the user already saw their report.
 */

import { randomBytes } from 'node:crypto';
import { sql } from 'drizzle-orm';
import { eq } from 'drizzle-orm';
import { db } from './db/client.js';
import { siteAudits } from './db/schema.js';
import type { SiteAggregate } from '../lib/site-aggregate.js';
import type { CrawlResult } from '../lib/site-crawler.js';

// ─── ID generation ────────────────────────────────────────────────────────────

const ID_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789';

export function generateSiteAuditId(): string {
  const bytes = randomBytes(16);
  let id = '';
  for (let i = 0; i < 16; i++) {
    id += ID_ALPHABET[bytes[i]! % ID_ALPHABET.length];
  }
  return id;
}

// ─── Defensive table creation ─────────────────────────────────────────────────

let _tableEnsured = false;

async function ensureSiteAuditsTable(): Promise<void> {
  if (_tableEnsured) return;
  try {
    await db.execute(sql.raw(`
      CREATE TABLE IF NOT EXISTS \`site_audits\` (
        \`id\`                varchar(24)  NOT NULL,
        \`root_url\`          varchar(512) NOT NULL,
        \`user_id\`           varchar(36)  NULL,
        \`page_audit_ids\`    longtext     NOT NULL,
        \`aggregate_json\`    longtext     NOT NULL,
        \`crawl_result_json\` longtext     NULL,
        \`pages_audited\`     int          NOT NULL,
        \`scanned_at\`        timestamp    NOT NULL,
        \`expires_at\`        timestamp    NULL,
        \`created_at\`        timestamp    NOT NULL DEFAULT CURRENT_TIMESTAMP,
        PRIMARY KEY (\`id\`)
      )
    `));
    for (const ix of [
      `CREATE INDEX \`site_audits_root_url_idx\` ON \`site_audits\` (\`root_url\`)`,
      `CREATE INDEX \`site_audits_user_id_idx\` ON \`site_audits\` (\`user_id\`)`,
      `CREATE INDEX \`site_audits_expires_at_idx\` ON \`site_audits\` (\`expires_at\`)`,
    ]) {
      try { await db.execute(sql.raw(ix)); }
      catch { /* duplicate index — fine */ }
    }
    _tableEnsured = true;
  } catch (err) {
    console.warn('[site-audit-store] ensureSiteAuditsTable failed:', err instanceof Error ? err.message : err);
  }
}

// ─── Public API ───────────────────────────────────────────────────────────────

const FREE_SCAN_RETENTION_MS = 90 * 24 * 60 * 60 * 1000;

export interface SaveSiteAuditInput {
  id: string;
  rootUrl: string;
  userId?: string | null;
  pageAuditIds: Array<string | null>;
  aggregate: SiteAggregate;
  pagesAudited: number;
  crawlResult?: CrawlResult;
  isPaid?: boolean;
}

export async function saveSiteAudit(input: SaveSiteAuditInput): Promise<boolean> {
  try {
    await ensureSiteAuditsTable();

    const expiresAt = input.isPaid
      ? null
      : new Date(Date.now() + FREE_SCAN_RETENTION_MS);

    await db.insert(siteAudits).values({
      id: input.id,
      rootUrl: input.rootUrl.slice(0, 512),
      userId: input.userId ?? null,
      pageAuditIds: JSON.stringify(input.pageAuditIds),
      aggregateJson: JSON.stringify(input.aggregate),
      crawlResultJson: input.crawlResult ? JSON.stringify(input.crawlResult) : null,
      pagesAudited: input.pagesAudited,
      scannedAt: new Date(input.aggregate.aggregatedAt),
      expiresAt,
    });

    return true;
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    if (msg.includes('ER_DUP_ENTRY') || msg.includes('Duplicate entry')) return true;
    console.warn('[site-audit-store] saveSiteAudit failed:', msg);
    return false;
  }
}

export interface SiteAuditRecord {
  id: string;
  rootUrl: string;
  userId: string | null;
  pageAuditIds: Array<string | null>;
  aggregate: SiteAggregate;
  crawlResult: CrawlResult | null;
  pagesAudited: number;
  scannedAt: string;
  expiresAt: string | null;
  createdAt: string;
}

export async function getSiteAudit(id: string): Promise<SiteAuditRecord | null> {
  if (!id || typeof id !== 'string' || id.length > 24) return null;
  try {
    await ensureSiteAuditsTable();
    const rows = await db.select().from(siteAudits).where(eq(siteAudits.id, id)).limit(1);
    const row = rows[0];
    if (!row) return null;

    if (row.expiresAt && row.expiresAt.getTime() < Date.now()) return null;

    let aggregate: SiteAggregate;
    let crawlResult: CrawlResult | null = null;
    let pageAuditIds: Array<string | null> = [];
    try { aggregate = JSON.parse(row.aggregateJson) as SiteAggregate; }
    catch { return null; }
    try { pageAuditIds = JSON.parse(row.pageAuditIds) as Array<string | null>; } catch { /* ok */ }
    try { crawlResult = row.crawlResultJson ? JSON.parse(row.crawlResultJson) as CrawlResult : null; } catch { /* ok */ }

    return {
      id: row.id,
      rootUrl: row.rootUrl,
      userId: row.userId,
      pageAuditIds,
      aggregate,
      crawlResult,
      pagesAudited: row.pagesAudited,
      scannedAt: row.scannedAt.toISOString(),
      expiresAt: row.expiresAt ? row.expiresAt.toISOString() : null,
      createdAt: row.createdAt.toISOString(),
    };
  } catch (err) {
    console.warn('[site-audit-store] getSiteAudit failed:', err instanceof Error ? err.message : err);
    return null;
  }
}
