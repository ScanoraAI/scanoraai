/**
 * PATCH /api/admin/orders/:orderId/status
 * Updates order status. Requires admin session.
 * If status = 'delivered', emails the customer.
 */
import type { Request, Response } from 'express';
import { db } from '../../../../../db/client.js';
import { orders, ORDER_STATUSES } from '../../../../../db/schema.js';
import { requireAdmin } from '../../../../../admin-middleware.js';
import { sendEmail } from '../../../../../email.js';
import { eq } from 'drizzle-orm';

export default async function handler(req: Request, res: Response): Promise<void> {
  const adminCheck = await requireAdmin(req, res);
  if (!adminCheck) return;

  const orderId = parseInt(String(req.params['orderId'] ?? ''), 10);
  if (isNaN(orderId)) { res.status(400).json({ error: 'Invalid order ID' }); return; }

  const { status } = req.body as { status: string };
  if (!ORDER_STATUSES.includes(status as typeof ORDER_STATUSES[number])) {
    res.status(400).json({ error: `Invalid status. Must be one of: ${ORDER_STATUSES.join(', ')}` });
    return;
  }

  const orderRows = await db!.select().from(orders).where(eq(orders.id, orderId)).limit(1);
  if (orderRows.length === 0) { res.status(404).json({ error: 'Order not found' }); return; }
  const order = orderRows[0]!;

  const updateData: Record<string, unknown> = { status, updatedAt: new Date() };
  if (status === 'delivered') updateData['deliveredAt'] = new Date();

  await db!.update(orders).set(updateData).where(eq(orders.id, orderId));

  // Email customer when work begins
  if (status === 'in_progress' && order.status !== 'in_progress' && order.customerEmail) {
    try {
      await sendEmail({
        to: order.customerEmail,
        subject: `Order #${order.id}: rebuild started for ${order.siteUrl}`,
        html: `<!DOCTYPE html><html><head><meta charset="utf-8"><style>
body{font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif;background:#0f0f1a;color:#e2e8f0;margin:0;padding:0}
.container{max-width:600px;margin:0 auto;padding:32px 24px}
.header{background:linear-gradient(135deg,#6366f1,#a763f1);border-radius:12px;padding:28px;margin-bottom:24px;text-align:center}
.header h1{margin:0 0 6px;font-size:22px;color:#fff}
.header p{margin:0;color:rgba(255,255,255,0.85);font-size:14px}
.card{background:#1a1a2e;border:1px solid #2d2d4e;border-radius:10px;padding:22px;margin-bottom:16px}
.cta{background:#6366f1;color:#fff;text-decoration:none;padding:12px 24px;border-radius:8px;display:inline-block;font-weight:600;font-size:14px}
.footer{margin-top:28px;font-size:12px;color:#64748b;text-align:center}
</style></head><body><div class="container">
<div class="header"><h1>Work has begun on your site</h1><p>Work has started rebuilding ${order.siteUrl}</p></div>
<div class="card">
<p style="margin:0 0 10px">Hi ${order.customerName ?? 'there'},</p>
<p style="margin:0 0 10px">We've received your credentials and started the rebuild. Most projects complete within 3–5 business days.</p>
<p style="margin:0;color:#94a3b8">You'll get another email the moment your site is ready. Track progress anytime in your customer portal.</p>
</div>
<div style="text-align:center;margin:24px 0"><a href="https://scanoraai.com/my-orders" class="cta">View My Orders →</a></div>
<div class="footer">ScanoraAI · Questions? Reply to this email.</div>
</div></body></html>`,
        text: `Hi ${order.customerName ?? 'there'},\n\nWe've received your credentials and started the rebuild of ${order.siteUrl}.\n\nMost projects complete in 3-5 business days. We'll email you when it's ready.\n\n— ScanoraAI`,
        replyTo: 'admin@scanoraai.com',
      });
    } catch (err) {
      console.error(JSON.stringify({ event: 'admin.in_progress.email.error', error: String(err) }));
    }
  }

  // Email customer on delivery
  if (status === 'delivered' && order.customerEmail) {
    try {
      await sendEmail({
        to: order.customerEmail,
        subject: `Order #${order.id}: your rebuilt site is ready`,
        html: `
<!DOCTYPE html><html><head><meta charset="utf-8"><style>
body{font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif;background:#0f0f1a;color:#e2e8f0;margin:0;padding:0}
.container{max-width:600px;margin:0 auto;padding:32px 24px}
.header{background:linear-gradient(135deg,#6366f1,#a763f1);border-radius:12px;padding:32px;margin-bottom:24px;text-align:center}
.header h1{margin:0 0 8px;font-size:26px;color:#fff}
.header p{margin:0;color:rgba(255,255,255,0.85);font-size:15px}
.card{background:#1a1a2e;border:1px solid #2d2d4e;border-radius:10px;padding:24px;margin-bottom:16px}
.cta{background:#6366f1;color:#fff;text-decoration:none;padding:14px 28px;border-radius:8px;display:inline-block;font-weight:700;font-size:15px}
.footer{margin-top:32px;font-size:12px;color:#64748b;text-align:center}
</style></head>
<body><div class="container">
  <div class="header">
    <h1>Your site rebuild is complete</h1>
    <p>ScanoraAI has finished working on your website</p>
  </div>
  <div class="card">
    <p style="margin:0 0 12px;font-size:15px;">Hi ${order.customerName ?? 'there'},</p>
    <p style="margin:0 0 12px;font-size:15px;">Great news — we've completed the rebuild of <strong>${order.siteUrl}</strong>.</p>
    <p style="margin:0;font-size:15px;color:#94a3b8;">If you have any questions or need adjustments, just reply to this email and we'll take care of it.</p>
  </div>
  <div style="text-align:center;margin:24px 0">
    <a href="https://scanoraai.com" class="cta">Visit ScanoraAI →</a>
  </div>
  <div class="footer">
    ScanoraAI · <a href="https://scanoraai.com" style="color:#6366f1;">scanoraai.com</a><br>
    Questions? Reply to this email or contact <a href="mailto:admin@scanoraai.com" style="color:#6366f1;">admin@scanoraai.com</a>
  </div>
</div></body></html>`,
        text: `Hi ${order.customerName ?? 'there'},\n\nYour site rebuild for ${order.siteUrl} is complete!\n\nIf you have any questions, reply to this email.\n\n— The ScanoraAI Team\nhttps://scanoraai.com`,
        replyTo: 'admin@scanoraai.com',
      });
    } catch (err) {
      console.error(JSON.stringify({ event: 'admin.status.email.error', error: String(err) }));
    }
  }

  res.json({ success: true, orderId, status });
}
