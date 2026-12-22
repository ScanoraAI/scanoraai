/**
 * GET /api/admin/dashboard
 *
 * Aggregated overview for the /admin index page. One round-trip to the DB
 * yields totals, revenue, recent activity, and a 30-day revenue series.
 *
 * Returns:
 *   {
 *     totals: { users, admins, staff, orders, audits, siteAudits },
 *     orders: { awaiting, inProgress, delivered, refunded, priority },
 *     revenue: { totalCents, currency, last30dCents, byDay: [{ date, cents }] },
 *     recent: {
 *       orders: [{ id, customerEmail, siteUrl, tierName, status, createdAt }],
 *       users:  [{ id, email, name, createdAt }],
 *       audits: [{ id, url, overallScore, scannedAt }],
 *     },
 *     health: { dbConnected, generatedAt }
 *   }
 */
import type { Request, Response } from 'express';
import { sql, eq, desc, gte } from 'drizzle-orm';
import { db, testConnection } from '../../../db/client.js';
import {
  user, orders, auditResults, siteAudits,
} from '../../../db/schema.js';
import { requireAdmin } from '../../../admin-middleware.js';
import { funnelCounts30d } from '../../../analytics-store.js';

interface RevenueRow { date: string; cents: number }

export default async function handler(req: Request, res: Response): Promise<void> {
  const admin = await requireAdmin(req, res);
  if (!admin) return;

  try {
    const dbConnected = await testConnection();
    const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 3600_000);

    const [
      [userTotals],
      [orderTotals],
      [auditTotal],
      [siteAuditTotal],
      [revenueTotals],
      revenueByDay,
      recentOrders,
      recentUsers,
      recentAudits,
    ] = await Promise.all([
      db.select({
        users:  sql<number>`COUNT(*)`,
        admins: sql<number>`SUM(CASE WHEN ${user.isAdmin} = TRUE THEN 1 ELSE 0 END)`,
        staff:  sql<number>`SUM(CASE WHEN ${user.isStaff} = TRUE THEN 1 ELSE 0 END)`,
      }).from(user),

      db.select({
        total:     sql<number>`COUNT(*)`,
        awaiting:  sql<number>`SUM(CASE WHEN ${orders.status} = 'awaiting_credentials' THEN 1 ELSE 0 END)`,
        inProgress:sql<number>`SUM(CASE WHEN ${orders.status} = 'in_progress' THEN 1 ELSE 0 END)`,
        delivered: sql<number>`SUM(CASE WHEN ${orders.status} = 'delivered' THEN 1 ELSE 0 END)`,
        refunded:  sql<number>`SUM(CASE WHEN ${orders.status} = 'refunded' THEN 1 ELSE 0 END)`,
        priority:  sql<number>`SUM(CASE WHEN ${orders.priority} = TRUE THEN 1 ELSE 0 END)`,
      }).from(orders),

      db.select({ n: sql<number>`COUNT(*)` }).from(auditResults),
      db.select({ n: sql<number>`COUNT(*)` }).from(siteAudits),

      db.select({
        totalCents:    sql<number>`SUM(CASE WHEN ${orders.status} <> 'refunded' THEN ${orders.amountPaid} ELSE 0 END)`,
        last30dCents:  sql<number>`SUM(CASE WHEN ${orders.status} <> 'refunded' AND ${orders.createdAt} >= ${thirtyDaysAgo} THEN ${orders.amountPaid} ELSE 0 END)`,
        currency:      sql<string>`MAX(${orders.currency})`,
      }).from(orders),

      // Daily revenue for last 30 days
      db.select({
        date:  sql<string>`DATE(${orders.createdAt})`,
        cents: sql<number>`SUM(CASE WHEN ${orders.status} <> 'refunded' THEN ${orders.amountPaid} ELSE 0 END)`,
      })
        .from(orders)
        .where(gte(orders.createdAt, thirtyDaysAgo))
        .groupBy(sql`DATE(${orders.createdAt})`)
        .orderBy(sql`DATE(${orders.createdAt})`),

      db.select({
        id:            orders.id,
        customerEmail: orders.customerEmail,
        customerName:  orders.customerName,
        siteUrl:       orders.siteUrl,
        tierName:      orders.tierName,
        amountPaid:    orders.amountPaid,
        currency:      orders.currency,
        status:        orders.status,
        priority:      orders.priority,
        createdAt:     orders.createdAt,
      }).from(orders).orderBy(desc(orders.createdAt)).limit(8),

      db.select({
        id:        user.id,
        email:     user.email,
        name:      user.name,
        isAdmin:   user.isAdmin,
        isStaff:   user.isStaff,
        createdAt: user.createdAt,
      }).from(user).orderBy(desc(user.createdAt)).limit(8),

      db.select({
        id:           auditResults.id,
        url:          auditResults.url,
        overallScore: auditResults.overallScore,
        scannedAt:    auditResults.scannedAt,
      }).from(auditResults).orderBy(desc(auditResults.scannedAt)).limit(8),
    ]);

    // Fill missing days with 0 for nicer charts
    const seriesMap = new Map<string, number>();
    (revenueByDay as RevenueRow[]).forEach(r => {
      const day = String(r.date).slice(0, 10);
      seriesMap.set(day, Number(r.cents) || 0);
    });
    const byDay: RevenueRow[] = [];
    for (let i = 29; i >= 0; i--) {
      const d = new Date(Date.now() - i * 86_400_000);
      const key = d.toISOString().slice(0, 10);
      byDay.push({ date: key, cents: seriesMap.get(key) ?? 0 });
    }

    const funnel30d = await funnelCounts30d();
    res.json({
      funnel: { last30d: funnel30d },
      totals: {
        users:      Number(userTotals?.users  ?? 0),
        admins:     Number(userTotals?.admins ?? 0),
        staff:      Number(userTotals?.staff  ?? 0),
        orders:     Number(orderTotals?.total ?? 0),
        audits:     Number(auditTotal?.n      ?? 0),
        siteAudits: Number(siteAuditTotal?.n  ?? 0),
      },
      orders: {
        awaiting:   Number(orderTotals?.awaiting   ?? 0),
        inProgress: Number(orderTotals?.inProgress ?? 0),
        delivered:  Number(orderTotals?.delivered  ?? 0),
        refunded:   Number(orderTotals?.refunded   ?? 0),
        priority:   Number(orderTotals?.priority   ?? 0),
      },
      revenue: {
        totalCents:   Number(revenueTotals?.totalCents   ?? 0),
        last30dCents: Number(revenueTotals?.last30dCents ?? 0),
        currency:     revenueTotals?.currency ?? 'USD',
        byDay,
      },
      recent: {
        orders: recentOrders,
        users:  recentUsers,
        audits: recentAudits,
      },
      health: {
        dbConnected,
        generatedAt: new Date().toISOString(),
      },
    });
  } catch (err) {
    console.error(JSON.stringify({
      event: 'admin.dashboard.error',
      error: err instanceof Error ? err.message : String(err),
    }));
    res.status(500).json({ error: 'Failed to load dashboard.' });
  }
}

void eq; // reserved for future filters
