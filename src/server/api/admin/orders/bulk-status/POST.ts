/**
 * POST /api/admin/orders/bulk-status
 * Update status on multiple orders at once.
 */
import type { Request, Response } from 'express';
import { db } from '../../../../db/client.js';
import { orders, ORDER_STATUSES } from '../../../../db/schema.js';
import { requireAdmin } from '../../../../admin-middleware.js';
import { sendEmail } from '../../../../email.js';
import { inArray } from 'drizzle-orm';

export default async function handler(req: Request, res: Response): Promise<void> {
  const admin = await requireAdmin(req, res);
  if (!admin) return;

  const { orderIds, status } = req.body as { orderIds: number[]; status: string };

  if (!Array.isArray(orderIds) || orderIds.length === 0) {
    res.status(400).json({ error: 'orderIds must be a non-empty array' }); return;
  }
  if (!ORDER_STATUSES.includes(status as typeof ORDER_STATUSES[number])) {
    res.status(400).json({ error: `Invalid status` }); return;
  }

  const updateData: Record<string, unknown> = { status, updatedAt: new Date() };
  if (status === 'delivered') updateData['deliveredAt'] = new Date();

  await db!.update(orders).set(updateData).where(inArray(orders.id, orderIds));

  // Send delivery emails if needed
  if (status === 'delivered') {
    const affected = await db!.select().from(orders).where(inArray(orders.id, orderIds));
    for (const order of affected) {
      if (!order.customerEmail) continue;
      try {
        await sendEmail({
          to: order.customerEmail,
          subject: `Order #${order.id}: your rebuilt site is ready`,
          html: `<!DOCTYPE html><html><head><meta charset="utf-8"><style>
body{font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif;background:#0f0f1a;color:#e2e8f0;margin:0;padding:0}
.container{max-width:600px;margin:0 auto;padding:32px 24px}
.header{background:linear-gradient(135deg,#6366f1,#a763f1);border-radius:12px;padding:32px;margin-bottom:24px;text-align:center}
.header h1{margin:0 0 8px;font-size:26px;color:#fff}
.card{background:#1a1a2e;border:1px solid #2d2d4e;border-radius:10px;padding:24px;margin-bottom:16px}
.cta{background:#6366f1;color:#fff;text-decoration:none;padding:14px 28px;border-radius:8px;display:inline-block;font-weight:700}
.footer{margin-top:32px;font-size:12px;color:#64748b;text-align:center}
</style></head><body><div class="container">
<div class="header"><h1>🎉 Your site rebuild is complete!</h1><p>ScanoraAI has finished working on your website</p></div>
<div class="card">
<p style="margin:0 0 12px">Hi ${order.customerName ?? 'there'},</p>
<p style="margin:0 0 12px">Great news — we've completed the rebuild of <strong>${order.siteUrl}</strong>.</p>
<p style="margin:0;color:#94a3b8">If you have any questions or need adjustments, just reply to this email.</p>
</div>
<div style="text-align:center;margin:24px 0"><a href="https://scanoraai.com" class="cta">Visit ScanoraAI →</a></div>
<div class="footer">ScanoraAI · <a href="https://scanoraai.com" style="color:#6366f1">scanoraai.com</a></div>
</div></body></html>`,
          text: `Hi ${order.customerName ?? 'there'},\n\nYour site rebuild for ${order.siteUrl} is complete!\n\n— The ScanoraAI Team`,
          replyTo: 'admin@scanoraai.com',
        });
      } catch (err) {
        console.error(JSON.stringify({ event: 'bulk.delivery.email.error', orderId: order.id, error: String(err) }));
      }
    }
  }

  res.json({ success: true, updated: orderIds.length });
}
