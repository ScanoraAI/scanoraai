/**
 * POST /api/_internal/razorpay-selftest
 *
 * INTERNAL — gated behind TRANSPARENCY_REFRESH_SECRET.
 *
 * End-to-end proof that the LIVE-mode payment pipeline works:
 *   1. create-order        →  real Razorpay LIVE order (rzp_live_*)
 *   2. compute signature   →  HMAC-SHA256(orderId|paymentId, LIVE_SECRET_KEY)
 *   3. verify-payment      →  exercises the full DB insert + email pipeline
 *
 * Returns a structured trace of every step. Safe to call repeatedly —
 * verify-payment is idempotent on razorpay_order_id.
 *
 * TODO(2026-05-31): REMOVE THIS FILE after May 30 launch verification.
 *   Removal checklist:
 *     1. Delete src/server/api/_internal/razorpay-selftest/ (this folder)
 *     2. Delete the import at src/server/entry.ts (search: razorpay_selftest_post)
 *     3. Delete the registration line at src/server/entry.ts
 *        (search: app.post("/api/_internal/razorpay-selftest")
 *     4. Confirm production /api/_internal/razorpay-selftest returns 404
 */
import type { Request, Response } from 'express';
import crypto from 'crypto';
import { getSecret } from '@/lib/secrets';
import { getRazorpay, getRazorpayMode, getPublicKeyId } from '../../../../lib/razorpay/razorpay.js';

export default async function handler(req: Request, res: Response): Promise<void> {
  // Auth gate — same secret used by /api/transparency/refresh.
  // Endpoint is internal-only.
  const expected = String(getSecret('TRANSPARENCY_REFRESH_SECRET') ?? '');
  const presented = String(req.headers['x-refresh-secret'] ?? '');
  if (!expected || presented !== expected) {
    res.status(401).json({ success: false, error: 'unauthorized' });
    return;
  }

  const trace: Record<string, unknown> = {};

  try {
    // Step 1: create a real LIVE order (1 INR — minimum allowed amount)
    const mode = getRazorpayMode();
    const keyId = getPublicKeyId();
    trace.step1_mode = mode;
    trace.step1_keyId_prefix = keyId.slice(0, 12);

    const rzp = getRazorpay();
    const order = await rzp.orders.create({
      amount: 100, // 1.00 INR (paise)
      currency: 'INR',
      receipt: `selftest_${Date.now()}`,
      notes: { selftest: 'true' },
    });
    trace.step2_order_created = order.id;

    // Step 2: simulate Razorpay's callback by computing the same HMAC
    // it would compute. paymentId is fabricated — it's irrelevant to the
    // signature math. The HMAC proves we can read LIVE_SECRET_KEY and
    // compute a signature that matches what verifyPaymentSignature() expects.
    const fakePaymentId = `pay_selftest_${Date.now().toString(36)}`;
    const port = process.env.PORT;
    const base = port
      ? `http://127.0.0.1:${port}`
      : (getSecret('BETTER_AUTH_URL') || 'http://localhost:3000');

    const liveSecret = String(getSecret('LIVE_SECRET_KEY') ?? getSecret('RAZORPAY_KEY_SECRET') ?? '');
    const signature = crypto
      .createHmac('sha256', liveSecret)
      .update(`${order.id}|${fakePaymentId}`)
      .digest('hex');
    trace.step3_signature_computed = `${signature.slice(0, 16)}…`;

    // Step 3: hit the real verify-payment endpoint over loopback
    const verifyRes = await fetch(`${base}/api/razorpay/verify-payment`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        razorpay_order_id: order.id,
        razorpay_payment_id: fakePaymentId,
        razorpay_signature: signature,
        customerEmail: 'selftest@scanoraai.com',
        customerName: 'Self Test',
        siteUrl: 'https://scanoraai.com/selftest',
        tier: 'SELFTEST',
        amount: 100,
        currency: 'INR',
        intakeNotes: 'Internal self-test — safe to ignore.',
      }),
      signal: AbortSignal.timeout(20_000),
    });
    const verifyBody = await verifyRes.json();
    trace.step4_verify_status = verifyRes.status;
    trace.step4_verify_body = verifyBody;

    res.json({ success: true, mode, trace });
  } catch (err) {
    trace.error = err instanceof Error ? err.message : String(err);
    res.status(500).json({ success: false, trace });
  }
}
