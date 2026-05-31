/**
 * Admin credentials decryption endpoint tests.
 *
 * GET /api/admin/orders/:orderId/credentials is the most security-sensitive
 * endpoint in the app — it returns plaintext SFTP/WP creds. These tests
 * lock down the rules:
 *
 *   1. No session → 401, no DB read, no audit log entry.
 *   2. Authenticated but is_admin = 0 → 403.
 *   3. Admin + valid order with creds → 200 with decrypted fields AND
 *      exactly one new credential_audit_log row containing admin id, email,
 *      action='view_credentials', IP from x-forwarded-for, UA.
 *   4. Admin + unknown order → 404, no audit log entry.
 *   5. Admin + expired credentials (expiresAt in the past) → 410, no audit log.
 *   6. Two consecutive admin views = two audit log rows (refreshing the modal
 *      is intentionally noisy in the log; never coalesced).
 */
import { describe, it, expect, beforeEach, vi } from 'vitest';
import type { Request, Response } from 'express';

// --- Mutable mock state -------------------------------------------------

const authState: { session: null | { user: { id: string; email: string; isAdmin: boolean } } } = {
  session: null,
};

const dbState = {
  orders: [] as Array<{ id: number; siteUrl: string }>,
  credentials: [] as Array<{
    orderId: number;
    sftpHost: string | null;
    sftpPort: string | null;
    sftpUser: string | null;
    sftpPassword: string | null;
    sftpSshKey: string | null;
    wpAdminUrl: string | null;
    wpAppPassword: string | null;
    stagingUrls: string | null;
    permissionGranted: boolean;
    submittedAt: Date;
    expiresAt: Date | null;
  }>,
  auditLog: [] as Array<Record<string, unknown>>,
};

// --- Mocks --------------------------------------------------------------

vi.mock('@/lib/auth/auth', () => ({
  getAuth: () => ({
    api: {
      getSession: vi.fn(async () => authState.session),
    },
  }),
}));

vi.mock('@/lib/auth/express-adapter', () => ({
  toWebRequest: (req: Request) => ({ headers: new Headers(req.headers as Record<string, string>) }),
}));

vi.mock('../../../../db/schema.js', () => ({
  orders: { id: 'orders.id', siteUrl: 'orders.site_url' },
  siteCredentials: {
    orderId: 'site_credentials.order_id',
    sftpHost: 'h', sftpPort: 'p', sftpUser: 'u', sftpPassword: 'pw',
    sftpSshKey: 'k', wpAdminUrl: 'wu', wpAppPassword: 'wp',
    stagingUrls: 's', permissionGranted: 'pg', submittedAt: 'sa', expiresAt: 'ea',
  },
  credentialAuditLog: {},
}));

vi.mock('drizzle-orm', () => ({ eq: (a: unknown, b: unknown) => ({ __eq: [a, b] }) }));

vi.mock('../../../../db/client.js', () => {
  const select = vi.fn((projection?: Record<string, string>) => ({
    from: vi.fn((table: { id?: string; orderId?: string }) => ({
      where: vi.fn((clause: { __eq: [string, unknown] }) => ({
        limit: vi.fn(async () => {
          // Order lookup (table has .id key)
          if (table.id === 'orders.id') {
            const id = clause.__eq[1] as number;
            const m = dbState.orders.find((o) => o.id === id);
            return m ? [{ id: m.id, siteUrl: m.siteUrl }] : [];
          }
          // Credentials lookup (table has .orderId key)
          if (table.orderId === 'site_credentials.order_id') {
            const orderId = clause.__eq[1] as number;
            const m = dbState.credentials.find((c) => c.orderId === orderId);
            return m ? [m] : [];
          }
          return [];
        }),
      })),
    })),
    // projection-only chain used elsewhere isn't relevant here
    _projection: projection,
  }));
  const insert = vi.fn(() => ({
    values: vi.fn(async (row: Record<string, unknown>) => {
      dbState.auditLog.push(row);
      return { insertId: dbState.auditLog.length };
    }),
  }));
  return { db: { select, insert } };
});

// Decrypt is mocked to a deterministic transform so we can assert which fields
// were passed through without needing real keys/IVs.
vi.mock('../../../../lib/credentials-crypto.js', () => ({
  decryptField: (v: string | null | undefined) => (v ? `[dec]${v}` : ''),
}));

// --- Helpers ------------------------------------------------------------

function makeReq(orderId: string, headers: Record<string, string> = {}): Request {
  return {
    params: { orderId },
    headers: { 'x-forwarded-for': '203.0.113.5', 'user-agent': 'TestAgent/1.0', ...headers },
    socket: { remoteAddress: '127.0.0.1' },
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

function seedOrder(id: number, opts: { expired?: boolean; hasCreds?: boolean } = {}) {
  dbState.orders.push({ id, siteUrl: `https://order-${id}.test` });
  if (opts.hasCreds !== false) {
    dbState.credentials.push({
      orderId: id,
      sftpHost: 'enc_host', sftpPort: 'enc_port', sftpUser: 'enc_user',
      sftpPassword: 'enc_pw', sftpSshKey: 'enc_key',
      wpAdminUrl: 'enc_wpurl', wpAppPassword: 'enc_wppw',
      stagingUrls: 'enc_staging',
      permissionGranted: true,
      submittedAt: new Date('2026-01-01T00:00:00Z'),
      expiresAt: opts.expired
        ? new Date('2026-01-02T00:00:00Z')
        : new Date('2099-01-01T00:00:00Z'),
    });
  }
}

// --- Tests --------------------------------------------------------------

describe('GET /api/admin/orders/:orderId/credentials', () => {
  beforeEach(() => {
    authState.session = null;
    dbState.orders = [];
    dbState.credentials = [];
    dbState.auditLog = [];
  });

  it('returns 401 when unauthenticated and writes no audit log', async () => {
    seedOrder(1);
    const { default: handler } = await import('../[orderId]/credentials/GET.js');
    const res = makeRes();
    await handler(makeReq('1'), res);
    expect(res._status).toBe(401);
    expect(dbState.auditLog).toHaveLength(0);
  });

  it('returns 403 when authenticated but is_admin=false', async () => {
    seedOrder(1);
    authState.session = { user: { id: 'u_42', email: 'noob@example.com', isAdmin: false } };
    const { default: handler } = await import('../[orderId]/credentials/GET.js');
    const res = makeRes();
    await handler(makeReq('1'), res);
    expect(res._status).toBe(403);
    expect(dbState.auditLog).toHaveLength(0);
  });

  it('admin gets 200 with decrypted fields and writes one audit log entry', async () => {
    seedOrder(7);
    authState.session = { user: { id: 'u_admin', email: 'admin@example.com', isAdmin: true } };
    const { default: handler } = await import('../[orderId]/credentials/GET.js');
    const res = makeRes();
    await handler(makeReq('7'), res);

    expect(res._status).toBe(200);
    const body = res._body as { sftp: { host: string; password: string }; wordpress: { adminUrl: string }; orderId: number };
    expect(body.orderId).toBe(7);
    expect(body.sftp.host).toBe('[dec]enc_host');
    expect(body.sftp.password).toBe('[dec]enc_pw');
    expect(body.wordpress.adminUrl).toBe('[dec]enc_wpurl');

    expect(dbState.auditLog).toHaveLength(1);
    const row = dbState.auditLog[0]!;
    expect(row.orderId).toBe(7);
    expect(row.adminUserId).toBe('u_admin');
    expect(row.adminEmail).toBe('admin@example.com');
    expect(row.action).toBe('view_credentials');
    expect(row.ipAddress).toBe('203.0.113.5');
    expect(row.userAgent).toBe('TestAgent/1.0');
  });

  it('admin + non-existent order → 404 and no audit log entry', async () => {
    authState.session = { user: { id: 'u_admin', email: 'admin@example.com', isAdmin: true } };
    const { default: handler } = await import('../[orderId]/credentials/GET.js');
    const res = makeRes();
    await handler(makeReq('999'), res);
    expect(res._status).toBe(404);
    expect(dbState.auditLog).toHaveLength(0);
  });

  it('admin + expired credentials → 410 and no audit log entry', async () => {
    seedOrder(8, { expired: true });
    authState.session = { user: { id: 'u_admin', email: 'admin@example.com', isAdmin: true } };
    const { default: handler } = await import('../[orderId]/credentials/GET.js');
    const res = makeRes();
    await handler(makeReq('8'), res);
    expect(res._status).toBe(410);
    expect(dbState.auditLog).toHaveLength(0);
  });

  it('two consecutive views = two audit log rows (refresh is intentionally noisy)', async () => {
    seedOrder(9);
    authState.session = { user: { id: 'u_admin', email: 'admin@example.com', isAdmin: true } };
    const { default: handler } = await import('../[orderId]/credentials/GET.js');
    await handler(makeReq('9'), makeRes());
    await handler(makeReq('9'), makeRes());
    expect(dbState.auditLog).toHaveLength(2);
  });

  it('rejects malformed orderId with 400', async () => {
    authState.session = { user: { id: 'u_admin', email: 'admin@example.com', isAdmin: true } };
    const { default: handler } = await import('../[orderId]/credentials/GET.js');
    const res = makeRes();
    await handler(makeReq('not-a-number'), res);
    expect(res._status).toBe(400);
    expect(dbState.auditLog).toHaveLength(0);
  });
});
