/**
 * POST /api/razorpay/verify-payment
 *
 * Verifies the payment signature returned by Razorpay Checkout.js, then
 * records the order from SERVER-SIDE truth only.
 *
 * The request body is not trusted for money: it may only carry the three
 * Razorpay identifiers. The amount, currency, tier, customer email and the
 * report being unlocked are read back from the Razorpay order (whose notes
 * this server wrote in create-order) and re-priced against the plan
 * allowlist, so a forged body cannot buy a $499 plan for $9 or unlock a
 * different report.
 *
 * Idempotent: a duplicate call for the same razorpay_order_id returns the
 * existing row.
 */
import type { Request, Response } from 'express';
import { eq, sql } from 'drizzle-orm';
import { db } from '../../../db/client.js';
import { orders, user as userTable } from '../../../db/schema.js';
import { sendEmail } from '../../../email.js';
import { sendCustomerOrderConfirmation } from '../../../order-emails.js';
import { getRazorpay, verifyPaymentSignature } from '../../../../lib/razorpay/razorpay.js';
import { resolveCheckout } from '../../../../lib/pricing.js';
import { getCurrentUser } from '../../../user-session.js';
import { ensureOrdersReportColumn, markPendingPaid } from '../../../lib/pending-orders.js';
import { issueUnlockToken } from '../../../lib/unlock-token.js';
import { getSecret } from '@/lib/secrets';

interface VerifyBody {
  razorpay_order_id?: string;
  razorpay_payment_id?: string;
  razorpay_signature?: string;
}

interface RazorpayOrderShape {
  id?: string;
  amount?: number;
  currency?: string;
  notes?: Record<string, string>;
  status?: string;
}

interface RazorpayPaymentShape {
  id?: string;
  order_id?: string;
  amount?: number;
  currency?: string;
  status?: string;
  email?: string;
  contact?: string;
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

  if (!verifyPaymentSignature({ orderId, paymentId, signature })) {
    console.error(JSON.stringify({ event: 'razorpay.verify.sig.mismatch', orderId }));
    res.status(400).json({ success: false, error: 'Payment signature verification failed.' });
    return;
  }

  // Idempotency - the webhook may have already created the row.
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

  // ── Server-side truth: ask Razorpay what was actually paid ──
  let rpOrder: RazorpayOrderShape;
  let rpPayment: RazorpayPaymentShape;
  try {
    const razorpay = getRazorpay();
    rpOrder = (await razorpay.orders.fetch(orderId)) as unknown as RazorpayOrderShape;
    rpPayment = (await razorpay.payments.fetch(paymentId)) as unknown as RazorpayPaymentShape;
  } catch (err) {
    console.error(JSON.stringify({ event: 'razorpay.verify.fetch.error', orderId, error: String(err) }));
    res.status(502).json({ success: false, error: 'Could not confirm the payment with the gateway. Please retry.' });
    return;
  }

  if (rpPayment.order_id !== orderId) {
    console.error(JSON.stringify({ event: 'razorpay.verify.order_mismatch', orderId, paymentId }));
    res.status(400).json({ success: false, error: 'Payment does not belong to this order.' });
    return;
  }
  const paymentStatus = String(rpPayment.status ?? '');
  if (paymentStatus !== 'captured' && paymentStatus !== 'authorized') {
    res.status(400).json({ success: false, error: 'Payment is not complete.' });
    return;
  }
  if (typeof rpPayment.amount === 'number' && typeof rpOrder.amount === 'number' && rpPayment.amount !== rpOrder.amount) {
    console.error(JSON.stringify({ event: 'razorpay.verify.amount_mismatch', orderId, paymentAmount: rpPayment.amount, orderAmount: rpOrder.amount }));
    res.status(400).json({ success: false, error: 'Paid amount does not match the order.' });
    return;
  }

  const notes = (rpOrder.notes ?? {}) as Record<string, string>;
  const priced = resolveCheckout(String(notes.planIds ?? '').split(',').filter(Boolean), notes.country);
  if (!priced.ok) {
    console.error(JSON.stringify({ event: 'razorpay.verify.unpriced_order', orderId }));
    res.status(400).json({ success: false, error: 'This order was not created by this checkout.' });
    return;
  }
  if (typeof rpOrder.amount === 'number' && priced.value.amountMinor !== rpOrder.amount) {
    console.error(JSON.stringify({ event: 'razorpay.verify.price_drift', orderId, expected: priced.value.amountMinor, actual: rpOrder.amount }));
    res.status(400).json({ success: false, error: 'Order amount does not match our pricing.' });
    return;
  }

  const customerEmail = String(notes.customerEmail ?? rpPayment.email ?? '').trim().toLowerCase();
  const customerName = (notes.customerName ?? '').trim() || null;
  const customerPhone = (notes.customerPhone ?? rpPayment.contact ?? '').toString().trim() || null;
  const reportId = (notes.reportId ?? '').trim() || null;
  const tierName = priced.value.label;
  const amountPaid = typeof rpOrder.amount === 'number' ? rpOrder.amount : priced.value.amountMinor;
  const currency = String(rpOrder.currency ?? priced.value.currency).toUpperCase();
  const siteUrl = reportId ? `https://scanoraai.com/report/${encodeURIComponent(reportId)}` : customerEmail;

  await ensureOrdersReportColumn();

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

  let dbOrderId: number | null = null;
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
      intakeNotes: (notes.intakeNotes ?? '').trim() || null,
      reportId,
      status: 'awaiting_credentials',
      credentialsReceived: false,
      // paid_at comes from the database clock, not the app server's.
      paidAt: sql`CURRENT_TIMESTAMP` as unknown as Date,
    });
    dbOrderId = Number((result as unknown as { insertId: number }).insertId ?? 0) || null;
  } catch (err) {
    console.error(JSON.stringify({ event: 'razorpay.verify.db.insert.error', error: String(err) }));
    res.status(503).json({ success: false, error: 'Payment verified but the order could not be recorded. Please retry.' });
    return;
  }

  await markPendingPaid(orderId);

  const unlockToken = reportId ? issueUnlockToken({ reportId, orderId, email: customerEmail }) : null;

  // Operator notification
  const operatorEmail = String(getSecret('OPERATOR_EMAIL') ?? 'admin@scanoraai.com');
  const formattedAmount = `${(amountPaid / 100).toFixed(2)} ${currency}`;
  const credentialsUrl = `https://scanoraai.com/credentials?order=${orderId}`;
  const adminOrdersUrl = `https://scanoraai.com/admin/orders`;

  try {
    await sendEmail({
      to: operatorEmail,
      subject: `New order: ${tierName} - ${customerEmail || 'unknown'} (${formattedAmount})`,
      html: `<!DOCTYPE html><html><body style="font-family:-apple-system,sans-serif;background:#0f0f1a;color:#e2e8f0;padding:24px">
<h1 style="color:#a763f1">New Payment Received</h1>
<p><strong>Customer:</strong> ${customerName ?? '-'} (${customerEmail || '-'}) ${customerPhone ?? ''}</p>
<p><strong>Report:</strong> ${reportId ?? '-'}</p>
<p><strong>Package:</strong> ${tierName}</p>
<p><strong>Amount:</strong> ${formattedAmount}</p>
<p><strong>Razorpay Order:</strong> ${orderId}</p>
<p><strong>Razorpay Payment:</strong> ${paymentId}</p>
<p style="margin-top:24px">
  <a href="${credentialsUrl}" style="background:#6366f1;color:#fff;padding:12px 24px;border-radius:8px;text-decoration:none;display:inline-block">Request Credentials</a>
  &nbsp;
  <a href="${adminOrdersUrl}" style="background:#2d2d4e;color:#e2e8f0;padding:12px 24px;border-radius:8px;text-decoration:none;display:inline-block">Admin Panel</a>
</p>
</body></html>`,
      text: `New payment - scanoraai.com
Customer: ${customerName ?? '-'} (${customerEmail || '-'}) ${customerPhone ?? ''}
Report: ${reportId ?? '-'}
Package: ${tierName}
Amount: ${formattedAmount}
Razorpay Order: ${orderId}
Razorpay Payment: ${paymentId}
Request credentials: ${credentialsUrl}
Admin: ${adminOrdersUrl}`,
      ...(customerEmail ? { replyTo: customerEmail } : {}),
    });
  } catch (err) {
    console.error(JSON.stringify({ event: 'razorpay.verify.email.error', error: String(err) }));
  }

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
        intakeNotes: (notes.intakeNotes ?? '').trim() || null,
      });
    } catch (err) {
      console.error(JSON.stringify({ event: 'razorpay.verify.customer_email.error', razorpayOrderId: orderId, error: String(err) }));
    }
  }

  res.json({ success: true, orderId: dbOrderId, razorpayOrderId: orderId, unlockToken });
}
