/**
 * POST /api/razorpay/verify-payment
 *
 * Verifies the payment signature returned by Razorpay Checkout.js after the
 * customer completes payment, then inserts the orders row + emails the operator.
 *
 * Body:
 *   { razorpay_order_id, razorpay_payment_id, razorpay_signature,
 *     // Customer + cart context echoed from the client (also stored in the
 *     // Razorpay order's `notes` so the webhook can verify):
 *     customerEmail, customerName?, customerPhone?, siteUrl?, tier?,
 *     amount: number (paise), currency: string, intakeNotes? }
 *
 * Response on success:
 *   { success: true, orderId: <db row id>, razorpayOrderId }
 *
 * Idempotent — duplicate calls with the same razorpay_order_id are short-circuited.
 */
import type { Request, Response } from 'express';
import { eq } from 'drizzle-orm';
import { getSecret } from '#airo/secrets';
import { db } from '../../../db/client.js';
import { orders, user as userTable } from '../../../db/schema.js';
import { sendEmail } from '../../../email.js';
import { sendCustomerOrderConfirmation } from '../../../order-emails.js';
import { verifyPaymentSignature } from '../../../../lib/razorpay/razorpay.js';
import { getCurrentUser } from '../../../user-session.js';

interface VerifyBody {
  razorpay_order_id?: string;
  razorpay_payment_id?: string;
  razorpay_signature?: string;
  customerEmail?: string;
  customerName?: string;
  customerPhone?: string;
  siteUrl?: string;
  tier?: string;
  amount?: number;
  currency?: string;
  intakeNotes?: string;
}

export default async function handler(req: Request, res: Response): Promise<void> {
  const body = (req.body ?? {}) as VerifyBody;
  const orderId = String(body.razorpay_order_id ?? '');
  const paymentId = String(body.razorpay_payment_id ?? '');
  const signature = String(body.razorpay_signature ?? '');

  if (!orderId || !paymentId || !signature) {
    res.status(400).json({ success: false, error: 'Missing payment verification fields.' });
    return;
  }

  const ok = verifyPaymentSignature({ orderId, paymentId, signature });
  if (!ok) {
    console.error(JSON.stringify({ event: 'razorpay.verify.sig.mismatch', orderId }));
    res.status(400).json({ success: false, error: 'Payment signature verification failed.' });
    return;
  }

  // Idempotency — webhook may have already created the row.
  try {
    const existing = await db!.select({ id: orders.id })
      .from(orders)
      .where(eq(orders.razorpayOrderId, orderId))
      .limit(1);
    if (existing.length > 0) {
      res.json({ success: true, orderId: existing[0]!.id, razorpayOrderId: orderId, duplicate: true });
      return;
    }
  } catch (err) {
    console.error(JSON.stringify({ event: 'razorpay.verify.db.check.error', error: String(err) }));
  }

  const customerEmail = String(body.customerEmail ?? '').trim();
  const customerName = body.customerName?.trim() || null;
  const customerPhone = body.customerPhone?.trim() || null;
  const siteUrl = String(body.siteUrl ?? '').trim() || customerEmail;
  const tierName = body.tier?.trim() || null;
  const intakeNotes = body.intakeNotes?.trim() || null;
  const amountPaid = Number.isFinite(body.amount) ? Number(body.amount) : null;
  const currency = (body.currency ?? 'INR').toUpperCase();

  if (!customerEmail) {
    // Signature verified but we don't have an email — record the order anyway
    // so the webhook (which has Razorpay's authoritative customer data) can
    // reconcile. Don't block the customer's success page on this.
    console.error(JSON.stringify({ event: 'razorpay.verify.no_email', orderId }));
  }

  const paidAt = new Date();
  let dbOrderId: number | null = null;

  // Best-effort: link the order to the logged-in user. If they're not logged in
  // (guest checkout) or the session can't be read, we fall back to matching by
  // customer email.
  let userId: string | null = null;
  const sessionUser = await getCurrentUser(req);
  if (sessionUser) {
    userId = sessionUser.userId;
  } else if (customerEmail) {
    try {
      const match = await db!.select({ id: userTable.id })
        .from(userTable)
        .where(eq(userTable.email, customerEmail))
        .limit(1);
      if (match.length > 0) userId = match[0]!.id;
    } catch (err) {
      console.error(JSON.stringify({ event: 'razorpay.verify.user.lookup.error', error: String(err) }));
    }
  }

  try {
    const result = await db!.insert(orders).values({
      razorpayOrderId: orderId,
      razorpayPaymentId: paymentId,
      userId,
      customerName,
      customerEmail: customerEmail || 'unknown@scanoraai.com',
      customerPhone,
      siteUrl,
      tierName,
      amountPaid,
      currency,
      intakeNotes,
      status: 'awaiting_credentials',
      credentialsReceived: false,
      paidAt,
    });
    dbOrderId = Number((result as unknown as { insertId: number }).insertId ?? 0) || null;
  } catch (err) {
    console.error(JSON.stringify({ event: 'razorpay.verify.db.insert.error', error: String(err) }));
    res.status(500).json({ success: false, error: 'Failed to record order.' });
    return;
  }

  // Operator notification
  const operatorEmail = String(getSecret('OPERATOR_EMAIL') ?? 'admin@scanoraai.com');
  const formattedAmount = amountPaid != null
    ? `${(amountPaid / 100).toFixed(2)} ${currency}`
    : 'N/A';
  const credentialsUrl = `https://scanoraai.com/credentials?order=${orderId}`;
  const adminOrdersUrl = `https://scanoraai.com/admin/orders`;

  try {
    await sendEmail({
      to: operatorEmail,
      subject: `New order: ${tierName ?? 'Rebuild'} — ${customerEmail || 'unknown'} (${formattedAmount})`,
      html: `<!DOCTYPE html><html><body style="font-family:-apple-system,sans-serif;background:#0f0f1a;color:#e2e8f0;padding:24px">
<h1 style="color:#a763f1">💰 New Payment Received</h1>
<p><strong>Customer:</strong> ${customerName ?? '—'} (${customerEmail || '—'}) ${customerPhone ?? ''}</p>
<p><strong>Site URL:</strong> ${siteUrl}</p>
<p><strong>Package:</strong> ${tierName ?? '—'}</p>
<p><strong>Amount:</strong> ${formattedAmount}</p>
<p><strong>Razorpay Order:</strong> ${orderId}</p>
<p><strong>Razorpay Payment:</strong> ${paymentId}</p>
<p><strong>Status:</strong> awaiting_credentials</p>
${intakeNotes ? `<p><strong>Notes:</strong><br>${intakeNotes.replace(/\n/g, '<br>')}</p>` : ''}
<p style="margin-top:24px">
  <a href="${credentialsUrl}" style="background:#6366f1;color:#fff;padding:12px 24px;border-radius:8px;text-decoration:none;display:inline-block">Request Credentials →</a>
  &nbsp;
  <a href="${adminOrdersUrl}" style="background:#2d2d4e;color:#e2e8f0;padding:12px 24px;border-radius:8px;text-decoration:none;display:inline-block">Admin Panel</a>
</p>
</body></html>`,
      text: `New payment — scanoraai.com
Customer: ${customerName ?? '—'} (${customerEmail || '—'}) ${customerPhone ?? ''}
Site URL: ${siteUrl}
Package: ${tierName ?? '—'}
Amount: ${formattedAmount}
Razorpay Order: ${orderId}
Razorpay Payment: ${paymentId}
Status: awaiting_credentials
${intakeNotes ? `Notes: ${intakeNotes}` : ''}

Request credentials: ${credentialsUrl}
Admin: ${adminOrdersUrl}`,
      ...(customerEmail ? { replyTo: customerEmail } : {}),
    });
  } catch (err) {
    console.error(JSON.stringify({ event: 'razorpay.verify.email.error', error: String(err) }));
    // Email failure is non-fatal — the order is saved and the webhook will retry.
  }

  // ── Customer-facing order confirmation ──
  // Sent only when we have a real email. The webhook is the safety net if
  // the verify path fails to fire (e.g. customer closed the browser before
  // the JS callback ran). Idempotency lives at the row-insertion level
  // above — only one of {verify, webhook} actually inserts per order, so
  // the customer receives exactly one confirmation.
  if (customerEmail) {
    try {
      await sendCustomerOrderConfirmation({
        customerEmail,
        customerName,
        customerPhone,
        siteUrl,
        tierName,
        amountPaid,
        currency,
        razorpayOrderId: orderId,
        razorpayPaymentId: paymentId,
        intakeNotes,
      });
      console.log(JSON.stringify({
        event: 'razorpay.verify.customer_email.sent',
        razorpayOrderId: orderId,
        customerEmail,
      }));
    } catch (err) {
      console.error(JSON.stringify({
        event: 'razorpay.verify.customer_email.error',
        razorpayOrderId: orderId,
        error: String(err),
      }));
      // Non-fatal — the customer can also see the order at /my-orders, and
      // the operator email above already records the sale.
    }
  }

  res.json({ success: true, orderId: dbOrderId, razorpayOrderId: orderId });
}
