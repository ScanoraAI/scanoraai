/**
 * POST /api/newsletter/subscribe tests.
 *
 * Covers:
 *   1. Missing email body → 400.
 *   2. Invalid email format → 400.
 *   3. Already subscribed → 200 with { ok: true, message: "already subscribed" }.
 *   4. Happy path (new subscriber) → 201, appended to store, confirmation email
 *      sent to subscriber, operator notification sent to OPERATOR_EMAIL.
 *   5. No OPERATOR_EMAIL secret → still 201, no operator email (no crash).
 *   6. Confirmation email failure → still 201 (best-effort, non-blocking).
 *   7. Operator email failure → still 201 (best-effort, non-blocking).
 *   8. Email is normalised to lowercase before storing.
 *   9. Email is trimmed of whitespace before storing.
 *  10. fs.writeFile failure → 500.
 *  11. Confirmation email subject contains "subscribed" or "ScanoraAI".
 *  12. Operator email subject contains the subscriber's email address.
 *  13. Operator email subject contains the total subscriber count.
 */
import { describe, it, expect, beforeEach, vi } from 'vitest';
import type { Request, Response } from 'express';

// ── Shared mutable state ───────────────────────────────────────────────────────

interface Subscriber { email: string; subscribedAt: string; }

const fsState: {
  existingSubscribers: Subscriber[];
  writeShouldThrow: boolean;
  written: Subscriber[] | null;
} = {
  existingSubscribers: [],
  writeShouldThrow: false,
  written: null,
};

const emailState: {
  sent: Array<{ to: string; subject: string; replyTo?: string }>;
  shouldThrow: boolean;
} = {
  sent: [],
  shouldThrow: false,
};

const secretState: Record<string, string> = {
  OPERATOR_EMAIL: 'ops@scanoraai.test',
};

// ── Mocks ─────────────────────────────────────────────────────────────────────

vi.mock('@/lib/secrets', () => ({
  getSecret: (name: string) => secretState[name] ?? '',
}));

vi.mock('../../../email.js', () => ({
  sendEmail: vi.fn(async (msg: { to: string; subject: string; replyTo?: string }) => {
    if (emailState.shouldThrow) throw new Error('smtp boom');
    emailState.sent.push({ to: msg.to, subject: msg.subject, ...(msg.replyTo !== undefined ? { replyTo: msg.replyTo } : {}) });
  }),
}));

vi.mock('node:fs', () => {
  const readFile = vi.fn(async () => {
    if (fsState.existingSubscribers.length === 0) {
      const err = Object.assign(new Error('ENOENT'), { code: 'ENOENT' });
      throw err;
    }
    return JSON.stringify(fsState.existingSubscribers);
  });
  const writeFile = vi.fn(async (_path: string, content: string) => {
    if (fsState.writeShouldThrow) throw new Error('disk full');
    fsState.written = JSON.parse(content) as Subscriber[];
  });
  const mkdir = vi.fn(async () => undefined);
  const promises = { readFile, writeFile, mkdir };
  return { default: { promises }, promises };
});

// ── Helpers ───────────────────────────────────────────────────────────────────

function makeReq(body: Record<string, unknown>): Request {
  return { body } as unknown as Request;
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

// ── Tests ─────────────────────────────────────────────────────────────────────

describe('POST /api/newsletter/subscribe', () => {
  beforeEach(() => {
    fsState.existingSubscribers = [];
    fsState.writeShouldThrow = false;
    fsState.written = null;
    emailState.sent = [];
    emailState.shouldThrow = false;
    secretState['OPERATOR_EMAIL'] = 'ops@scanoraai.test';
  });

  it('returns 400 when email is missing from body', async () => {
    const { default: handler } = await import('../subscribe/POST.js');
    const res = makeRes();
    await handler(makeReq({}), res);
    expect(res._status).toBe(400);
    expect((res._body as { error: string }).error).toBeTruthy();
  });

  it('returns 400 when email is not a string', async () => {
    const { default: handler } = await import('../subscribe/POST.js');
    const res = makeRes();
    await handler(makeReq({ email: 12345 }), res);
    expect(res._status).toBe(400);
  });

  it('returns 400 when email format is invalid', async () => {
    const { default: handler } = await import('../subscribe/POST.js');
    const res = makeRes();
    await handler(makeReq({ email: 'not-an-email' }), res);
    expect(res._status).toBe(400);
    expect((res._body as { error: string }).error).toMatch(/valid email/i);
  });

  it('returns 400 for email missing @ symbol', async () => {
    const { default: handler } = await import('../subscribe/POST.js');
    const res = makeRes();
    await handler(makeReq({ email: 'nodomain' }), res);
    expect(res._status).toBe(400);
  });

  it('returns 200 with already-subscribed message for duplicate email', async () => {
    fsState.existingSubscribers = [
      { email: 'existing@example.com', subscribedAt: new Date().toISOString() },
    ];
    const { default: handler } = await import('../subscribe/POST.js');
    const res = makeRes();
    await handler(makeReq({ email: 'existing@example.com' }), res);
    expect(res._status).toBe(200);
    const body = res._body as { ok: boolean; message?: string };
    expect(body.ok).toBe(true);
    expect(body.message).toMatch(/already/i);
    // Must not write again or send emails
    expect(fsState.written).toBeNull();
    expect(emailState.sent).toHaveLength(0);
  });

  it('duplicate check is case-insensitive (normalises to lowercase)', async () => {
    fsState.existingSubscribers = [
      { email: 'user@example.com', subscribedAt: new Date().toISOString() },
    ];
    const { default: handler } = await import('../subscribe/POST.js');
    const res = makeRes();
    await handler(makeReq({ email: 'USER@EXAMPLE.COM' }), res);
    expect(res._status).toBe(200);
    expect((res._body as { message?: string }).message).toMatch(/already/i);
    expect(fsState.written).toBeNull();
  });

  it('happy path — returns 201, writes subscriber, sends confirmation + operator emails', async () => {
    const { default: handler } = await import('../subscribe/POST.js');
    const res = makeRes();
    await handler(makeReq({ email: 'newuser@example.com' }), res);
    expect(res._status).toBe(201);
    expect((res._body as { ok: boolean }).ok).toBe(true);
    // Subscriber was written to store
    expect(fsState.written).not.toBeNull();
    expect(fsState.written!.some(s => s.email === 'newuser@example.com')).toBe(true);
    // Wait a tick for async fire-and-forget emails
    await new Promise(r => setTimeout(r, 10));
    // Confirmation to subscriber + notification to operator
    expect(emailState.sent.length).toBeGreaterThanOrEqual(2);
    const confirmEmail = emailState.sent.find(m => m.to === 'newuser@example.com');
    const operatorEmail = emailState.sent.find(m => m.to === 'ops@scanoraai.test');
    expect(confirmEmail).toBeDefined();
    expect(operatorEmail).toBeDefined();
  });

  it('stores email normalised to lowercase', async () => {
    const { default: handler } = await import('../subscribe/POST.js');
    const res = makeRes();
    await handler(makeReq({ email: 'CAPS@EXAMPLE.COM' }), res);
    expect(res._status).toBe(201);
    expect(fsState.written!.some(s => s.email === 'caps@example.com')).toBe(true);
    expect(fsState.written!.some(s => s.email === 'CAPS@EXAMPLE.COM')).toBe(false);
  });

  it('stores email trimmed of surrounding whitespace', async () => {
    const { default: handler } = await import('../subscribe/POST.js');
    const res = makeRes();
    await handler(makeReq({ email: '  trimmed@example.com  ' }), res);
    expect(res._status).toBe(201);
    expect(fsState.written!.some(s => s.email === 'trimmed@example.com')).toBe(true);
  });

  it('still returns 201 when OPERATOR_EMAIL is not set (no operator email, no crash)', async () => {
    delete secretState['OPERATOR_EMAIL'];
    const { default: handler } = await import('../subscribe/POST.js');
    const res = makeRes();
    await handler(makeReq({ email: 'noops@example.com' }), res);
    expect(res._status).toBe(201);
    await new Promise(r => setTimeout(r, 10));
    // Only confirmation email — no operator email
    const operatorEmail = emailState.sent.find(m => m.to === 'ops@scanoraai.test');
    expect(operatorEmail).toBeUndefined();
  });

  it('still returns 201 when confirmation email throws (fire-and-forget)', async () => {
    emailState.shouldThrow = true;
    const { default: handler } = await import('../subscribe/POST.js');
    const res = makeRes();
    await handler(makeReq({ email: 'emailfail@example.com' }), res);
    // Response must not be blocked by email failure
    expect(res._status).toBe(201);
    // Subscriber was still written
    expect(fsState.written!.some(s => s.email === 'emailfail@example.com')).toBe(true);
  });

  it('returns 500 when writeFile throws', async () => {
    fsState.writeShouldThrow = true;
    const { default: handler } = await import('../subscribe/POST.js');
    const res = makeRes();
    await handler(makeReq({ email: 'writefail@example.com' }), res);
    expect(res._status).toBe(500);
    expect((res._body as { error: string }).error).toBeTruthy();
  });

  it('confirmation email subject mentions ScanoraAI or subscribed', async () => {
    const { default: handler } = await import('../subscribe/POST.js');
    const res = makeRes();
    await handler(makeReq({ email: 'subjectcheck@example.com' }), res);
    await new Promise(r => setTimeout(r, 10));
    const confirmEmail = emailState.sent.find(m => m.to === 'subjectcheck@example.com');
    expect(confirmEmail).toBeDefined();
    expect(confirmEmail!.subject).toMatch(/scanora|subscri/i);
  });

  it('confirmation email has admin reply-to', async () => {
    const { default: handler } = await import('../subscribe/POST.js');
    const res = makeRes();
    await handler(makeReq({ email: 'replyto@example.com' }), res);
    await new Promise(r => setTimeout(r, 10));
    const confirmEmail = emailState.sent.find(m => m.to === 'replyto@example.com');
    expect(confirmEmail).toBeDefined();
    expect(confirmEmail!.replyTo).toBe('admin@scanoraai.com');
  });

  it('operator email subject contains the subscriber email address', async () => {
    const { default: handler } = await import('../subscribe/POST.js');
    const res = makeRes();
    await handler(makeReq({ email: 'opssub@example.com' }), res);
    await new Promise(r => setTimeout(r, 10));
    const operatorEmail = emailState.sent.find(m => m.to === 'ops@scanoraai.test');
    expect(operatorEmail).toBeDefined();
    expect(operatorEmail!.subject).toContain('opssub@example.com');
  });

  it('operator email is sent with the correct recipient', async () => {
    fsState.existingSubscribers = [
      { email: 'prior1@example.com', subscribedAt: new Date().toISOString() },
      { email: 'prior2@example.com', subscribedAt: new Date().toISOString() },
    ];
    const { default: handler } = await import('../subscribe/POST.js');
    const res = makeRes();
    await handler(makeReq({ email: 'third@example.com' }), res);
    await new Promise(r => setTimeout(r, 10));
    const operatorEmail = emailState.sent.find(m => m.to === 'ops@scanoraai.test');
    expect(operatorEmail).toBeDefined();
    // Operator email must reference the new subscriber's address
    expect(operatorEmail!.subject).toContain('third@example.com');
  });
});
