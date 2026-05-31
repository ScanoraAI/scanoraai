/**
 * GET /api/admin/users tests.
 *
 * Covers:
 *   1. Unauthenticated → 401.
 *   2. Non-admin → 403.
 *   3. Happy path → 200 with users array containing expected fields.
 *   4. Empty users table → 200 with empty array.
 *   5. Response includes role flags (isAdmin, isStaff) and emailVerified.
 */
import { describe, it, expect, beforeEach, vi } from 'vitest';
import type { Request, Response } from 'express';

// ── Mutable state ─────────────────────────────────────────────────────────────

const authState: {
  session: null | { user: { id: string; email: string; isAdmin: boolean } };
} = { session: null };

const dbState = {
  users: [] as Array<{
    id: string; name: string; email: string;
    isAdmin: boolean; isStaff: boolean;
    emailVerified: boolean; createdAt: Date;
  }>,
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
  user: {
    id: 'u.id', name: 'u.name', email: 'u.email',
    isAdmin: 'u.is_admin', isStaff: 'u.is_staff',
    emailVerified: 'u.email_verified', createdAt: 'u.created_at',
  },
}));

vi.mock('drizzle-orm', () => ({
  desc: (col: unknown) => ({ __desc: col }),
}));

vi.mock('../../../../db/client.js', () => ({
  db: {
    select: vi.fn(() => ({
      from: vi.fn(() => ({
        orderBy: vi.fn(async () => dbState.users),
      })),
    })),
  },
}));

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

describe('GET /api/admin/users', () => {
  beforeEach(() => {
    authState.session = null;
    dbState.users = [];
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

  it('returns 200 with empty users array when table is empty', async () => {
    authState.session = { user: { id: 'u_admin', email: 'admin@test.com', isAdmin: true } };
    const { default: handler } = await import('../GET.js');
    const res = makeRes();
    await handler(makeReq(), res);
    expect(res._status).toBe(200);
    const body = res._body as { users: unknown[] };
    expect(body.users).toHaveLength(0);
  });

  it('returns all users with expected fields', async () => {
    authState.session = { user: { id: 'u_admin', email: 'admin@test.com', isAdmin: true } };
    dbState.users = [
      { id: 'u1', name: 'Alice', email: 'alice@test.com', isAdmin: false, isStaff: false, emailVerified: true, createdAt: new Date('2026-01-01') },
      { id: 'u2', name: 'Bob',   email: 'bob@test.com',   isAdmin: true,  isStaff: false, emailVerified: true, createdAt: new Date('2026-01-02') },
      { id: 'u3', name: 'Carol', email: 'carol@test.com', isAdmin: false, isStaff: true,  emailVerified: false, createdAt: new Date('2026-01-03') },
    ];
    const { default: handler } = await import('../GET.js');
    const res = makeRes();
    await handler(makeReq(), res);
    expect(res._status).toBe(200);
    const body = res._body as { users: Array<{ id: string; email: string; isAdmin: boolean; isStaff: boolean; emailVerified: boolean }> };
    expect(body.users).toHaveLength(3);

    const alice = body.users.find(u => u.id === 'u1')!;
    expect(alice.email).toBe('alice@test.com');
    expect(alice.isAdmin).toBe(false);
    expect(alice.isStaff).toBe(false);
    expect(alice.emailVerified).toBe(true);

    const bob = body.users.find(u => u.id === 'u2')!;
    expect(bob.isAdmin).toBe(true);

    const carol = body.users.find(u => u.id === 'u3')!;
    expect(carol.isStaff).toBe(true);
    expect(carol.emailVerified).toBe(false);
  });

  it('response shape has a users key (not a bare array)', async () => {
    authState.session = { user: { id: 'u_admin', email: 'admin@test.com', isAdmin: true } };
    const { default: handler } = await import('../GET.js');
    const res = makeRes();
    await handler(makeReq(), res);
    expect(res._body).toHaveProperty('users');
    expect(Array.isArray((res._body as { users: unknown[] }).users)).toBe(true);
  });
});
