/**
 * POST /api/admin/orders/:orderId/credentials/audit
 * Logs a per-field reveal or copy action to credential_audit_log.
 * Called by the admin console when the operator reveals/copies an
 * individual field (host, password, ssh_key, wp_app_password, etc.).
 *
 * Body: { action: 'reveal_field' | 'copy_field', field: string }
 */
import type { Request, Response } from 'express';
import { db } from '../../../../../../db/client.js';
import { credentialAuditLog, orders } from '../../../../../../db/schema.js';
import { requireAdmin } from '../../../../../../admin-middleware.js';
import { eq } from 'drizzle-orm';

const ALLOWED_ACTIONS = new Set(['reveal_field', 'copy_field', 'reveal_all', 'modal_autoclose']);
const ALLOWED_FIELDS = new Set([
  'sftp_host', 'sftp_port', 'sftp_user', 'sftp_password', 'sftp_ssh_key',
  'wp_admin_url', 'wp_app_password', 'staging_urls', '*',
]);

export default async function handler(req: Request, res: Response): Promise<void> {
  const adminCheck = await requireAdmin(req, res);
  if (!adminCheck) return;

  const orderId = parseInt(String(req.params['orderId'] ?? ''), 10);
  if (isNaN(orderId)) { res.status(400).json({ error: 'Invalid order ID' }); return; }

  const { action, field } = (req.body ?? {}) as { action?: string; field?: string };
  if (!action || !ALLOWED_ACTIONS.has(action)) {
    res.status(400).json({ error: 'Invalid action' });
    return;
  }
  const fieldName = field ?? '*';
  if (!ALLOWED_FIELDS.has(fieldName)) {
    res.status(400).json({ error: 'Invalid field' });
    return;
  }

  // Verify the order exists (cheap guard against random IDs)
  const orderRows = await db!.select({ id: orders.id })
    .from(orders).where(eq(orders.id, orderId)).limit(1);
  if (orderRows.length === 0) { res.status(404).json({ error: 'Order not found' }); return; }

  const xff = req.headers['x-forwarded-for'];
  const xffStr = Array.isArray(xff) ? xff[0] : xff;

  await db!.insert(credentialAuditLog).values({
    orderId,
    adminUserId: adminCheck.userId,
    adminEmail: adminCheck.email,
    action: `${action}:${fieldName}`,
    ipAddress: xffStr?.split(',')[0]?.trim() ?? req.socket.remoteAddress ?? null,
    userAgent: req.headers['user-agent']?.slice(0, 512) ?? null,
  });

  res.json({ success: true });
}
