/**
 * GET /api/admin/subscribers tests.
 *
 * Covers:
 *   1. Unauthenticated (no session) → 401.
 *   2. Authenticated but not admin → 403.
 *   3. Happy path → 200 with { subscribers, total } sorted newest-first.
 *   4. Empty store → 200 with empty array and total: 0.
 *   5. Store file missing (first run) → 200 with empty array (graceful).
 *   6. Store file contains malformed JSON → 200 with empty array (graceful).
 *   7. Subscribers are returned newest-first regardless of file order.
 *   8. total always equals subscribers.length.
 *   9. Single subscriber — total is 1 and email is preserved exactly.
 */
import { describe, it, expect, beforeEach, vi } from 'vitest';
import type { Request, Response } from 'express';

// ── Shared mutable state ───────────────────────────────────────────────────────

/**
 * adminState controls what requireAdmin returns.
 * null  → sends 401 and returns null (unauthenticated)
 * false → sends 403 and returns null (not admin)
 * true  → returns AdminUser object (admin OK)
 */
const adminState: { result: 'unauthed' | 'forbidden' | 'ok' } = { result: 'unauthed' };

interface StoredSubscriber {
  email: string;
  subscribedAt: string;
}

const fsState: {
  fileContent: string | null;  // null = ENOENT
  shouldThrow: boolean;
} = {
  fileContent: null,
  shouldThrow: false,
};

// ── Mocks ─────────────────────────────────────────────────────────────────────

vi.mock('../../../../admin-middleware.js', () => ({
  requireAdmin: vi.fn(async (_req: Request, res: Response) => {
    if (adminState.result === 'unauthed') {
      res.status(401).json({ error: 'Authentication required.' });
      return null;
    }
    if (adminState.result === 'forbidden') {
      res.status(403).json({ error: 'Admin access required.' });
      return null;
    }
    return { userId: 'admin1', email: 'admin@test.com', isAdmin: true };
  }),
}));

vi.mock('node:fs', () => {
  const readFile = vi.fn(async (_path: string) => {
    if (fsState.shouldThrow) throw new Error('unexpected fs error');
    if (fsState.fileContent === null) {
      const err = Object.assign(new Error('ENOENT'), { code: 'ENOENT' });
      throw err;
    }
    return fsState.fileContent;
  });
  const promises = { readFile };
  return { default: { promises }, promises };
});

// ── Helpers ───────────────────────────────────────────────────────────────────

function makeReq(): Request {
  return { headers: {} } as unknown as Request;
}

function makeRes() {
  const res = {
    _status: 200,
    _body: undefined as unknown,
    status(code: number) { this._status = code; return this; },
    json(body: unknown) { this._body = body; return this; },
  };
  return res as typeof res & Response;
}

function sub(email: string, daysAgo: number): StoredSubscriber {
  const d = new Date(Date.now() - daysAgo * 86400_000);
  return { email, subscribedAt: d.toISOString() };
}

// ── Tests ─────────────────────────────────────────────────────────────────────

describe('GET /api/admin/subscribers', () => {
  beforeEach(() => {
    adminState.result = 'unauthed';
    fsState.fileContent = null;
    fsState.shouldThrow = false;
  });

  it('returns 401 when there is no session', async () => {
    adminState.result = 'unauthed';
    const { default: handler } = await import('../GET.js');
    const res = makeRes();
    await handler(makeReq(), res);
    expect(res._status).toBe(401);
    expect((res._body as { error: string }).error).toMatch(/auth/i);
  });

  it('returns 403 when session user is not admin', async () => {
    adminState.result = 'forbidden';
    const { default: handler } = await import('../GET.js');
    const res = makeRes();
    await handler(makeReq(), res);
    expect(res._status).toBe(403);
    expect((res._body as { error: string }).error).toMatch(/admin/i);
  });

  it('returns 200 with empty array when store file does not exist yet', async () => {
    adminState.result = 'ok';
    fsState.fileContent = null; // triggers ENOENT
    const { default: handler } = await import('../GET.js');
    const res = makeRes();
    await handler(makeReq(), res);
    expect(res._status).toBe(200);
    const body = res._body as { subscribers: StoredSubscriber[]; total: number };
    expect(body.subscribers).toEqual([]);
    expect(body.total).toBe(0);
  });

  it('returns 200 with empty array when store file is empty JSON array', async () => {
    adminState.result = 'ok';
    fsState.fileContent = '[]';
    const { default: handler } = await import('../GET.js');
    const res = makeRes();
    await handler(makeReq(), res);
    expect(res._status).toBe(200);
    const body = res._body as { subscribers: StoredSubscriber[]; total: number };
    expect(body.subscribers).toHaveLength(0);
    expect(body.total).toBe(0);
  });

  it('returns 200 with empty array when store file contains malformed JSON', async () => {
    adminState.result = 'ok';
    fsState.fileContent = 'not valid json {{{{';
    const { default: handler } = await import('../GET.js');
    const res = makeRes();
    await handler(makeReq(), res);
    expect(res._status).toBe(200);
    const body = res._body as { subscribers: StoredSubscriber[]; total: number };
    expect(body.subscribers).toEqual([]);
    expect(body.total).toBe(0);
  });

  it('happy path — returns all subscribers with correct shape', async () => {
    adminState.result = 'ok';
    const subs: StoredSubscriber[] = [
      sub('alice@example.com', 5),
      sub('bob@example.com', 2),
      sub('carol@example.com', 10),
    ];
    fsState.fileContent = JSON.stringify(subs);
    const { default: handler } = await import('../GET.js');
    const res = makeRes();
    await handler(makeReq(), res);
    expect(res._status).toBe(200);
    const body = res._body as { subscribers: StoredSubscriber[]; total: number };
    expect(body.total).toBe(3);
    expect(body.subscribers).toHaveLength(3);
    for (const s of body.subscribers) {
      expect(s.email).toBeTruthy();
      expect(s.subscribedAt).toBeTruthy();
    }
  });

  it('returns subscribers sorted newest-first regardless of file order', async () => {
    adminState.result = 'ok';
    const subs: StoredSubscriber[] = [
      sub('oldest@example.com', 30),
      sub('middle@example.com', 10),
      sub('newest@example.com', 1),
    ];
    fsState.fileContent = JSON.stringify(subs);
    const { default: handler } = await import('../GET.js');
    const res = makeRes();
    await handler(makeReq(), res);
    expect(res._status).toBe(200);
    const body = res._body as { subscribers: StoredSubscriber[]; total: number };
    expect(body.subscribers[0]!.email).toBe('newest@example.com');
    expect(body.subscribers[1]!.email).toBe('middle@example.com');
    expect(body.subscribers[2]!.email).toBe('oldest@example.com');
  });

  it('total always equals subscribers.length', async () => {
    adminState.result = 'ok';
    const subs: StoredSubscriber[] = [
      sub('a@test.com', 1), sub('b@test.com', 2), sub('c@test.com', 3),
      sub('d@test.com', 4), sub('e@test.com', 5),
    ];
    fsState.fileContent = JSON.stringify(subs);
    const { default: handler } = await import('../GET.js');
    const res = makeRes();
    await handler(makeReq(), res);
    const body = res._body as { subscribers: StoredSubscriber[]; total: number };
    expect(body.total).toBe(body.subscribers.length);
  });

  it('single subscriber — total is 1 and email is preserved exactly', async () => {
    adminState.result = 'ok';
    fsState.fileContent = JSON.stringify([sub('solo@example.com', 0)]);
    const { default: handler } = await import('../GET.js');
    const res = makeRes();
    await handler(makeReq(), res);
    const body = res._body as { subscribers: StoredSubscriber[]; total: number };
    expect(body.total).toBe(1);
    expect(body.subscribers[0]!.email).toBe('solo@example.com');
  });
});
