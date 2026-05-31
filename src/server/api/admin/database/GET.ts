/**
 * GET /api/admin/database
 *
 * Database health snapshot: per-table row counts, retention status
 * (audits eligible for cleanup), and connection check. Surfaces what
 * /admin/database renders without exposing raw row contents.
 */
import type { Request, Response } from 'express';
import { sql, lt, isNotNull, and } from 'drizzle-orm';
import { db, testConnection } from '../../../db/client.js';
import {
  user, session, account, verification,
  orders, siteCredentials, credentialAuditLog,
  auditResults, siteAudits,
} from '../../../db/schema.js';
import { requireAdmin } from '../../../admin-middleware.js';

interface TableRow {
  name: string;
  count: number;
  description: string;
  category: 'auth' | 'fulfillment' | 'audits';
}

export default async function handler(req: Request, res: Response): Promise<void> {
  const admin = await requireAdmin(req, res);
  if (!admin) return;

  try {
    const dbConnected = await testConnection();
    const now = new Date();

    const [
      [users],
      [sessions],
      [accounts],
      [verifications],
      [ordersN],
      [siteCreds],
      [credAudit],
      [audits],
      [siteAuditsN],
      [expiredAudits],
      [expiringSoonAudits],
      [expiredSiteAudits],
      [expiredSessions],
    ] = await Promise.all([
      db.select({ n: sql<number>`COUNT(*)` }).from(user),
      db.select({ n: sql<number>`COUNT(*)` }).from(session),
      db.select({ n: sql<number>`COUNT(*)` }).from(account),
      db.select({ n: sql<number>`COUNT(*)` }).from(verification),
      db.select({ n: sql<number>`COUNT(*)` }).from(orders),
      db.select({ n: sql<number>`COUNT(*)` }).from(siteCredentials),
      db.select({ n: sql<number>`COUNT(*)` }).from(credentialAuditLog),
      db.select({ n: sql<number>`COUNT(*)` }).from(auditResults),
      db.select({ n: sql<number>`COUNT(*)` }).from(siteAudits),

      // Expired audits (eligible for cleanup)
      db.select({ n: sql<number>`COUNT(*)` })
        .from(auditResults)
        .where(and(isNotNull(auditResults.expiresAt), lt(auditResults.expiresAt, now))),

      // Expiring within 7 days
      db.select({ n: sql<number>`COUNT(*)` })
        .from(auditResults)
        .where(and(
          isNotNull(auditResults.expiresAt),
          lt(auditResults.expiresAt, new Date(now.getTime() + 7 * 86_400_000)),
        )),

      db.select({ n: sql<number>`COUNT(*)` })
        .from(siteAudits)
        .where(and(isNotNull(siteAudits.expiresAt), lt(siteAudits.expiresAt, now))),

      // Expired sessions (BetterAuth doesn't auto-purge)
      db.select({ n: sql<number>`COUNT(*)` })
        .from(session)
        .where(lt(session.expiresAt, now)),
    ]);

    const tables: TableRow[] = [
      { name: 'user',                  count: Number(users?.n        ?? 0), description: 'BetterAuth user accounts',                category: 'auth' },
      { name: 'session',               count: Number(sessions?.n     ?? 0), description: 'Active and expired sessions',             category: 'auth' },
      { name: 'account',               count: Number(accounts?.n     ?? 0), description: 'Auth provider links (email, OAuth)',      category: 'auth' },
      { name: 'verification',          count: Number(verifications?.n?? 0), description: 'Email-verification tokens',               category: 'auth' },
      { name: 'orders',                count: Number(ordersN?.n      ?? 0), description: 'Razorpay rebuild orders',                 category: 'fulfillment' },
      { name: 'site_credentials',      count: Number(siteCreds?.n    ?? 0), description: 'Encrypted hosting/CMS credentials',       category: 'fulfillment' },
      { name: 'credential_audit_log',  count: Number(credAudit?.n    ?? 0), description: 'Immutable credential-view log',           category: 'fulfillment' },
      { name: 'audit_results',         count: Number(audits?.n       ?? 0), description: 'Single-page audit reports',               category: 'audits' },
      { name: 'site_audits',           count: Number(siteAuditsN?.n  ?? 0), description: 'Multi-page site audit aggregates',        category: 'audits' },
    ];

    res.json({
      connected: dbConnected,
      checkedAt: now.toISOString(),
      tables,
      retention: {
        expiredAudits:       Number(expiredAudits?.n      ?? 0),
        expiringSoonAudits:  Number(expiringSoonAudits?.n ?? 0),
        expiredSiteAudits:   Number(expiredSiteAudits?.n  ?? 0),
        expiredSessions:     Number(expiredSessions?.n    ?? 0),
      },
      policy: {
        freeAuditTtlDays: 90,
        paidAuditTtl:    'indefinite (linked to order)',
        sessionTtlDays:  30,
      },
    });
  } catch (err) {
    console.error(JSON.stringify({
      event: 'admin.database.get.error',
      error: err instanceof Error ? err.message : String(err),
    }));
    res.status(500).json({ error: 'Failed to load database stats.' });
  }
}
