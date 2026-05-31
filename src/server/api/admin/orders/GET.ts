/**
 * GET /api/admin/orders
 * Returns all orders for the admin panel. Requires authenticated admin session.
 */
import type { Request, Response } from 'express';
import { db } from '../../../db/client.js';
import { orders, siteCredentials } from '../../../db/schema.js';
import { requireAdmin } from '../../../admin-middleware.js';

export default async function handler(req: Request, res: Response): Promise<void> {
  const adminCheck = await requireAdmin(req, res);
  if (!adminCheck) return;

  const allOrders = await db!.select().from(orders).orderBy(orders.createdAt);

  // Attach credential status per order
  const credRows = await db!.select({
    orderId: siteCredentials.orderId,
    submittedAt: siteCredentials.submittedAt,
    expiresAt: siteCredentials.expiresAt,
  }).from(siteCredentials);

  const credMap = new Map(credRows.map(r => [r.orderId, r]));

  const result = allOrders.map(o => {
    const cred = credMap.get(o.id);
    const now = new Date();
    let credentialStatus: 'pending' | 'received' | 'expired' = 'pending';
    if (cred) {
      credentialStatus = cred.expiresAt && cred.expiresAt < now ? 'expired' : 'received';
    }
    return { ...o, credentialStatus };
  });

  res.json({ orders: result });
}
