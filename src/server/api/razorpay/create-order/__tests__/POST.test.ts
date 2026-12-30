/**
 * create-order: the server prices the basket, the client cannot.
 */
import { describe, it, expect, beforeEach, vi } from 'vitest';
import type { Request, Response } from 'express';

const state = {
  created: [] as Array<Record<string, unknown>>,
  rateAllowed: true,
  pending: null as null | Record<string, unknown>,
  recorded: [] as Array<Record<string, unknown>>,
  nextOrderId: 'order_test_1',
};

vi.mock('../../../../../lib/razorpay/razorpay.js', () => ({
  getRazorpay: () => ({
    orders: {
      create: vi.fn(async (payload: Record<string, unknown>) => {
        state.created.push(payload);
        return { id: state.nextOrderId, amount: payload.amount, currency: payload.currency };
      }),
    },
  }),
  getPublicKeyId: () => 'rzp_test_key_public',
  getRazorpayDiagnostics: () => ({ configured: true, mode: 'test', keyPrefixMode: 'test', modeMismatch: false, source: 'RAZORPAY_KEY_ID+RAZORPAY_KEY_SECRET' }),
}));

vi.mock('../../../../lib/rate-limiter.js', () => ({
  checkRateLimit: () => ({ allowed: state.rateAllowed, retryAfterSecs: 60 }),
}));

vi.mock('../../../../lib/pending-orders.js', () => ({
  ensurePendingOrdersTable: vi.fn(async () => {}),
  findPendingOrder: vi.fn(async () => state.pending),
  recordPendingOrder: vi.fn(async (row: Record<string, unknown>) => { state.recorded.push(row); }),
}));

function makeReq(body: unknown, headers: Record<string, string> = { origin: 'https://scanoraai.com' }): Request {
  return { body, headers, socket: { remoteAddress: '203.0.113.9' } } as unknown as Request;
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

describe('POST /api/razorpay/create-order', () => {
  beforeEach(() => {
    state.created.length = 0;
    state.recorded.length = 0;
    state.pending = null;
    state.rateAllowed = true;
    state.nextOrderId = 'order_test_1';
  });

  it('rejects a plan that is not on the allowlist', async () => {
    const { default: handler } = await import('../POST.js');
    const res = makeRes();
    await handler(makeReq({ planIds: ['hacked-99-dollar-plan'] }), res);
    expect(res._status).toBe(400);
    expect(state.created).toHaveLength(0);
  });

  it('ignores a client-supplied amount and charges the server price', async () => {
    const { default: handler } = await import('../POST.js');
    const res = makeRes();
    await handler(makeReq({ planIds: ['starter-rebuild'], country: 'US', amount: 100, currency: 'INR', tier: 'Free' }), res);
    expect(res._status).toBe(200);
    expect(state.created).toHaveLength(1);
    expect(state.created[0]!.amount).toBe(49900);
    expect(state.created[0]!.currency).toBe('USD');
  });

  it('prices the INR fixed tier as the advertised rupees, not the FX conversion', async () => {
    const { default: handler } = await import('../POST.js');
    const res = makeRes();
    await handler(makeReq({ planIds: ['pro-fix-pdf'], country: 'IN' }), res);
    expect(state.created[0]!.amount).toBe(69900);
    expect(state.created[0]!.currency).toBe('INR');
  });

  it('rejects a request from a foreign origin', async () => {
    const { default: handler } = await import('../POST.js');
    const res = makeRes();
    await handler(makeReq({ planIds: ['pro-fix-pdf'] }, { origin: 'https://evil.example' }), res);
    expect(res._status).toBe(403);
    expect(state.created).toHaveLength(0);
  });

  it('rate limits repeated checkout attempts', async () => {
    state.rateAllowed = false;
    const { default: handler } = await import('../POST.js');
    const res = makeRes();
    await handler(makeReq({ planIds: ['pro-fix-pdf'] }), res);
    expect(res._status).toBe(429);
    expect(state.created).toHaveLength(0);
  });

  it('returns the same Razorpay order for a repeated idempotency key', async () => {
    state.pending = { idempotencyKey: 'k1', razorpayOrderId: 'order_existing', planIds: 'pro-fix-pdf', amountMinor: 900, currency: 'USD', status: 'created' };
    const { default: handler } = await import('../POST.js');
    const res = makeRes();
    await handler(makeReq({ planIds: ['pro-fix-pdf'], country: 'US', idempotencyKey: 'k1' }), res);
    expect(res._status).toBe(200);
    expect(res._body.orderId).toBe('order_existing');
    expect(state.created).toHaveLength(0);
  });

  it('writes only allowlisted notes onto the Razorpay order', async () => {
    const { default: handler } = await import('../POST.js');
    const res = makeRes();
    await handler(makeReq({
      planIds: ['pro-fix-pdf'],
      country: 'US',
      reportId: 'rep_123',
      customerEmail: 'buyer@example.com',
      customerName: 'Buyer',
      intakeNotes: 'please fix',
      evil: 'x',
      notes: { tier: 'Free', amount: '1' },
    }), res);
    const notes = state.created[0]!.notes as Record<string, string>;
    expect(notes.planIds).toBe('pro-fix-pdf');
    expect(notes.reportId).toBe('rep_123');
    expect(notes.customerEmail).toBe('buyer@example.com');
    expect(notes.evil).toBeUndefined();
    expect(notes.tier).toBe('Full Fix Plan + PDF Report');
  });
});
