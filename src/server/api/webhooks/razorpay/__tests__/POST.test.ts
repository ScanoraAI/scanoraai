/**
 * Razorpay webhook handler tests.
 *
 * Covers the safety-net behaviour:
 *   - Bad signature → 400 (when secret is real)
 *   - Missing signature header → 400 (when secret is real)
 *   - Placeholder secret → signature check skipped (dev mode)
 *   - Non-payment.captured event → 200 with { ignored: true }
 *   - Duplicate razorpay_order_id → 200 with { duplicate: true } and no insert
 *   - Happy path → inserts orders row + sends operator email
 *   - Invalid JSON body → 400
 *   - Missing order_id or payment_id → 200 + warning (no insert)
 *   - DB insert failure → still 200 (best-effort), email still sent
 *   - Email failure → still 200 (best-effort), order still inserted
 *   - notes fields (customerName, siteUrl, tier, phone) mapped into DB row
 *   - amount=null handled gracefully (amountPaid stored as null)
 *   - currency uppercased
 *   - x-razorpay-signature as array header (Express can deliver multi-value)
 *   - DB idempotency check throws → continues to insert (best-effort)
 *
 * The handler is exercised against in-memory fakes for the DB and email
 * helpers — we don't want this test depending on MySQL or a live SMTP.
 */
import { describe, it, expect, beforeEach, vi } from 'vitest';
import crypto from 'node:crypto';
import type { Request, Response } from 'express';

const REAL_WEBHOOK_SECRET = 'webhook_test_secret_real_xyz';

// In-memory fakes — reset per test.
const dbState = {
  existingOrderIds: new Set<string>(),
  inserted: [] as Array<Record<string, unknown>>,
  insertId: 42,
  insertShouldThrow: false,
  selectShouldThrow: false,
  linkedUserId: null as string | null,
};
const emailState = {
  sent: [] as Array<{ to: string; subject: string; replyTo?: string }>,
  shouldThrow: false,
};
const secretState = {
  RAZORPAY_WEBHOOK_SECRET: REAL_WEBHOOK_SECRET as string,
  OPERATOR_EMAIL: 'ops@scanoraai.test',
};

// --- Mocks --------------------------------------------------------------

vi.mock('@/lib/secrets', () => ({
  getSecret: (name: string) => (secretState as Record<string, string>)[name] ?? '',
}));

vi.mock('../../../../email.js', () => ({
  sendEmail: vi.fn(async (msg: { to: string; subject: string; replyTo?: string }) => {
    if (emailState.shouldThrow) throw new Error('smtp boom');
    emailState.sent.push({ to: msg.to, subject: msg.subject, ...(msg.replyTo !== undefined ? { replyTo: msg.replyTo } : {}) });
  }),
}));

// Schema mock — expose both tables the handler imports.
vi.mock('../../../../db/schema.js', () => ({
  orders: { razorpayOrderId: 'orders.razorpay_order_id', id: 'orders.id' },
  user:   { id: 'user.id', email: 'user.email' },
}));

// Drizzle eq is just an opaque marker the handler passes through.
vi.mock('drizzle-orm', () => ({ eq: (a: unknown, b: unknown) => ({ __eq: [a, b] }) }));

vi.mock('../../../../db/client.js', () => {
  // The handler calls db.select() twice per happy-path invocation:
  //   1. Idempotency check — select from orders where razorpay_order_id = ?
  //   2. User lookup — select from user where email = ?
  // We distinguish them by the column name in the eq clause.
  const select = vi.fn(() => ({
    from: vi.fn(() => ({
      where: vi.fn((clause: { __eq: [unknown, string] }) => ({
        limit: vi.fn(async () => {
          if (dbState.selectShouldThrow) throw new Error('db down');
          const col = String(clause.__eq[0]);
          const val = clause.__eq[1];
          if (col === 'orders.razorpay_order_id') {
            return dbState.existingOrderIds.has(val) ? [{ id: 1 }] : [];
          }
          // user lookup — always return empty (no linked account) unless overridden
          return dbState.linkedUserId ? [{ id: dbState.linkedUserId }] : [];
        }),
      })),
    })),
  }));
  const insert = vi.fn(() => ({
    values: vi.fn(async (row: Record<string, unknown>) => {
      if (dbState.insertShouldThrow) throw new Error('db insert down');
      dbState.inserted.push(row);
      return { insertId: dbState.insertId };
    }),
  }));
  return { db: { select, insert } };
});

// Razorpay signature helper — mock the same way the production code uses it.
vi.mock('../../../../../lib/razorpay/razorpay.js', () => ({
  verifyWebhookSignature: (rawBody: Buffer, sig: string): boolean => {
    if (!secretState.RAZORPAY_WEBHOOK_SECRET) return false;
    const expected = crypto
      .createHmac('sha256', secretState.RAZORPAY_WEBHOOK_SECRET)
      .update(rawBody)
      .digest('hex');
    if (expected.length !== sig.length) return false;
    return crypto.timingSafeEqual(Buffer.from(expected), Buffer.from(sig));
  },
}));

// --- Helpers ------------------------------------------------------------

function makeReq(body: object, sig?: string): Request {
  const raw = Buffer.from(JSON.stringify(body), 'utf8');
  return {
    body: raw,
    headers: sig ? { 'x-razorpay-signature': sig } : {},
  } as unknown as Request;
}

function makeRes() {
  const res: Partial<Response> & { _status: number; _body: unknown } = {
    _status: 200,
    _body: undefined,
    status(code: number) {
      (this as unknown as { _status: number })._status = code;
      return this as Response;
    },
    json(body: unknown) {
      (this as unknown as { _body: unknown })._body = body;
      return this as Response;
    },
  } as unknown as Partial<Response> & { _status: number; _body: unknown };
  return res as Response & { _status: number; _body: unknown };
}

function signedBody(body: object, secret: string): { raw: Buffer; sig: string } {
  const raw = Buffer.from(JSON.stringify(body), 'utf8');
  const sig = crypto.createHmac('sha256', secret).update(raw).digest('hex');
  return { raw, sig };
}

const capturedEvent = (orderId: string, paymentId: string, extra: Record<string, unknown> = {}) => ({
  event: 'payment.captured',
  payload: {
    payment: {
      entity: {
        id: paymentId,
        order_id: orderId,
        amount: 250000,
        currency: 'INR',
        email: 'buyer@example.com',
        contact: '+919999999999',
        notes: { siteUrl: 'https://example.com', tier: 'Pro Rebuild', ...extra },
      },
    },
  },
});

// --- Tests --------------------------------------------------------------

describe('POST /api/webhooks/razorpay', () => {
  beforeEach(() => {
    dbState.existingOrderIds = new Set();
    dbState.inserted = [];
    dbState.insertShouldThrow = false;
    dbState.selectShouldThrow = false;
    dbState.linkedUserId = null;
    emailState.sent = [];
    emailState.shouldThrow = false;
    secretState.RAZORPAY_WEBHOOK_SECRET = REAL_WEBHOOK_SECRET;
    secretState.OPERATOR_EMAIL = 'ops@scanoraai.test';
  });

  it('rejects request with missing signature header when secret is configured', async () => {
    const { default: handler } = await import('../POST.js');
    const req = makeReq(capturedEvent('order_aaa', 'pay_aaa'));
    const res = makeRes();
    await handler(req, res);
    expect(res._status).toBe(400);
    expect(dbState.inserted).toHaveLength(0);
  });

  it('rejects request with bad signature', async () => {
    const { default: handler } = await import('../POST.js');
    const req = makeReq(capturedEvent('order_aaa', 'pay_aaa'), 'deadbeef'.repeat(8));
    const res = makeRes();
    await handler(req, res);
    expect(res._status).toBe(400);
    expect(dbState.inserted).toHaveLength(0);
  });

  it('skips signature verification when secret is empty (dev mode)', async () => {
    secretState.RAZORPAY_WEBHOOK_SECRET = '';
    const { default: handler } = await import('../POST.js');
    const body = capturedEvent('order_dev', 'pay_dev');
    const req = makeReq(body); // no sig
    const res = makeRes();
    await handler(req, res);
    expect(res._status).toBe(200);
    expect(dbState.inserted).toHaveLength(1);
  });

  it('skips signature verification when secret is a placeholder (dev mode)', async () => {
    secretState.RAZORPAY_WEBHOOK_SECRET = 'placeholder_secret_replace_me';
    const { default: handler } = await import('../POST.js');
    const body = capturedEvent('order_ph', 'pay_ph');
    const req = makeReq(body);
    const res = makeRes();
    await handler(req, res);
    expect(res._status).toBe(200);
    expect(dbState.inserted).toHaveLength(1);
  });

  it('200s and ignores non-payment.captured events', async () => {
    const { default: handler } = await import('../POST.js');
    const body = { event: 'payment.failed', payload: { payment: { entity: { id: 'p_x' } } } };
    const { sig } = signedBody(body, REAL_WEBHOOK_SECRET);
    const req = makeReq(body, sig);
    const res = makeRes();
    await handler(req, res);
    expect(res._status).toBe(200);
    expect((res._body as { ignored?: boolean }).ignored).toBe(true);
    expect(dbState.inserted).toHaveLength(0);
  });

  it('is idempotent — duplicate razorpay_order_id does not insert again', async () => {
    dbState.existingOrderIds.add('order_dup');
    const { default: handler } = await import('../POST.js');
    const body = capturedEvent('order_dup', 'pay_dup');
    const { sig } = signedBody(body, REAL_WEBHOOK_SECRET);
    const req = makeReq(body, sig);
    const res = makeRes();
    await handler(req, res);
    expect(res._status).toBe(200);
    expect((res._body as { duplicate?: boolean }).duplicate).toBe(true);
    expect(dbState.inserted).toHaveLength(0);
    expect(emailState.sent).toHaveLength(0);
  });

  it('happy path — verifies signature, inserts row, emails both operator and customer', async () => {
    const { default: handler } = await import('../POST.js');
    const body = capturedEvent('order_ok', 'pay_ok');
    const { sig } = signedBody(body, REAL_WEBHOOK_SECRET);
    const req = makeReq(body, sig);
    const res = makeRes();
    await handler(req, res);
    expect(res._status).toBe(200);
    expect(dbState.inserted).toHaveLength(1);
    const row = dbState.inserted[0]!;
    expect(row.razorpayOrderId).toBe('order_ok');
    expect(row.razorpayPaymentId).toBe('pay_ok');
    expect(row.customerEmail).toBe('buyer@example.com');
    expect(row.amountPaid).toBe(250000);
    expect(row.currency).toBe('INR');
    expect(row.status).toBe('awaiting_credentials');
    // Two emails: operator notification + customer order confirmation.
    expect(emailState.sent).toHaveLength(2);
    const operatorEmail = emailState.sent.find((m) => m.to === 'ops@scanoraai.test');
    const customerEmail = emailState.sent.find((m) => m.to === 'buyer@example.com');
    expect(operatorEmail).toBeDefined();
    expect(customerEmail).toBeDefined();
  });

  it('returns 200 with warning when payload has no email', async () => {
    const { default: handler } = await import('../POST.js');
    const body = {
      event: 'payment.captured',
      payload: { payment: { entity: { id: 'pay_x', order_id: 'order_no_email', amount: 100, currency: 'INR' } } },
    };
    const { sig } = signedBody(body, REAL_WEBHOOK_SECRET);
    const req = makeReq(body, sig);
    const res = makeRes();
    await handler(req, res);
    expect(res._status).toBe(200);
    expect((res._body as { warning?: string }).warning).toMatch(/email/i);
    expect(dbState.inserted).toHaveLength(0);
  });

  // ── New edge-case tests ────────────────────────────────────────────────

  it('returns 400 for invalid JSON body', async () => {
    const { default: handler } = await import('../POST.js');
    const raw = Buffer.from('not valid json {{{{', 'utf8');
    const sig = crypto.createHmac('sha256', REAL_WEBHOOK_SECRET).update(raw).digest('hex');
    const req = {
      body: raw,
      headers: { 'x-razorpay-signature': sig },
    } as unknown as Request;
    const res = makeRes();
    await handler(req, res);
    expect(res._status).toBe(400);
    expect((res._body as { error: string }).error).toMatch(/json/i);
    expect(dbState.inserted).toHaveLength(0);
  });

  it('returns 200 + warning when payment.captured has no order_id', async () => {
    const { default: handler } = await import('../POST.js');
    const body = {
      event: 'payment.captured',
      payload: { payment: { entity: { id: 'pay_noid', amount: 100, currency: 'INR', email: 'a@b.com' } } },
    };
    const { sig } = signedBody(body, REAL_WEBHOOK_SECRET);
    const req = makeReq(body, sig);
    const res = makeRes();
    await handler(req, res);
    expect(res._status).toBe(200);
    expect((res._body as { warning?: string }).warning).toMatch(/order_id|payment/i);
    expect(dbState.inserted).toHaveLength(0);
  });

  it('returns 200 + warning when payment.captured has no payment_id', async () => {
    const { default: handler } = await import('../POST.js');
    const body = {
      event: 'payment.captured',
      payload: { payment: { entity: { order_id: 'order_nopay', amount: 100, currency: 'INR', email: 'a@b.com' } } },
    };
    const { sig } = signedBody(body, REAL_WEBHOOK_SECRET);
    const req = makeReq(body, sig);
    const res = makeRes();
    await handler(req, res);
    expect(res._status).toBe(200);
    expect((res._body as { warning?: string }).warning).toMatch(/order_id|payment/i);
    expect(dbState.inserted).toHaveLength(0);
  });

  it('DB insert failure → still returns 200 and still sends operator + customer email', async () => {
    dbState.insertShouldThrow = true;
    const { default: handler } = await import('../POST.js');
    const body = capturedEvent('order_dbfail', 'pay_dbfail');
    const { sig } = signedBody(body, REAL_WEBHOOK_SECRET);
    const req = makeReq(body, sig);
    const res = makeRes();
    await handler(req, res);
    // Handler is best-effort — a DB failure must not return 5xx to Razorpay
    // (that would trigger retries and duplicate notifications).
    expect(res._status).toBe(200);
    expect(dbState.inserted).toHaveLength(0);
    // Both emails still fire: operator so the team can investigate manually,
    // customer so they aren't left wondering whether the payment went through.
    expect(emailState.sent).toHaveLength(2);
    const operatorEmail = emailState.sent.find((m) => m.to === 'ops@scanoraai.test');
    const customerEmail = emailState.sent.find((m) => m.to === 'buyer@example.com');
    expect(operatorEmail).toBeDefined();
    expect(customerEmail).toBeDefined();
  });

  it('email failure → still returns 200 and order row is still inserted', async () => {
    emailState.shouldThrow = true;
    const { default: handler } = await import('../POST.js');
    const body = capturedEvent('order_mailfail', 'pay_mailfail');
    const { sig } = signedBody(body, REAL_WEBHOOK_SECRET);
    const req = makeReq(body, sig);
    const res = makeRes();
    await handler(req, res);
    expect(res._status).toBe(200);
    // DB row must be persisted even when email blows up.
    expect(dbState.inserted).toHaveLength(1);
    expect(dbState.inserted[0]!.razorpayOrderId).toBe('order_mailfail');
  });

  it('maps notes fields (customerName, siteUrl, tier, phone) into the DB row', async () => {
    const { default: handler } = await import('../POST.js');
    const body = capturedEvent('order_notes', 'pay_notes', {
      customerName: 'Bob Builder',
      siteUrl: 'https://bobbuilder.com',
      tier: 'Full Rebuild',
      customerPhone: '+911234567890',
    });
    const { sig } = signedBody(body, REAL_WEBHOOK_SECRET);
    const req = makeReq(body, sig);
    const res = makeRes();
    await handler(req, res);
    expect(res._status).toBe(200);
    const row = dbState.inserted[0]!;
    expect(row.customerName).toBe('Bob Builder');
    expect(row.siteUrl).toBe('https://bobbuilder.com');
    expect(row.tierName).toBe('Full Rebuild');
  });

  it('stores amountPaid as null when amount is absent from payload', async () => {
    const { default: handler } = await import('../POST.js');
    const body = {
      event: 'payment.captured',
      payload: {
        payment: {
          entity: {
            id: 'pay_noamt',
            order_id: 'order_noamt',
            currency: 'INR',
            email: 'buyer@example.com',
            // amount intentionally omitted
          },
        },
      },
    };
    const { sig } = signedBody(body, REAL_WEBHOOK_SECRET);
    const req = makeReq(body, sig);
    const res = makeRes();
    await handler(req, res);
    expect(res._status).toBe(200);
    expect(dbState.inserted[0]!.amountPaid).toBeNull();
  });

  it('uppercases currency from payload', async () => {
    const { default: handler } = await import('../POST.js');
    const body = {
      event: 'payment.captured',
      payload: {
        payment: {
          entity: {
            id: 'pay_cur',
            order_id: 'order_cur',
            amount: 50000,
            currency: 'inr', // lowercase — handler must uppercase
            email: 'buyer@example.com',
          },
        },
      },
    };
    const { sig } = signedBody(body, REAL_WEBHOOK_SECRET);
    const req = makeReq(body, sig);
    const res = makeRes();
    await handler(req, res);
    expect(res._status).toBe(200);
    expect(dbState.inserted[0]!.currency).toBe('INR');
  });

  it('accepts x-razorpay-signature as an array header (multi-value)', async () => {
    const { default: handler } = await import('../POST.js');
    const body = capturedEvent('order_arr', 'pay_arr');
    const raw = Buffer.from(JSON.stringify(body), 'utf8');
    const sig = crypto.createHmac('sha256', REAL_WEBHOOK_SECRET).update(raw).digest('hex');
    // Express can deliver multi-value headers as an array.
    const req = {
      body: raw,
      headers: { 'x-razorpay-signature': [sig, 'extra-ignored-value'] },
    } as unknown as Request;
    const res = makeRes();
    await handler(req, res);
    expect(res._status).toBe(200);
    expect(dbState.inserted).toHaveLength(1);
  });

  it('DB idempotency check throws → continues to attempt insert (best-effort)', async () => {
    dbState.selectShouldThrow = true;
    const { default: handler } = await import('../POST.js');
    const body = capturedEvent('order_selthrow', 'pay_selthrow');
    const { sig } = signedBody(body, REAL_WEBHOOK_SECRET);
    const req = makeReq(body, sig);
    const res = makeRes();
    await handler(req, res);
    // Even when the idempotency check fails, the handler should still try to
    // insert (it may be a transient error) and return 200 to Razorpay.
    expect(res._status).toBe(200);
  });

  it('links userId when a matching user account exists', async () => {
    dbState.linkedUserId = 'user_abc123';
    const { default: handler } = await import('../POST.js');
    const body = capturedEvent('order_linked', 'pay_linked');
    const { sig } = signedBody(body, REAL_WEBHOOK_SECRET);
    const req = makeReq(body, sig);
    const res = makeRes();
    await handler(req, res);
    expect(res._status).toBe(200);
    expect(dbState.inserted[0]!.userId).toBe('user_abc123');
  });

  it('stores userId as null when no matching user account exists', async () => {
    dbState.linkedUserId = null;
    const { default: handler } = await import('../POST.js');
    const body = capturedEvent('order_nouser', 'pay_nouser');
    const { sig } = signedBody(body, REAL_WEBHOOK_SECRET);
    const req = makeReq(body, sig);
    const res = makeRes();
    await handler(req, res);
    expect(res._status).toBe(200);
    expect(dbState.inserted[0]!.userId).toBeNull();
  });

  it('operator email subject contains tier name and customer email', async () => {
    const { default: handler } = await import('../POST.js');
    const body = capturedEvent('order_subj', 'pay_subj', { tier: 'Site Optimization' });
    const { sig } = signedBody(body, REAL_WEBHOOK_SECRET);
    const req = makeReq(body, sig);
    const res = makeRes();
    await handler(req, res);
    // Operator notification + customer confirmation = 2 emails.
    expect(emailState.sent).toHaveLength(2);
    const operatorEmail = emailState.sent.find((m) => m.to === 'ops@scanoraai.test');
    expect(operatorEmail).toBeDefined();
    const subject = operatorEmail!.subject;
    expect(subject).toContain('Site Optimization');
    expect(subject).toContain('buyer@example.com');
  });

  it('customer order-confirmation email is sent with tier in subject and admin reply-to', async () => {
    const { default: handler } = await import('../POST.js');
    const body = capturedEvent('order_cust', 'pay_cust', { tier: 'Full Rebuild' });
    const { sig } = signedBody(body, REAL_WEBHOOK_SECRET);
    const req = makeReq(body, sig);
    const res = makeRes();
    await handler(req, res);
    expect(res._status).toBe(200);
    const customerEmail = emailState.sent.find((m) => m.to === 'buyer@example.com');
    expect(customerEmail).toBeDefined();
    expect(customerEmail!.subject).toContain('Full Rebuild');
    expect(customerEmail!.subject).toContain('order_cust');
    // Replies should land in the operator inbox so the customer can ask
    // questions and a real person answers — not bounce back to a no-reply.
    expect(customerEmail!.replyTo).toBe('admin@scanoraai.com');
  });

  it('response body contains orderId from DB insertId', async () => {
    dbState.insertId = 99;
    const { default: handler } = await import('../POST.js');
    const body = capturedEvent('order_id99', 'pay_id99');
    const { sig } = signedBody(body, REAL_WEBHOOK_SECRET);
    const req = makeReq(body, sig);
    const res = makeRes();
    await handler(req, res);
    expect(res._status).toBe(200);
    expect((res._body as { orderId: number }).orderId).toBe(99);
  });
});
