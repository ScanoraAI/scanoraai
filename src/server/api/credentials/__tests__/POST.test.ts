/**
 * Credentials intake API tests.
 *
 * The intake endpoint is the customer-facing "submit my SFTP password" form.
 * We verify:
 *   1. Missing orderId → 400.
 *   2. Unknown orderId → 404.
 *   3. permissionGranted not true → 400 (legal record requirement).
 *   4. Happy path → encrypts every sensitive field before storing,
 *      flips order to in_progress, sends operator notification,
 *      and the operator email contains NO credential values (only metadata).
 *   5. DB insert throws → 500 (outer try/catch).
 *   6. Email failure → still returns 200 (inner try/catch — email is best-effort).
 *   7. sftpPort is truncated to 16 chars (varchar(16) column).
 *   8. expiresAt is set to ~90 days from now.
 *   9. Empty/whitespace-only fields are stored as null (encryptField contract).
 */
import { describe, it, expect, beforeEach, vi } from 'vitest';
import type { Request, Response } from 'express';

// --- State shared across mocks ------------------------------------------

const dbState = {
  orders: [] as Array<{ id: number; razorpayOrderId: string; siteUrl: string; customerName: string | null; customerEmail: string }>,
  insertedCreds: [] as Array<Record<string, unknown>>,
  updatedOrders: [] as Array<{ id: number; patch: Record<string, unknown> }>,
  insertShouldThrow: false,
};
const emailState = {
  sent: [] as Array<{ to: string; subject: string; html?: string; text?: string }>,
  shouldThrow: false,
};
const secretState = {
  BETTER_AUTH_SECRET: 'crypto_test_secret_long_value_xxxxxx',
  OPERATOR_EMAIL: 'ops@scanoraai.test',
};

// --- Mocks --------------------------------------------------------------

vi.mock('@/lib/secrets', () => ({
  getSecret: (name: string) => (secretState as Record<string, string>)[name] ?? '',
}));

vi.mock('../../../email.js', () => ({
  sendEmail: vi.fn(async (msg: { to: string; subject: string; html?: string; text?: string }) => {
    if (emailState.shouldThrow) throw new Error('smtp boom');
    emailState.sent.push(msg);
  }),
}));

vi.mock('../../../db/schema.js', () => ({
  orders: { id: 'orders.id', razorpayOrderId: 'orders.razorpay_order_id' },
  siteCredentials: { orderId: 'site_credentials.order_id' },
}));

vi.mock('drizzle-orm', () => ({ eq: (a: unknown, b: unknown) => ({ __eq: [a, b] }) }));

vi.mock('../../../db/client.js', () => {
  const select = vi.fn(() => ({
    from: vi.fn(() => ({
      where: vi.fn((clause: { __eq: [string, unknown] }) => ({
        limit: vi.fn(async () => {
          const [, val] = clause.__eq;
          if (clause.__eq[0] === 'orders.razorpay_order_id') {
            const m = dbState.orders.find((o) => o.razorpayOrderId === val);
            return m ? [m] : [];
          }
          if (clause.__eq[0] === 'orders.id') {
            const m = dbState.orders.find((o) => o.id === val);
            return m ? [m] : [];
          }
          return [];
        }),
      })),
    })),
  }));
  const insert = vi.fn(() => ({
    values: vi.fn(async (row: Record<string, unknown>) => {
      if (dbState.insertShouldThrow) throw new Error('db insert boom');
      dbState.insertedCreds.push(row);
      return { insertId: 1 };
    }),
  }));
  const update = vi.fn(() => ({
    set: vi.fn((patch: Record<string, unknown>) => ({
      where: vi.fn(async (clause: { __eq: [string, number] }) => {
        dbState.updatedOrders.push({ id: clause.__eq[1], patch });
      }),
    })),
  }));
  return { db: { select, insert, update } };
});

// --- Helpers ------------------------------------------------------------

function makeReq(body: Record<string, unknown>): Request {
  return { body, headers: {} } as unknown as Request;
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

// --- Tests --------------------------------------------------------------

describe('POST /api/credentials', () => {
  beforeEach(() => {
    dbState.orders = [
      { id: 7, razorpayOrderId: 'order_known', siteUrl: 'https://example.com', customerName: 'Alice', customerEmail: 'alice@example.com' },
    ];
    dbState.insertedCreds = [];
    dbState.updatedOrders = [];
    dbState.insertShouldThrow = false;
    emailState.sent = [];
    emailState.shouldThrow = false;
  });

  it('rejects missing orderId with 400', async () => {
    const { default: handler } = await import('../POST.js');
    const res = makeRes();
    await handler(makeReq({ permissionGranted: true }), res);
    expect(res._status).toBe(400);
  });

  it('returns 404 for unknown orderId', async () => {
    const { default: handler } = await import('../POST.js');
    const res = makeRes();
    await handler(makeReq({ orderId: 'order_does_not_exist', permissionGranted: true }), res);
    expect(res._status).toBe(404);
  });

  it('rejects submission without permissionGranted', async () => {
    const { default: handler } = await import('../POST.js');
    const res = makeRes();
    await handler(makeReq({ orderId: 'order_known', sftpHost: 'sftp.example.com' }), res);
    expect(res._status).toBe(400);
    expect(dbState.insertedCreds).toHaveLength(0);
  });

  it('encrypts every credential field and updates order status', async () => {
    const { default: handler } = await import('../POST.js');
    const res = makeRes();
    const SECRET_PASSWORD = 'super_secret_sftp_password_abc123';
    await handler(makeReq({
      orderId: 'order_known',
      permissionGranted: true,
      sftpHost: 'sftp.example.com',
      sftpPort: '22',
      sftpUser: 'deploy',
      sftpPassword: SECRET_PASSWORD,
      sftpSshKey: '-----BEGIN KEY-----\nabc\n-----END KEY-----',
      wpAdminUrl: 'https://example.com/wp-admin',
      wpAppPassword: 'wp_app_pw_xyz',
      stagingUrls: 'https://staging.example.com',
    }), res);

    expect(res._status).toBe(200);
    expect(dbState.insertedCreds).toHaveLength(1);
    const row = dbState.insertedCreds[0]!;

    // Sensitive fields must NOT be stored as plaintext — they should match the
    // documented "iv:tag:ct" hex triple format produced by encryptField.
    const looksEncrypted = (v: unknown) =>
      typeof v === 'string' && /^[0-9a-f]+:[0-9a-f]+:[0-9a-f]+$/.test(v);

    for (const field of ['sftpHost', 'sftpUser', 'sftpPassword', 'sftpSshKey', 'wpAdminUrl', 'wpAppPassword', 'stagingUrls']) {
      expect(looksEncrypted(row[field])).toBe(true);
    }
    // sftp_port is varchar(16) and not sensitive — stored plaintext.
    expect(row['sftpPort']).toBe('22');

    // Plaintext password must NOT appear anywhere in the stored row.
    const stringified = JSON.stringify(row);
    expect(stringified).not.toContain(SECRET_PASSWORD);

    // Order should flip to in_progress + credentialsReceived.
    expect(dbState.updatedOrders).toHaveLength(1);
    const patch = dbState.updatedOrders[0]!.patch;
    expect(patch.credentialsReceived).toBe(true);
    expect(patch.status).toBe('in_progress');
  });

  it('omits credential VALUES from the operator email', async () => {
    const { default: handler } = await import('../POST.js');
    const res = makeRes();
    const SECRET = 'never_email_this_pw_8675309';
    await handler(makeReq({
      orderId: 'order_known',
      permissionGranted: true,
      sftpPassword: SECRET,
      sftpUser: 'shouldnotappear_user',
      wpAppPassword: 'shouldnotappear_wppw',
    }), res);

    expect(emailState.sent).toHaveLength(1);
    const sent = emailState.sent[0]!;
    expect(sent.to).toBe('ops@scanoraai.test');

    const blob = `${sent.subject}\n${sent.html ?? ''}\n${sent.text ?? ''}`;
    expect(blob).not.toContain(SECRET);
    expect(blob).not.toContain('shouldnotappear_user');
    expect(blob).not.toContain('shouldnotappear_wppw');
    // The order metadata IS expected in the email — sanity check it ran.
    expect(blob).toContain('example.com');
  });

  it('accepts permissionGranted as the string "true" (form-encoded compat)', async () => {
    const { default: handler } = await import('../POST.js');
    const res = makeRes();
    await handler(makeReq({ orderId: 'order_known', permissionGranted: 'true' }), res);
    expect(res._status).toBe(200);
    expect(dbState.insertedCreds).toHaveLength(1);
  });

  // ── New edge-case tests ────────────────────────────────────────────────

  it('DB insert throws → returns 500', async () => {
    dbState.insertShouldThrow = true;
    const { default: handler } = await import('../POST.js');
    const res = makeRes();
    await handler(makeReq({ orderId: 'order_known', permissionGranted: true, sftpHost: 'sftp.example.com' }), res);
    expect(res._status).toBe(500);
    expect((res._body as { error: string }).error).toMatch(/failed|save/i);
  });

  it('email failure → still returns 200 (email is best-effort)', async () => {
    emailState.shouldThrow = true;
    const { default: handler } = await import('../POST.js');
    const res = makeRes();
    await handler(makeReq({ orderId: 'order_known', permissionGranted: true }), res);
    // The outer handler must not propagate the email error.
    expect(res._status).toBe(200);
    // Credentials row must still be persisted.
    expect(dbState.insertedCreds).toHaveLength(1);
    // Order status must still be updated.
    expect(dbState.updatedOrders).toHaveLength(1);
  });

  it('sftpPort is truncated to 16 chars (varchar(16) column)', async () => {
    const { default: handler } = await import('../POST.js');
    const res = makeRes();
    await handler(makeReq({
      orderId: 'order_known',
      permissionGranted: true,
      sftpPort: '12345678901234567890', // 20 chars — must be truncated to 16
    }), res);
    expect(res._status).toBe(200);
    const row = dbState.insertedCreds[0]!;
    expect(typeof row['sftpPort']).toBe('string');
    expect((row['sftpPort'] as string).length).toBeLessThanOrEqual(16);
  });

  it('expiresAt is approximately 90 days from now', async () => {
    const before = Date.now();
    const { default: handler } = await import('../POST.js');
    const res = makeRes();
    await handler(makeReq({ orderId: 'order_known', permissionGranted: true }), res);
    const after = Date.now();
    const row = dbState.insertedCreds[0]!;
    const expiresAt = row['expiresAt'] as Date;
    expect(expiresAt).toBeInstanceOf(Date);
    const ninetyDaysMs = 90 * 24 * 60 * 60 * 1000;
    // Allow ±5 seconds tolerance for test execution time.
    expect(expiresAt.getTime()).toBeGreaterThanOrEqual(before + ninetyDaysMs - 5000);
    expect(expiresAt.getTime()).toBeLessThanOrEqual(after + ninetyDaysMs + 5000);
  });

  it('empty/whitespace-only credential fields are stored as null', async () => {
    const { default: handler } = await import('../POST.js');
    const res = makeRes();
    await handler(makeReq({
      orderId: 'order_known',
      permissionGranted: true,
      sftpHost: '   ',      // whitespace only
      sftpUser: '',         // empty string
      sftpPassword: '',
      // all other fields omitted (undefined)
    }), res);
    expect(res._status).toBe(200);
    const row = dbState.insertedCreds[0]!;
    // encryptField returns null for empty/whitespace — must not store plaintext whitespace.
    expect(row['sftpHost']).toBeNull();
    expect(row['sftpUser']).toBeNull();
    expect(row['sftpPassword']).toBeNull();
  });

  it('permissionGranted is stored as true in the DB row', async () => {
    const { default: handler } = await import('../POST.js');
    const res = makeRes();
    await handler(makeReq({ orderId: 'order_known', permissionGranted: true }), res);
    expect(dbState.insertedCreds[0]!.permissionGranted).toBe(true);
  });
});
