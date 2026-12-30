/**
 * POST /api/razorpay/create-order
 *
 * Creates a Razorpay Order for a basket the SERVER prices.
 *
 * Body (all the server accepts):
 *   { planIds: string[], country?: string, reportId?: string,
 *     customerName?, customerPhone?, customerEmail?, intakeNotes?,
 *     idempotencyKey? }
 *
 * The client never sends an amount, a currency or a tier name. Those are
 * derived from the plan allowlist in src/lib/pricing.ts, so a forged body
 * cannot change what Razorpay is asked to charge. Notes written onto the
 * Razorpay order are built here from an allowlist, because the webhook reads
 * them back later and trusts them.
 *
 * Guards: same-origin check, per-IP rate limit, and idempotency via the
 * pending_orders table so a retried request returns the same Razorpay order.
 */
import type { Request, Response } from 'express';
import { getRazorpay, getPublicKeyId, getRazorpayDiagnostics } from '../../../../lib/razorpay/razorpay.js';
import { resolveCheckout } from '../../../../lib/pricing.js';
import { checkRateLimit } from '../../../lib/rate-limiter.js';
import {
  ensurePendingOrdersTable,
  findPendingOrder,
  recordPendingOrder,
} from '../../../lib/pending-orders.js';

const ALLOWED_ORIGIN_SUFFIXES = ['scanoraai.com'];
const DEV_HOSTS = ['localhost', '127.0.0.1'];

function originAllowed(req: Request): boolean {
  const raw = (req.headers.origin as string | undefined) ?? (req.headers.referer as string | undefined) ?? '';
  if (!raw) return false;
  try {
    const host = new URL(raw).hostname.toLowerCase();
    if (DEV_HOSTS.includes(host)) return true;
    return ALLOWED_ORIGIN_SUFFIXES.some((suffix) => host === suffix || host.endsWith(`.${suffix}`));
  } catch {
    return false;
  }
}

function clientIp(req: Request): string {
  const forwarded = req.headers['x-forwarded-for'] as string | undefined;
  return forwarded?.split(',')[0]?.trim() ?? req.socket?.remoteAddress ?? 'unknown';
}

interface CreateOrderRequest {
  planIds?: unknown;
  country?: unknown;
  reportId?: unknown;
  customerName?: unknown;
  customerPhone?: unknown;
  customerEmail?: unknown;
  intakeNotes?: unknown;
  idempotencyKey?: unknown;
}

function asTrimmedString(value: unknown, max: number): string {
  return typeof value === 'string' ? value.trim().slice(0, max) : '';
}

export default async function handler(req: Request, res: Response): Promise<void> {
  try {
    if (!originAllowed(req)) {
      res.status(403).json({ success: false, error: 'Checkout is only available from scanoraai.com.' });
      return;
    }

    const rl = checkRateLimit(clientIp(req), 10, 10 * 60 * 1000, 'razorpay-create-order');
    if (!rl.allowed) {
      res.status(429).json({ success: false, error: `Too many checkout attempts. Try again in ${rl.retryAfterSecs}s.` });
      return;
    }

    const body = (req.body ?? {}) as CreateOrderRequest;
    const resolved = resolveCheckout(body.planIds, body.country);
    if (!resolved.ok) {
      res.status(400).json({ success: false, error: resolved.error });
      return;
    }
    const checkout = resolved.value;

    const reportId = asTrimmedString(body.reportId, 128);
    const customerEmail = asTrimmedString(body.customerEmail, 255).toLowerCase();
    const customerName = asTrimmedString(body.customerName, 120);
    const customerPhone = asTrimmedString(body.customerPhone, 32);
    const intakeNotes = asTrimmedString(body.intakeNotes, 480);
    const idempotencyKey = asTrimmedString(body.idempotencyKey, 128);

    // Notes are an allowlist: these are the only keys the webhook will read.
    const notes: Record<string, string> = {
      planIds: checkout.planIds.join(','),
      tier: checkout.label,
      country: checkout.country.code,
    };
    if (customerEmail) notes.customerEmail = customerEmail;
    if (customerName) notes.customerName = customerName;
    if (customerPhone) notes.customerPhone = customerPhone;
    if (reportId) notes.reportId = reportId;
    if (intakeNotes) notes.intakeNotes = intakeNotes;

    await ensurePendingOrdersTable();

    if (idempotencyKey) {
      const existing = await findPendingOrder(idempotencyKey);
      if (existing && existing.status === 'created') {
        res.json({
          success: true,
          orderId: existing.razorpayOrderId,
          amount: existing.amountMinor,
          currency: existing.currency,
          keyId: getPublicKeyId(),
          planIds: existing.planIds.split(','),
          tier: checkout.label,
          idempotent: true,
        });
        return;
      }
    }

    const razorpay = getRazorpay();
    const order = await razorpay.orders.create({
      amount: checkout.amountMinor,
      currency: checkout.currency,
      receipt: `rcpt_${Date.now()}`,
      notes,
    });

    if (idempotencyKey) {
      try {
        await recordPendingOrder({
          idempotencyKey,
          razorpayOrderId: order.id,
          planIds: checkout.planIds.join(','),
          amountMinor: checkout.amountMinor,
          currency: checkout.currency,
        });
      } catch {
        /* idempotency is best-effort; the charge itself is already safe */
      }
    }

    res.json({
      success: true,
      orderId: order.id,
      amount: checkout.amountMinor,
      currency: checkout.currency,
      keyId: getPublicKeyId(),
      planIds: checkout.planIds,
      tier: checkout.label,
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
      error: authFailed ? 'Payment gateway authentication failed. Please contact support - checkout is temporarily unavailable.' : message,
      code: authFailed ? 'PAYMENT_GATEWAY_AUTH_FAILED' : 'PAYMENT_ORDER_FAILED', razorpayMode: diag.mode, modeMismatch: diag.modeMismatch });
  }
}
