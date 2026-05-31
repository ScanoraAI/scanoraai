/**
 * GET /api/admin/dashboard tests.
 *
 * Covers:
 *   1. Unauthenticated → 401 (requireAdmin gate).
 *   2. Non-admin session → 403.
 *   3. Happy path → 200 with correct shape:
 *      totals, orders breakdown, revenue (totalCents, last30dCents, byDay[30]),
 *      recent.orders/users/audits, health.dbConnected.
 *   4. DB error → 500.
 *   5. byDay always has exactly 30 entries, even when DB returns no rows.
 *   6. Null DB aggregates are coerced to 0 / fallback strings.
 */
import { describe, it, expect, beforeEach, vi } from 'vitest';
import type { Request, Response } from 'express';

// ── Shared mutable state (objects — mutations visible inside vi.mock closures) ─

/**
 * authState and dbState are plain objects. vi.mock factories capture the
 * *binding* (the variable reference), but since vi.mock is hoisted the
 * variable declarations haven't run yet. However, because these are object
 * literals assigned at module scope, the factory closures capture the same
 * heap object — mutations in beforeEach are visible inside the factory.
 *
 * The key rule: NEVER reassign the variable (authState = {...}), only mutate
 * properties (authState.session = ...).
 */
const authState: {
  session: null | { user: { id: string; email: string; isAdmin: boolean } };
} = { session: null };

const dbState: {
  shouldThrow: boolean;
  callCount: number;
  userTotals: Record<string, unknown>;
  orderTotals: Record<string, unknown>;
  auditTotal: Record<string, unknown>;
  siteAuditTotal: Record<string, unknown>;
  revenueTotals: Record<string, unknown>;
  revenueByDay: Array<{ date: string; cents: number }>;
  recentOrders: Array<Record<string, unknown>>;
  recentUsers: Array<Record<string, unknown>>;
  recentAudits: Array<Record<string, unknown>>;
  dbConnected: boolean;
} = {
  shouldThrow: false,
  callCount: 0,
  userTotals: { users: 5, admins: 1, staff: 2 },
  orderTotals: { total: 10, awaiting: 3, inProgress: 2, delivered: 4, refunded: 1, priority: 1 },
  auditTotal: { n: 42 },
  siteAuditTotal: { n: 7 },
  revenueTotals: { totalCents: 500000, last30dCents: 250000, currency: 'INR' },
  revenueByDay: [],
  recentOrders: [],
  recentUsers: [],
  recentAudits: [],
  dbConnected: true,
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

vi.mock('../../../../db/client.js', () => {
  // The handler fires 9 selects in Promise.all — map position → stub.
  // dbState.callCount is reset in beforeEach so each test starts at position 0.
  const stubs = [
    () => [dbState.userTotals],      // 0: .from(user)
    () => [dbState.orderTotals],     // 1: .from(orders)
    () => [dbState.auditTotal],      // 2: .from(auditResults)
    () => [dbState.siteAuditTotal],  // 3: .from(siteAudits)
    () => [dbState.revenueTotals],   // 4: .from(orders) revenue totals
    () => dbState.revenueByDay,      // 5: .from().where().groupBy().orderBy()
    () => dbState.recentOrders,      // 6: .from().orderBy().limit()
    () => dbState.recentUsers,       // 7: .from().orderBy().limit()
    () => dbState.recentAudits,      // 8: .from().orderBy().limit()
  ];

  /**
   * Returns a lazy thenable chain.
   * The Promise is NOT created until .then() is called (i.e. when awaited).
   * This prevents unhandled rejections from chain methods that are never awaited.
   */
  const makeChain = (result: () => unknown) => {
    const exec = () => {
      if (dbState.shouldThrow) return Promise.reject(new Error('db down'));
      return Promise.resolve(result());
    };
    const obj: Record<string, unknown> & PromiseLike<unknown> = {
      then(onFulfilled: unknown, onRejected: unknown) {
        return exec().then(onFulfilled as never, onRejected as never);
      },
      catch(onRejected: unknown) {
        return exec().catch(onRejected as never);
      },
      where:   () => makeChain(result),
      groupBy: () => makeChain(result),
      orderBy: () => makeChain(result),
      limit:   () => makeChain(result),
    };
    return obj;
  };

  const select = vi.fn(() => {
    const idx = dbState.callCount++ % stubs.length;
    const stub = stubs[idx]!;
    return {
      from: vi.fn(() => makeChain(stub)),
    };
  });

  return {
    db: { select },
    testConnection: vi.fn(async () => dbState.dbConnected),
  };
});

vi.mock('../../../../db/schema.js', () => ({
  user: {
    isAdmin: 'u.is_admin', isStaff: 'u.is_staff', id: 'u.id',
    email: 'u.email', name: 'u.name', createdAt: 'u.created_at',
  },
  orders: {
    status: 'o.status', priority: 'o.priority', amountPaid: 'o.amount_paid',
    currency: 'o.currency', createdAt: 'o.created_at', id: 'o.id',
    customerEmail: 'o.customer_email', customerName: 'o.customer_name',
    siteUrl: 'o.site_url', tierName: 'o.tier_name',
  },
  auditResults: {
    id: 'ar.id', url: 'ar.url',
    overallScore: 'ar.overall_score', scannedAt: 'ar.scanned_at',
  },
  siteAudits: {},
}));

vi.mock('drizzle-orm', () => ({
  sql: Object.assign(
    (strings: TemplateStringsArray, ...vals: unknown[]) => ({ __sql: strings.join('?'), vals }),
    { raw: (s: string) => ({ __raw: s }) },
  ),
  eq:   (a: unknown, b: unknown) => ({ __eq: [a, b] }),
  desc: (col: unknown) => ({ __desc: col }),
  gte:  (col: unknown, val: unknown) => ({ __gte: [col, val] }),
}));

// ── Helpers ───────────────────────────────────────────────────────────────────

function makeReq(): Request {
  return { headers: {} } as unknown as Request;
}

function makeRes() {
  const res = {
    _status: 200 as number,
    _body: undefined as unknown,
    status(code: number) { this._status = code; return this; },
    json(body: unknown) { this._body = body; return this; },
  };
  return res as typeof res & Response;
}

// ── Tests ─────────────────────────────────────────────────────────────────────

describe('GET /api/admin/dashboard', () => {
  beforeEach(() => {
    // Reset auth
    authState.session = null;

    // Reset DB state — mutate properties, never reassign the object
    dbState.shouldThrow = false;
    dbState.callCount = 0;
    dbState.userTotals = { users: 5, admins: 1, staff: 2 };
    dbState.orderTotals = { total: 10, awaiting: 3, inProgress: 2, delivered: 4, refunded: 1, priority: 1 };
    dbState.auditTotal = { n: 42 };
    dbState.siteAuditTotal = { n: 7 };
    dbState.revenueTotals = { totalCents: 500000, last30dCents: 250000, currency: 'INR' };
    dbState.revenueByDay = [];
    dbState.recentOrders = [];
    dbState.recentUsers = [];
    dbState.recentAudits = [];
    dbState.dbConnected = true;
  });

  it('returns 401 when unauthenticated', async () => {
    const { default: handler } = await import('../GET.js');
    const res = makeRes();
    await handler(makeReq(), res as unknown as Response);
    expect(res._status).toBe(401);
  });

  it('returns 403 when authenticated but not admin', async () => {
    authState.session = { user: { id: 'u1', email: 'user@test.com', isAdmin: false } };
    const { default: handler } = await import('../GET.js');
    const res = makeRes();
    await handler(makeReq(), res as unknown as Response);
    expect(res._status).toBe(403);
  });

  it('happy path — returns 200 with correct shape', async () => {
    authState.session = { user: { id: 'u_admin', email: 'admin@test.com', isAdmin: true } };
    const { default: handler } = await import('../GET.js');
    const res = makeRes();
    await handler(makeReq(), res as unknown as Response);

    expect(res._status).toBe(200);
    const body = res._body as {
      totals: Record<string, number>;
      orders: Record<string, number>;
      revenue: { totalCents: number; last30dCents: number; currency: string; byDay: unknown[] };
      recent: { orders: unknown[]; users: unknown[]; audits: unknown[] };
      health: { dbConnected: boolean; generatedAt: string };
    };

    expect(body.totals.users).toBe(5);
    expect(body.totals.admins).toBe(1);
    expect(body.totals.staff).toBe(2);
    expect(body.totals.orders).toBe(10);
    expect(body.totals.audits).toBe(42);
    expect(body.totals.siteAudits).toBe(7);

    expect(body.orders.awaiting).toBe(3);
    expect(body.orders.inProgress).toBe(2);
    expect(body.orders.delivered).toBe(4);
    expect(body.orders.refunded).toBe(1);
    expect(body.orders.priority).toBe(1);

    expect(body.revenue.totalCents).toBe(500000);
    expect(body.revenue.last30dCents).toBe(250000);
    expect(body.revenue.currency).toBe('INR');
    expect(body.revenue.byDay).toHaveLength(30);

    expect(Array.isArray(body.recent.orders)).toBe(true);
    expect(Array.isArray(body.recent.users)).toBe(true);
    expect(Array.isArray(body.recent.audits)).toBe(true);

    expect(body.health.dbConnected).toBe(true);
    expect(typeof body.health.generatedAt).toBe('string');
  });

  it('byDay has exactly 30 entries even when DB returns no revenue rows', async () => {
    authState.session = { user: { id: 'u_admin', email: 'admin@test.com', isAdmin: true } };
    dbState.revenueByDay = [];
    const { default: handler } = await import('../GET.js');
    const res = makeRes();
    await handler(makeReq(), res as unknown as Response);
    expect(res._status).toBe(200);
    const body = res._body as { revenue: { byDay: Array<{ date: string; cents: number }> } };
    expect(body.revenue.byDay).toHaveLength(30);
    expect(body.revenue.byDay.every(d => d.cents === 0)).toBe(true);
  });

  it('returns 500 on DB error', async () => {
    authState.session = { user: { id: 'u_admin', email: 'admin@test.com', isAdmin: true } };
    dbState.shouldThrow = true;
    const { default: handler } = await import('../GET.js');
    const res = makeRes();
    await handler(makeReq(), res as unknown as Response);
    expect(res._status).toBe(500);
    expect((res._body as { error: string }).error).toMatch(/dashboard/i);
  });

  it('coerces null DB aggregates to 0 and uses USD fallback for currency', async () => {
    authState.session = { user: { id: 'u_admin', email: 'admin@test.com', isAdmin: true } };
    dbState.userTotals = { users: null, admins: null, staff: null };
    dbState.orderTotals = { total: null, awaiting: null, inProgress: null, delivered: null, refunded: null, priority: null };
    dbState.revenueTotals = { totalCents: null, last30dCents: null, currency: null };
    const { default: handler } = await import('../GET.js');
    const res = makeRes();
    await handler(makeReq(), res as unknown as Response);
    expect(res._status).toBe(200);
    const body = res._body as {
      totals: Record<string, number>;
      revenue: { totalCents: number; currency: string };
    };
    expect(body.totals.users).toBe(0);
    expect(body.totals.admins).toBe(0);
    expect(body.revenue.totalCents).toBe(0);
    expect(body.revenue.currency).toBe('USD');
  });
});
