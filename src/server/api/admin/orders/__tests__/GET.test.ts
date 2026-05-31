/**
 * GET /api/admin/orders tests.
 *
 * Covers:
 *   1. Unauthenticated → 401.
 *   2. Non-admin → 403.
 *   3. Happy path → 200 with orders array; each order has credentialStatus.
 *   4. credentialStatus = 'pending' when no credentials row exists.
 *   5. credentialStatus = 'received' when credentials exist and not expired.
 *   6. credentialStatus = 'expired' when expiresAt is in the past.
 *   7. Empty orders table → 200 with empty array.
 */
import { describe, it, expect, beforeEach, vi } from 'vitest';
import type { Request, Response } from 'express';

// ── Mutable state ─────────────────────────────────────────────────────────────

const authState: {
  session: null | { user: { id: string; email: string; isAdmin: boolean } };
} = { session: null };

const dbState = {
  orders: [] as Array<{ id: number; siteUrl: string; status: string; createdAt: Date }>,
  credentials: [] as Array<{ orderId: number; submittedAt: Date; expiresAt: Date | null }>,
};

// ── Mocks ─────────────────────────────────────────────────────────────────────

vi.mock('@/lib/auth/auth', () => ({
  getAuth: () => ({
    api: { getSession: vi.fn(async () => authState.session) },
  }),
}));

vi.mock('@/lib/auth/express-adapter', () => ({
  toWebRequest: (req: Request) => ({ headers: new Headers(req.headers as Record<string, string>) }),
}));

vi.mock('../../../../admin-middleware.js', () => ({
  requireAdmin: vi.fn(async (_req: Request, res: Response) => {
    if (!authState.session) {
      res.status(401).json({ error: 'Authentication required.' });
      return null;
    }
    if (!authState.session.user.isAdmin) {
      res.status(403).json({ error: 'Admin access required.' });
      return null;
    }
    return { userId: authState.session.user.id, email: authState.session.user.email, isAdmin: true };
  }),
}));

vi.mock('../../../../db/schema.js', () => ({
  orders: { id: 'orders.id', createdAt: 'orders.created_at' },
  siteCredentials: { orderId: 'sc.order_id', submittedAt: 'sc.submitted_at', expiresAt: 'sc.expires_at' },
}));

vi.mock('drizzle-orm', () => ({
  eq: (a: unknown, b: unknown) => ({ __eq: [a, b] }),
  desc: (col: unknown) => ({ __desc: col }),
}));

// Track call count externally so beforeEach can reset it.
let ordersSelectCallCount = 0;

vi.mock('../../../../db/client.js', () => {
  const select = vi.fn(() => {
    const idx = ordersSelectCallCount++;
    return {
      from: vi.fn(() => {
        if (idx % 2 === 0) {
          // Odd calls: orders table — handler chains .orderBy()
          return {
            orderBy: vi.fn(async () => dbState.orders),
          };
        }
        // Even calls: siteCredentials table — handler awaits .from() directly
        return Promise.resolve(dbState.credentials);
      }),
    };
  });
  return { db: { select } };
});

// ── Helpers ───────────────────────────────────────────────────────────────────

function makeReq(): Request {
  return { headers: {} } as unknown as Request;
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

// ── Tests ─────────────────────────────────────────────────────────────────────

describe('GET /api/admin/orders', () => {
  beforeEach(() => {
    authState.session = null;
    ordersSelectCallCount = 0;
    dbState.orders = [];
    dbState.credentials = [];
  });

  it('returns 401 when unauthenticated', async () => {
    const { default: handler } = await import('../GET.js');
    const res = makeRes();
    await handler(makeReq(), res);
    expect(res._status).toBe(401);
  });

  it('returns 403 when authenticated but not admin', async () => {
    authState.session = { user: { id: 'u1', email: 'user@test.com', isAdmin: false } };
    const { default: handler } = await import('../GET.js');
    const res = makeRes();
    await handler(makeReq(), res);
    expect(res._status).toBe(403);
  });

  it('returns 200 with empty orders array when table is empty', async () => {
    authState.session = { user: { id: 'u_admin', email: 'admin@test.com', isAdmin: true } };
    const { default: handler } = await import('../GET.js');
    const res = makeRes();
    await handler(makeReq(), res);
    expect(res._status).toBe(200);
    const body = res._body as { orders: unknown[] };
    expect(body.orders).toHaveLength(0);
  });

  it('credentialStatus = pending when no credentials row exists', async () => {
    authState.session = { user: { id: 'u_admin', email: 'admin@test.com', isAdmin: true } };
    dbState.orders = [{ id: 1, siteUrl: 'https://a.com', status: 'awaiting_credentials', createdAt: new Date() }];
    dbState.credentials = []; // no creds
    const { default: handler } = await import('../GET.js');
    const res = makeRes();
    await handler(makeReq(), res);
    const body = res._body as { orders: Array<{ id: number; credentialStatus: string }> };
    expect(body.orders[0]!.credentialStatus).toBe('pending');
  });

  it('credentialStatus = received when credentials exist and not expired', async () => {
    authState.session = { user: { id: 'u_admin', email: 'admin@test.com', isAdmin: true } };
    dbState.orders = [{ id: 2, siteUrl: 'https://b.com', status: 'in_progress', createdAt: new Date() }];
    dbState.credentials = [{
      orderId: 2,
      submittedAt: new Date('2026-01-01'),
      expiresAt: new Date('2099-01-01'),
    }];
    const { default: handler } = await import('../GET.js');
    const res = makeRes();
    await handler(makeReq(), res);
    const body = res._body as { orders: Array<{ id: number; credentialStatus: string }> };
    expect(body.orders[0]!.credentialStatus).toBe('received');
  });

  it('credentialStatus = expired when expiresAt is in the past', async () => {
    authState.session = { user: { id: 'u_admin', email: 'admin@test.com', isAdmin: true } };
    dbState.orders = [{ id: 3, siteUrl: 'https://c.com', status: 'in_progress', createdAt: new Date() }];
    dbState.credentials = [{
      orderId: 3,
      submittedAt: new Date('2026-01-01'),
      expiresAt: new Date('2020-01-01'), // past
    }];
    const { default: handler } = await import('../GET.js');
    const res = makeRes();
    await handler(makeReq(), res);
    const body = res._body as { orders: Array<{ id: number; credentialStatus: string }> };
    expect(body.orders[0]!.credentialStatus).toBe('expired');
  });

  it('handles multiple orders with mixed credential statuses', async () => {
    authState.session = { user: { id: 'u_admin', email: 'admin@test.com', isAdmin: true } };
    dbState.orders = [
      { id: 10, siteUrl: 'https://no-creds.com', status: 'awaiting_credentials', createdAt: new Date() },
      { id: 11, siteUrl: 'https://has-creds.com', status: 'in_progress', createdAt: new Date() },
      { id: 12, siteUrl: 'https://expired.com', status: 'in_progress', createdAt: new Date() },
    ];
    dbState.credentials = [
      { orderId: 11, submittedAt: new Date(), expiresAt: new Date('2099-01-01') },
      { orderId: 12, submittedAt: new Date(), expiresAt: new Date('2020-01-01') },
    ];
    const { default: handler } = await import('../GET.js');
    const res = makeRes();
    await handler(makeReq(), res);
    const body = res._body as { orders: Array<{ id: number; credentialStatus: string }> };
    expect(body.orders).toHaveLength(3);
    const byId = Object.fromEntries(body.orders.map(o => [o.id, o.credentialStatus]));
    expect(byId[10]).toBe('pending');
    expect(byId[11]).toBe('received');
    expect(byId[12]).toBe('expired');
  });
});
