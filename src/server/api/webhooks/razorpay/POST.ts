/**
 * POST /api/webhooks/razorpay
 *
 * Safety-net handler for the payment.captured event. The primary order-creation
 * path runs through /api/razorpay/verify-payment immediately after Checkout.js
 * returns success. The webhook is here so that even if the customer's browser
 * dies between payment success and the verify call (rare but real), Razorpay
 * still tells us about the captured payment and we record the order.
 *
 * Security:
 *   - Verifies HMAC-SHA256 signature against RAZORPAY_WEBHOOK_SECRET
 *   - Raw body required (registered with express.raw)
 *   - Idempotent: duplicate events for the same razorpay_order_id are no-ops
 *
 * If RAZORPAY_WEBHOOK_SECRET is unset or set to a placeholder value, we skip
 * verification and parse the body directly — useful in dev before you've
 * created a webhook in the Razorpay Dashboard. Production should have a real
 * secret; otherwise an attacker could POST forged payment notifications here.
 */
import type { Request, Response } from 'express';
import { eq, sql } from 'drizzle-orm';
import { getSecret } from '@/lib/secrets';
import { db } from '../../../db/client.js';
import { orders, user as userTable } from '../../../db/schema.js';
import { sendEmail } from '../../../email.js';
import { sendCustomerOrderConfirmation } from '../../../order-emails.js';
import { verifyWebhookSignature } from '../../../../lib/razorpay/razorpay.js';
import { ensureOrdersReportColumn } from '../../../lib/pending-orders.js';

interface RazorpayWebhookEnvelope {
  event: string;
  payload: {
    payment?: {
      entity?: {
        id?: string;
        order_id?: string;
        amount?: number;
        currency?: string;
        email?: string;
        contact?: string;
        notes?: Record<string, string>;
      };
    };
  };
}

const PLACEHOLDER_RE = /^placeholder/i;

export default async function handler(req: Request, res: Response): Promise<void> {
  let webhookSecret = '';
  try { webhookSecret = String(getSecret('RAZORPAY_WEBHOOK_SECRET') ?? ''); } catch { webhookSecret = ''; }
  const sigHeader = req.headers['x-razorpay-signature'];
  const sig = Array.isArray(sigHeader) ? sigHeader[0] : sigHeader;

  const rawBody: Buffer = Buffer.isBuffer(req.body) ? req.body : Buffer.from(String(req.body), 'utf8');

  // Verify signature; fail closed in production if secret is missing or placeholder.
  const secretLooksReal = webhookSecret && !PLACEHOLDER_RE.test(webhookSecret);
  if (!secretLooksReal) {
    if (process.env.NODE_ENV === 'production') {
      console.error(JSON.stringify({ event: 'webhook.razorpay.secret.missing' }));
      res.status(503).json({ error: 'Webhook verification secret is not configured.' });
      return;
    }
  } else {
    if (!sig) {
      res.status(400).json({ error: 'Missing X-Razorpay-Signature header.' });
      return;
    }
    if (!verifyWebhookSignature(rawBody, sig)) {
      console.error(JSON.stringify({ event: 'webhook.razorpay.sig.failed' }));
      res.status(400).json({ error: 'Webhook signature verification failed.' });
      return;
    }
  }

  let envelope: RazorpayWebhookEnvelope;
  try {
    envelope = JSON.parse(rawBody.toString('utf8')) as RazorpayWebhookEnvelope;
  } catch {
    res.status(400).json({ error: 'Invalid JSON body.' });
    return;
  }

  // Only act on payment.captured. Other events (payment.failed, etc.) get a 200
  // so Razorpay doesn't retry, but we don't take any action.
  if (envelope.event !== 'payment.captured') {
    res.status(200).json({ received: true, ignored: true, event: envelope.event });
    return;
  }

  const payment = envelope.payload?.payment?.entity;
  const razorpayOrderId = String(payment?.order_id ?? '');
  const razorpayPaymentId = String(payment?.id ?? '');

  if (!razorpayOrderId || !razorpayPaymentId) {
    res.status(200).json({ received: true, warning: 'Missing order_id or payment id' });
    return;
  }

  // Idempotency check — verify-payment may have already created this row.
  try {
    const existing = await db!.select({ id: orders.id })
      .from(orders)
      .where(eq(orders.razorpayOrderId, razorpayOrderId))
      .limit(1);
    if (existing.length > 0) {
      res.status(200).json({ received: true, duplicate: true });
      return;
    }
  } catch (err) {
    console.error(JSON.stringify({ event: 'webhook.razorpay.db.check.error', error: String(err) }));
  }

  const notes = payment?.notes ?? {};
  const customerEmail = String(payment?.email ?? notes.customerEmail ?? '').trim();
  const customerName = (notes.customerName ?? '').trim() || null;
  const customerPhone = (payment?.contact ?? notes.customerPhone ?? '').toString().trim() || null;
  const siteUrl = (notes.siteUrl ?? '').trim() || customerEmail;
  const tierName = (notes.tier ?? '').trim() || null;
  const intakeNotes = (notes.intakeNotes ?? '').trim() || null;
  const amountPaid = typeof payment?.amount === 'number' ? payment.amount : null;
  const currency = (payment?.currency ?? 'INR').toUpperCase();

  if (!customerEmail) {
    console.error(JSON.stringify({ event: 'webhook.razorpay.no_email', razorpayOrderId }));
    res.status(200).json({ received: true, warning: 'No customer email in webhook payload' });
    return;
  }

  await ensureOrdersReportColumn();
  let dbOrderId: number | null = null;

  // Best-effort: link to existing user account by email
  let userId: string | null = null;
  try {
    const match = await db!.select({ id: userTable.id })
      .from(userTable)
      .where(eq(userTable.email, customerEmail))
      .limit(1);
    if (match.length > 0) userId = match[0]!.id;
  } catch (err) {
    console.error(JSON.stringify({ event: 'webhook.razorpay.user.lookup.error', error: String(err) }));
  }

  try {
    const result = await db!.insert(orders).values({
      razorpayOrderId,
      razorpayPaymentId,
      userId,
      customerName,
      customerEmail,
      customerPhone,
      siteUrl,
      tierName,
      amountPaid,
      currency,
      intakeNotes,
      reportId: (notes.reportId ?? '').trim() || null,
      status: 'awaiting_credentials',
      credentialsReceived: false,
      paidAt: sql`CURRENT_TIMESTAMP` as unknown as Date,
    });
    dbOrderId = Number((result as unknown as { insertId: number }).insertId ?? 0) || null;
  } catch (err) {
    // A 2xx here would tell Razorpay the order is recorded when it is not.
    // 503 keeps the event retryable and leaves the money and the row in sync.
    console.error(JSON.stringify({ event: 'webhook.razorpay.db.insert.error', error: String(err) }));
    res.status(503).json({ error: 'Order not recorded yet; retry.' });
    return;
  }

  // Operator notification — same shape as verify-payment so operator gets
  // exactly one email per order regardless of which path created the row.
  const operatorEmail = String(getSecret('OPERATOR_EMAIL') ?? 'admin@scanoraai.com');
  const formattedAmount = amountPaid != null
    ? `${(amountPaid / 100).toFixed(2)} ${currency}`
    : 'N/A';
  const credentialsUrl = `https://scanoraai.com/credentials?order=${razorpayOrderId}`;
  const adminOrdersUrl = `https://scanoraai.com/admin/orders`;

  try {
    await sendEmail({
      to: operatorEmail,
      subject: `💰 New order (webhook): ${tierName ?? 'Rebuild'} — ${customerEmail} (${formattedAmount})`,
      html: `<!DOCTYPE html><html><body style="font-family:-apple-system,sans-serif;background:#0f0f1a;color:#e2e8f0;padding:24px">
<h1 style="color:#a763f1">💰 Payment Captured (via webhook)</h1>
<p><em>This came in via the Razorpay webhook — likely the customer closed the browser before redirect. Confirm the order in the admin panel.</em></p>
<p><strong>Customer:</strong> ${customerName ?? '—'} (${customerEmail}) ${customerPhone ?? ''}</p>
<p><strong>Site URL:</strong> ${siteUrl}</p>
<p><strong>Package:</strong> ${tierName ?? '—'}</p>
<p><strong>Amount:</strong> ${formattedAmount}</p>
<p><strong>Razorpay Order:</strong> ${razorpayOrderId}</p>
<p><strong>Razorpay Payment:</strong> ${razorpayPaymentId}</p>
<p style="margin-top:24px">
  <a href="${credentialsUrl}" style="background:#6366f1;color:#fff;padding:12px 24px;border-radius:8px;text-decoration:none;display:inline-block">Request Credentials →</a>
  &nbsp;
  <a href="${adminOrdersUrl}" style="background:#2d2d4e;color:#e2e8f0;padding:12px 24px;border-radius:8px;text-decoration:none;display:inline-block">Admin Panel</a>
</p>
</body></html>`,
      text: `Payment captured via webhook — scanoraai.com
${customerName ?? '—'} (${customerEmail}) ${customerPhone ?? ''}
Site URL: ${siteUrl}
Package: ${tierName ?? '—'}
Amount: ${formattedAmount}
Razorpay Order: ${razorpayOrderId}
Razorpay Payment: ${razorpayPaymentId}

Request credentials: ${credentialsUrl}
Admin: ${adminOrdersUrl}`,
      replyTo: customerEmail,
    });
  } catch (err) {
    console.error(JSON.stringify({ event: 'webhook.razorpay.email.error', error: String(err) }));
  }

  // ── Customer-facing order confirmation ──
  // The webhook only reaches this code path when verify-payment did NOT
  // already create the row (idempotency guard above). That's the exact
  // scenario where the customer's browser died before our JS callback
  // could fire — and therefore exactly when they most need this email.
  try {
    await sendCustomerOrderConfirmation({
      customerEmail,
      customerName,
      customerPhone,
      siteUrl,
      tierName,
      amountPaid,
      currency,
      razorpayOrderId,
      razorpayPaymentId,
      intakeNotes,
    });
    console.log(JSON.stringify({
      event: 'webhook.razorpay.customer_email.sent',
      razorpayOrderId,
      customerEmail,
    }));
  } catch (err) {
    console.error(JSON.stringify({
      event: 'webhook.razorpay.customer_email.error',
      razorpayOrderId,
      error: String(err),
    }));
    // Non-fatal — return 200 either way so Razorpay doesn't retry the webhook.
  }

  res.status(200).json({ received: true, orderId: dbOrderId });
}
