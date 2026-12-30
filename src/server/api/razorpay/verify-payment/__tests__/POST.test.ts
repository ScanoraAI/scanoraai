/**
 * verify-payment: money and identity come from Razorpay, never from the body.
 */
import { describe, it, expect, beforeEach, vi } from 'vitest';
import type { Request, Response } from 'express';

const state = {
  sigOk: true,
  order: {} as Record<string, unknown>,
  payment: {} as Record<string, unknown>,
  existing: false,
  inserted: [] as Array<Record<string, unknown>>,
  insertThrows: false,
};

vi.mock('../../../../../lib/razorpay/razorpay.js', () => ({
  verifyPaymentSignature: () => state.sigOk,
  getRazorpay: () => ({
    orders: { fetch: vi.fn(async () => state.order) },
    payments: { fetch: vi.fn(async () => state.payment) },
  }),
}));

vi.mock('drizzle-orm', () => ({
  eq: (a: unknown, b: unknown) => ({ __eq: [a, b] }),
  sql: (strings: TemplateStringsArray, ...values: unknown[]) => ({ __sql: String.raw(strings, ...values) }),
}));

vi.mock('../../../../db/schema.js', () => ({
  orders: { razorpayOrderId: 'orders.razorpay_order_id', id: 'orders.id', reportId: 'orders.report_id', customerEmail: 'orders.customer_email', status: 'orders.status' },
  user: { id: 'user.id', email: 'user.email' },
}));

vi.mock('../../../../db/client.js', () => ({
  db: {
    select: () => ({
      from: () => ({
        where: () => ({
          limit: async () => (state.existing ? [{ id: 7 }] : []),
        }),
      }),
    }),
    insert: () => ({
      values: async (row: Record<string, unknown>) => {
        if (state.insertThrows) throw new Error('db insert down');
        state.inserted.push(row);
        return { insertId: 99 };
      },
    }),
  },
}));

vi.mock('../../../../user-session.js', () => ({ getCurrentUser: async () => null }));
vi.mock('../../../../lib/pending-orders.js', () => ({
  markPendingPaid: vi.fn(async () => {}),
  ensureOrdersReportColumn: vi.fn(async () => {}),
}));
vi.mock('../../../../lib/unlock-token.js', () => ({ issueUnlockToken: () => 'signed-token' }));
vi.mock('../../../../email.js', () => ({ sendEmail: vi.fn(async () => {}) }));
vi.mock('../../../../order-emails.js', () => ({ sendCustomerOrderConfirmation: vi.fn(async () => {}) }));
vi.mock('@/lib/secrets', () => ({ getSecret: (name: string) => (name === 'OPERATOR_EMAIL' ? 'ops@scanoraai.test' : '') }));

function makeReq(body: unknown): Request {
  return { body, headers: {}, socket: { remoteAddress: '203.0.113.9' } } as unknown as Request;
}
function makeRes() {
  const res: Partial<Response> & { _status: number; _body: any } = {
    _status: 200,
    _body: undefined,
    status(code: number) { this._status = code; return this as Response; },
    json(payload: unknown) { this._body = payload; return this as Response; },
  };
  return res as typeof res & Response;
}

const VALID_BODY = {
  razorpay_order_id: 'order_1',
  razorpay_payment_id: 'pay_1',
  razorpay_signature: 'sig_1',
};

describe('POST /api/razorpay/verify-payment', () => {
  beforeEach(() => {
    state.sigOk = true;
    state.existing = false;
    state.insertThrows = false;
    state.inserted.length = 0;
    state.order = {
      id: 'order_1',
      amount: 49900,
      currency: 'USD',
      notes: { planIds: 'starter-rebuild', country: 'US', customerEmail: 'buyer@example.com', customerName: 'Real Buyer', reportId: 'rep_1' },
    };
    state.payment = { id: 'pay_1', order_id: 'order_1', amount: 49900, currency: 'USD', status: 'captured', email: 'buyer@example.com' };
  });

  it('ignores forged amount, tier and email in the request body', async () => {
    const { default: handler } = await import('../POST.js');
    const res = makeRes();
    await handler(makeReq({
      ...VALID_BODY,
      amount: 900,
      currency: 'INR',
      tier: 'Full Fix Plan',
      customerEmail: 'attacker@evil.example',
      customerName: 'Attacker',
    }), res);
    expect(res._status).toBe(200);
    expect(state.inserted).toHaveLength(1);
    const row = state.inserted[0]!;
    expect(row.amountPaid).toBe(49900);
    expect(row.currency).toBe('USD');
    expect(row.tierName).toBe('Site Optimization');
    expect(row.customerEmail).toBe('buyer@example.com');
    expect(row.customerName).toBe('Real Buyer');
  });

  it('refuses a payment that belongs to a different order', async () => {
    state.payment = { id: 'pay_1', order_id: 'order_other', amount: 49900, status: 'captured' };
    const { default: handler } = await import('../POST.js');
    const res = makeRes();
    await handler(makeReq(VALID_BODY), res);
    expect(res._status).toBe(400);
    expect(state.inserted).toHaveLength(0);
  });

  it('refuses when the paid amount does not match the order amount', async () => {
    state.payment = { id: 'pay_1', order_id: 'order_1', amount: 900, status: 'captured' };
    const { default: handler } = await import('../POST.js');
    const res = makeRes();
    await handler(makeReq(VALID_BODY), res);
    expect(res._status).toBe(400);
    expect(state.inserted).toHaveLength(0);
  });

  it('refuses an order the checkout did not create (no plan notes)', async () => {
    state.order = { id: 'order_1', amount: 49900, currency: 'USD', notes: {} };
    const { default: handler } = await import('../POST.js');
    const res = makeRes();
    await handler(makeReq(VALID_BODY), res);
    expect(res._status).toBe(400);
    expect(state.inserted).toHaveLength(0);
  });

  it('refuses when the order amount drifted from the allowlisted price', async () => {
    state.order = {
      id: 'order_1', amount: 100, currency: 'USD',
      notes: { planIds: 'starter-rebuild', country: 'US', customerEmail: 'buyer@example.com' },
    };
    state.payment = { id: 'pay_1', order_id: 'order_1', amount: 100, status: 'captured' };
    const { default: handler } = await import('../POST.js');
    const res = makeRes();
    await handler(makeReq(VALID_BODY), res);
    expect(res._status).toBe(400);
    expect(state.inserted).toHaveLength(0);
  });

  it('returns 503 when the order cannot be recorded', async () => {
    state.insertThrows = true;
    const { default: handler } = await import('../POST.js');
    const res = makeRes();
    await handler(makeReq(VALID_BODY), res);
    expect(res._status).toBe(503);
  });

  it('is idempotent for an order that already has a row', async () => {
    state.existing = true;
    const { default: handler } = await import('../POST.js');
    const res = makeRes();
    await handler(makeReq(VALID_BODY), res);
    expect(res._status).toBe(200);
    expect(res._body.duplicate).toBe(true);
    expect(state.inserted).toHaveLength(0);
  });

  it('returns a signed unlock token bound to the report', async () => {
    const { default: handler } = await import('../POST.js');
    const res = makeRes();
    await handler(makeReq(VALID_BODY), res);
    expect(res._body.unlockToken).toBe('signed-token');
  });
});
