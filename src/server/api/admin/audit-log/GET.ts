/**
 * GET /api/admin/audit-log
 * Fetch credential access audit log. Admin only.
 * Query: ?orderId=123 (optional), ?limit=200
 */
import type { Request, Response } from 'express';
import { db } from '../../../db/client.js';
import { credentialAuditLog, orders } from '../../../db/schema.js';
import { requireAdmin } from '../../../admin-middleware.js';
import { desc, eq } from 'drizzle-orm';

export default async function handler(req: Request, res: Response): Promise<void> {
  const admin = await requireAdmin(req, res);
  if (!admin) return;

  const orderIdParam = req.query['orderId'];
  const limit = Math.min(parseInt(String(req.query['limit'] ?? '200'), 10) || 200, 500);

  const select = {
    id: credentialAuditLog.id,
    orderId: credentialAuditLog.orderId,
    adminUserId: credentialAuditLog.adminUserId,
    adminEmail: credentialAuditLog.adminEmail,
    action: credentialAuditLog.action,
    ipAddress: credentialAuditLog.ipAddress,
    userAgent: credentialAuditLog.userAgent,
    viewedAt: credentialAuditLog.viewedAt,
    siteUrl: orders.siteUrl,
    customerEmail: orders.customerEmail,
  };

  const logs = orderIdParam
    ? await db!.select(select).from(credentialAuditLog)
        .leftJoin(orders, eq(credentialAuditLog.orderId, orders.id))
        .where(eq(credentialAuditLog.orderId, parseInt(String(orderIdParam), 10)))
        .orderBy(desc(credentialAuditLog.viewedAt))
        .limit(limit)
    : await db!.select(select).from(credentialAuditLog)
        .leftJoin(orders, eq(credentialAuditLog.orderId, orders.id))
        .orderBy(desc(credentialAuditLog.viewedAt))
        .limit(limit);

  res.json({ logs });
}
