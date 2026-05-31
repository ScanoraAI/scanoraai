/**
 * GET /api/admin/orders/:orderId/credentials
 * Decrypts and returns credentials for a specific order.
 * Writes an audit log entry on every access.
 * Requires authenticated admin session.
 */
import type { Request, Response } from 'express';
import { db } from '../../../../../db/client.js';
import { siteCredentials, credentialAuditLog, orders } from '../../../../../db/schema.js';
import { requireAdmin } from '../../../../../admin-middleware.js';
import { decryptField } from '../../../../../lib/credentials-crypto.js';
import { eq } from 'drizzle-orm';

export default async function handler(req: Request, res: Response): Promise<void> {
  const adminCheck = await requireAdmin(req, res);
  if (!adminCheck) return;

  const orderId = parseInt(String(req.params['orderId'] ?? ''), 10);
  if (isNaN(orderId)) {
    res.status(400).json({ error: 'Invalid order ID' });
    return;
  }

  // Verify order exists
  const orderRows = await db!.select({ id: orders.id, siteUrl: orders.siteUrl })
    .from(orders).where(eq(orders.id, orderId)).limit(1);
  if (orderRows.length === 0) {
    res.status(404).json({ error: 'Order not found' });
    return;
  }

  // Fetch credentials
  const credRows = await db!.select().from(siteCredentials)
    .where(eq(siteCredentials.orderId, orderId)).limit(1);

  if (credRows.length === 0) {
    res.status(404).json({ error: 'No credentials submitted for this order' });
    return;
  }

  const cred = credRows[0]!;

  // Check expiry
  if (cred.expiresAt && cred.expiresAt < new Date()) {
    res.status(410).json({ error: 'Credentials have expired (90-day retention limit)' });
    return;
  }

  // Write audit log
  const xff = req.headers['x-forwarded-for'];
  const xffStr = Array.isArray(xff) ? xff[0] : xff;
  await db!.insert(credentialAuditLog).values({
    orderId,
    adminUserId: adminCheck.userId,
    adminEmail: adminCheck.email,
    action: 'view_credentials',
    ipAddress: xffStr?.split(',')[0]?.trim() ?? req.socket.remoteAddress ?? null,
    userAgent: req.headers['user-agent']?.slice(0, 512) ?? null,
  });

  // Decrypt all fields before returning
  res.json({
    orderId,
    siteUrl: orderRows[0]!.siteUrl,
    submittedAt: cred.submittedAt,
    expiresAt: cred.expiresAt,
    sftp: {
      host: decryptField(cred.sftpHost),
      port: cred.sftpPort ?? '',
      user: decryptField(cred.sftpUser),
      password: decryptField(cred.sftpPassword),
      sshKey: decryptField(cred.sftpSshKey),
    },
    wordpress: {
      adminUrl: decryptField(cred.wpAdminUrl),
      appPassword: decryptField(cred.wpAppPassword),
    },
    stagingUrls: decryptField(cred.stagingUrls),
    permissionGranted: cred.permissionGranted,
  });
}
