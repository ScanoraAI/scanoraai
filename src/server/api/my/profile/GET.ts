/**
 * GET /api/my/profile
 *
 * Returns the authenticated user's profile + lightweight account stats
 * (total orders, last order date, membership age). Used by the /profile page.
 */
import type { Request, Response } from 'express';
import { eq, or, desc, sql } from 'drizzle-orm';
import { db } from '../../../db/client.js';
import { user as userTable, orders } from '../../../db/schema.js';
import { requireUser } from '../../../user-session.js';

export default async function handler(req: Request, res: Response): Promise<void> {
  const u = await requireUser(req, res);
  if (!u) return;

  try {
    const rows = await db!.select({
      id:        userTable.id,
      name:      userTable.name,
      email:     userTable.email,
      image:     userTable.image,
      isAdmin:   userTable.isAdmin,
      emailVerified: userTable.emailVerified,
      createdAt: userTable.createdAt,
    })
      .from(userTable)
      .where(eq(userTable.id, u.userId))
      .limit(1);

    if (rows.length === 0) {
      res.status(404).json({ error: 'Account not found.' });
      return;
    }
    const profile = rows[0]!;

    // Lightweight order stats — match by userId OR email (mirrors /api/my/orders)
    const [stats] = await db!.select({
      total:      sql<number>`COUNT(*)`,
      delivered:  sql<number>`SUM(CASE WHEN ${orders.status} = 'delivered' THEN 1 ELSE 0 END)`,
      inProgress: sql<number>`SUM(CASE WHEN ${orders.status} IN ('awaiting_credentials','in_progress') THEN 1 ELSE 0 END)`,
    })
      .from(orders)
      .where(or(eq(orders.userId, u.userId), eq(orders.customerEmail, u.email)));

    const lastOrder = await db!.select({ createdAt: orders.createdAt })
      .from(orders)
      .where(or(eq(orders.userId, u.userId), eq(orders.customerEmail, u.email)))
      .orderBy(desc(orders.createdAt))
      .limit(1);

    res.json({
      profile,
      stats: {
        totalOrders:    Number(stats?.total ?? 0),
        deliveredOrders: Number(stats?.delivered ?? 0),
        activeOrders:   Number(stats?.inProgress ?? 0),
        lastOrderAt:    lastOrder[0]?.createdAt ?? null,
      },
    });
  } catch (err) {
    console.error(JSON.stringify({
      event: 'my.profile.get.error',
      error: err instanceof Error ? err.message : String(err),
    }));
    res.status(500).json({ error: 'Failed to load your profile.' });
  }
}
