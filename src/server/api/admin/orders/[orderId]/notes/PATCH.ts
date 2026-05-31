/**
 * PATCH /api/admin/orders/:orderId/notes
 * Save internal admin notes on an order.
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

  const { notes } = req.body as { notes: string };
  if (typeof notes !== 'string') { res.status(400).json({ error: 'notes must be a string' }); return; }

  await db!.update(orders)
    .set({ adminNotes: notes.trim() || null, updatedAt: new Date() })
    .where(eq(orders.id, orderId));

  res.json({ success: true });
}
