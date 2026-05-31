/**
 * PATCH /api/admin/orders/:orderId/priority
 * Toggle priority flag on an order.
 */
import type { Request, Response } from 'express';
import { db } from '../../../../../db/client.js';
import { orders } from '../../../../../db/schema.js';
import { requireAdmin } from '../../../../../admin-middleware.js';
import { eq } from 'drizzle-orm';

export default async function handler(req: Request, res: Response): Promise<void> {
  const admin = await requireAdmin(req, res);
  if (!admin) return;

  const orderId = parseInt(String(req.params['orderId'] ?? ''), 10);
  if (isNaN(orderId)) { res.status(400).json({ error: 'Invalid order ID' }); return; }

  const { priority } = req.body as { priority: boolean };
  if (typeof priority !== 'boolean') { res.status(400).json({ error: 'priority must be boolean' }); return; }

  await db!.update(orders)
    .set({ priority, updatedAt: new Date() })
    .where(eq(orders.id, orderId));

  res.json({ success: true, priority });
}
