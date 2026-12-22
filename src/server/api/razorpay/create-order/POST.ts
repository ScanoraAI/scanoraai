/**
 * POST /api/razorpay/create-order
 *
 * Creates a Razorpay Order for the customer's cart, then returns the order_id,
 * amount, currency, and the public KEY_ID so the client can open Checkout.js.
 *
 * Body:
 *   { amount: number (paise/cents), currency?: string, receipt?: string,
 *     notes?: { siteUrl?: string, tier?: string, intakeNotes?: string,
 *               customerEmail?: string, customerName?: string, customerPhone?: string } }
 *
 * Response:
 *   { success: true, orderId, amount, currency, keyId }
 *
 * Notes the client passes here are echoed into the Razorpay order's `notes`
 * field — we read them back from the webhook payload after payment to populate
 * the orders row (customer email, site URL, tier, etc.).
 */
import type { Request, Response } from 'express';
import { getRazorpay, getPublicKeyId, getRazorpayDiagnostics } from '../../../../lib/razorpay/razorpay.js';

interface CreateOrderRequest {
  amount?: number; // paise
  currency?: string;
  receipt?: string;
  notes?: Record<string, string>;
}

export default async function handler(req: Request, res: Response): Promise<void> {
  try {
    const body = (req.body ?? {}) as CreateOrderRequest;

    const amount = Number(body.amount);
    if (!Number.isFinite(amount) || amount < 100) {
      res.status(400).json({ success: false, error: 'amount must be >= 100 (paise/cents)' });
      return;
    }

    const currency = (typeof body.currency === 'string' && body.currency.trim()) || 'INR';
    const receipt = (typeof body.receipt === 'string' && body.receipt.trim()) ||
      `rcpt_${Date.now()}`;

    // Sanitize notes — Razorpay allows up to 15 keys, all string values.
    const safeNotes: Record<string, string> = {};
    if (body.notes && typeof body.notes === 'object') {
      let n = 0;
      for (const [k, v] of Object.entries(body.notes)) {
        if (n >= 15) break;
        if (typeof v === 'string' && v.length > 0) {
          safeNotes[k.slice(0, 256)] = v.slice(0, 512);
          n++;
        }
      }
    }

    const razorpay = getRazorpay();
    const order = await razorpay.orders.create({
      amount: Math.round(amount),
      currency,
      receipt,
      notes: safeNotes,
    });

    res.json({
      success: true,
      orderId: order.id,
      amount: order.amount,
      currency: order.currency,
      keyId: getPublicKeyId(),
    });
  } catch (err: any) {
    let message = 'Unknown error';
    if (err instanceof Error) {
      message = err.message;
    } else if (err?.error?.description) {
      message = err.error.description;
    } else if (err?.description) {
      message = err.description;
    } else if (typeof err === 'object') {
      message = JSON.stringify(err);
    } else if (typeof err === 'string') {
      message = err;
    }
    const diag = getRazorpayDiagnostics();
    const authFailed = /authentication failed|unauthorized|invalid.*key/i.test(message);
    console.error(JSON.stringify({ event: 'razorpay.create-order.error', error: message, statusCode: err?.statusCode, code: err?.error?.code, razorpay: diag }));
    res.status(authFailed ? 502 : 500).json({ success: false,
      error: authFailed ? 'Payment gateway authentication failed. Please contact support — checkout is temporarily unavailable.' : message,
      code: authFailed ? 'PAYMENT_GATEWAY_AUTH_FAILED' : 'PAYMENT_ORDER_FAILED', razorpayMode: diag.mode, modeMismatch: diag.modeMismatch });
  }
}
