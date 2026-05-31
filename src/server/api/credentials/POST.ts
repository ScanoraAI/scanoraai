/**
 * POST /api/credentials
 *
 * Accepts site credential submission from the /credentials intake page.
 * Encrypts all sensitive fields before storing.
 * Sends operator a notification email — credential VALUES are never in the email.
 */

import type { Request, Response } from 'express';
import { getSecret } from '#airo/secrets';
import { db } from '../../db/client.js';
import { orders, siteCredentials } from '../../db/schema.js';
import { sendEmail } from '../../email.js';
import { encryptField } from '../../lib/credentials-crypto.js';
import { eq } from 'drizzle-orm';

export default async function handler(req: Request, res: Response): Promise<void> {
  try {
    const body = req.body as Record<string, unknown>;

    const razorpayOrderId = typeof body.orderId === 'string' ? body.orderId : '';
    if (!razorpayOrderId) {
      res.status(400).json({ error: 'Missing order reference.' });
      return;
    }

    // Verify order exists
    const orderRows = await db!.select()
      .from(orders)
      .where(eq(orders.razorpayOrderId, razorpayOrderId))
      .limit(1);

    if (orderRows.length === 0) {
      res.status(404).json({ error: 'Order not found. Please check your link.' });
      return;
    }

    const order = orderRows[0]!;

    // Permission checkbox required
    if (body.permissionGranted !== true && body.permissionGranted !== 'true') {
      res.status(400).json({ error: 'You must grant permission to proceed.' });
      return;
    }

    const str = (v: unknown) => (typeof v === 'string' ? v.trim() : '');

    // Encrypt sensitive fields, store plain fields as-is
    const expiresAt = new Date(Date.now() + 90 * 24 * 60 * 60 * 1000); // 90 days

    // sftp_port is varchar(16) and not sensitive — store as plain text, truncated.
    const portRaw = str(body.sftpPort);
    const sftpPortPlain = portRaw.slice(0, 16);

    await db!.insert(siteCredentials).values({
      orderId: order.id,
      sftpHost:          encryptField(str(body.sftpHost)),
      sftpPort:          sftpPortPlain,
      sftpUser:          encryptField(str(body.sftpUser)),
      sftpPassword:      encryptField(str(body.sftpPassword)),
      sftpSshKey:        encryptField(str(body.sftpSshKey)),
      wpAdminUrl:        encryptField(str(body.wpAdminUrl)),
      wpAppPassword:     encryptField(str(body.wpAppPassword)),
      stagingUrls:       encryptField(str(body.stagingUrls)),
      permissionGranted: true,
      expiresAt,
    });

    // Mark order as credentials received
    await db!.update(orders)
      .set({ credentialsReceived: true, status: 'in_progress', updatedAt: new Date() })
      .where(eq(orders.id, order.id));

    // Notify operator — NO credential values in email
    const operatorEmail = String(getSecret('OPERATOR_EMAIL') ?? 'admin@scanoraai.com');
    const adminUrl = `https://scanoraai.com/admin/orders`;

    try {
      await sendEmail({
        to: operatorEmail,
        subject: `Credentials received — ${order.siteUrl} (Order #${order.id})`,
        html: `
<!DOCTYPE html><html><head><meta charset="utf-8"><style>
body{font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif;background:#0f0f1a;color:#e2e8f0;margin:0;padding:0}
.container{max-width:600px;margin:0 auto;padding:32px 24px}
.header{background:linear-gradient(135deg,#6366f1,#a763f1);border-radius:12px;padding:24px;margin-bottom:24px}
.header h1{margin:0;font-size:22px;color:#fff}
.card{background:#1a1a2e;border:1px solid #2d2d4e;border-radius:10px;padding:20px;margin-bottom:16px}
.cta{background:#6366f1;color:#fff;text-decoration:none;padding:12px 24px;border-radius:8px;display:inline-block;font-weight:600;font-size:14px}
.notice{background:#1e3a2e;border:1px solid #166534;border-radius:8px;padding:16px;color:#86efac;font-size:13px}
</style></head>
<body><div class="container">
  <div class="header"><h1>🔑 Credentials Received</h1><p>Site access details are ready in your admin panel</p></div>
  <div class="card">
    <p><strong>Customer:</strong> ${order.customerName ?? order.customerEmail}</p>
    <p><strong>Site URL:</strong> ${order.siteUrl}</p>
    <p><strong>Order #:</strong> ${order.id}</p>
    <p><strong>Received:</strong> ${new Date().toISOString()}</p>
  </div>
  <div class="notice">🔒 Credential values are encrypted at rest and are NOT included in this email. View them securely in the admin panel.</div>
  <div style="margin-top:24px"><a href="${adminUrl}" class="cta">View Credentials in Admin Panel →</a></div>
</div></body></html>`,
        text: `Credentials received for ${order.siteUrl} (Order #${order.id}).\n\nCredential values are encrypted and NOT included in this email.\nView them securely at: ${adminUrl}`,
      });
    } catch (err) {
      console.error(JSON.stringify({ event: 'credentials.email.error', error: String(err) }));
    }

    res.status(200).json({ success: true });
  } catch (err) {
    console.error(JSON.stringify({
      event: 'credentials.submit.error',
      error: err instanceof Error ? err.message : String(err),
      stack: err instanceof Error ? err.stack : undefined,
    }));
    res.status(500).json({ error: 'Failed to save credentials. Please try again or contact support.' });
  }
}
