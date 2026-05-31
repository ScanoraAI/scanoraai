/**
 * POST /api/notify-when-done tests.
 *
 * The endpoint captures email + jobId + url for long-running audits so the
 * user can close the tab and receive the report link by email when done.
 *
 * Covers:
 *   1. Missing email → 400 { error: 'invalid' }.
 *   2. Invalid email format → 400 { error: 'invalid' }.
 *   3. Email too long (>200 chars) → 400 { error: 'invalid' }.
 *   4. Happy path → 200 { ok: true }, entry appended to JSONL file.
 *   5. jobId and url are optional — omitting them still returns 200.
 *   6. jobId is truncated to 80 chars.
 *   7. url is truncated to 500 chars.
 *   8. Entry written to file includes email, ts (ISO string), and ip.
 *   9. fs.appendFile failure → 500 { error: 'failed' }.
 *  10. x-forwarded-for header is captured in the written entry.
 *  11. Empty string email → 400.
 *  12. Non-string email (number) → 400.
 */
import { describe, it, expect, beforeEach, vi } from 'vitest';
import type { Request, Response } from 'express';

// ── Shared mutable state ───────────────────────────────────────────────────────

const fsState: {
  appended: string[];
  shouldThrow: boolean;
} = {
  appended: [],
  shouldThrow: false,
};

// ── Mocks ─────────────────────────────────────────────────────────────────────

vi.mock('node:fs', () => {
  const mkdir = vi.fn(async () => undefined);
  const appendFile = vi.fn(async (_path: string, content: string) => {
    if (fsState.shouldThrow) throw new Error('disk full');
    fsState.appended.push(content);
  });
  const promises = { mkdir, appendFile };
  return { default: { promises }, promises };
});

// ── Helpers ───────────────────────────────────────────────────────────────────

function makeReq(
  body: Record<string, unknown>,
  headers: Record<string, string> = {},
): Request {
  return {
    body,
    headers,
    ip: '127.0.0.1',
  } as unknown as Request;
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

function lastEntry(): Record<string, unknown> {
  const last = fsState.appended[fsState.appended.length - 1];
  if (!last) throw new Error('No entry written');
  return JSON.parse(last.trim()) as Record<string, unknown>;
}

// ── Tests ─────────────────────────────────────────────────────────────────────

describe('POST /api/notify-when-done', () => {
  beforeEach(() => {
    fsState.appended = [];
    fsState.shouldThrow = false;
  });

  it('returns 400 when email is missing', async () => {
    const { default: handler } = await import('../POST.js');
    const res = makeRes();
    await handler(makeReq({}), res);
    expect(res._status).toBe(400);
    expect((res._body as { error: string }).error).toBe('invalid');
    expect(fsState.appended).toHaveLength(0);
  });

  it('returns 400 when email is an empty string', async () => {
    const { default: handler } = await import('../POST.js');
    const res = makeRes();
    await handler(makeReq({ email: '' }), res);
    expect(res._status).toBe(400);
    expect((res._body as { error: string }).error).toBe('invalid');
  });

  it('returns 400 when email is not a string (number)', async () => {
    const { default: handler } = await import('../POST.js');
    const res = makeRes();
    await handler(makeReq({ email: 12345 }), res);
    expect(res._status).toBe(400);
    expect((res._body as { error: string }).error).toBe('invalid');
  });

  it('returns 400 for invalid email format (no @)', async () => {
    const { default: handler } = await import('../POST.js');
    const res = makeRes();
    await handler(makeReq({ email: 'notanemail' }), res);
    expect(res._status).toBe(400);
    expect((res._body as { error: string }).error).toBe('invalid');
  });

  it('returns 400 for email longer than 200 chars', async () => {
    const { default: handler } = await import('../POST.js');
    const longEmail = 'a'.repeat(195) + '@b.com'; // 201 chars
    const res = makeRes();
    await handler(makeReq({ email: longEmail }), res);
    expect(res._status).toBe(400);
  });

  it('happy path — returns 200 { ok: true } and writes entry', async () => {
    const { default: handler } = await import('../POST.js');
    const res = makeRes();
    await handler(makeReq({ email: 'user@example.com', jobId: 'job_abc', url: 'https://example.com' }), res);
    expect(res._status).toBe(200);
    expect((res._body as { ok: boolean }).ok).toBe(true);
    expect(fsState.appended).toHaveLength(1);
    const entry = lastEntry();
    expect(entry.email).toBe('user@example.com');
    expect(entry.jobId).toBe('job_abc');
    expect(entry.url).toBe('https://example.com');
    expect(typeof entry.ts).toBe('string');
    // ts must be a valid ISO date
    expect(new Date(entry.ts as string).getTime()).toBeGreaterThan(0);
  });

  it('returns 200 when jobId and url are omitted', async () => {
    const { default: handler } = await import('../POST.js');
    const res = makeRes();
    await handler(makeReq({ email: 'minimal@example.com' }), res);
    expect(res._status).toBe(200);
    const entry = lastEntry();
    expect(entry.email).toBe('minimal@example.com');
    expect(entry.jobId).toBeNull();
    expect(entry.url).toBeNull();
  });

  it('truncates jobId to 80 chars', async () => {
    const { default: handler } = await import('../POST.js');
    const res = makeRes();
    const longJobId = 'j'.repeat(200);
    await handler(makeReq({ email: 'trunc@example.com', jobId: longJobId }), res);
    expect(res._status).toBe(200);
    const entry = lastEntry();
    expect((entry.jobId as string).length).toBe(80);
  });

  it('truncates url to 500 chars', async () => {
    const { default: handler } = await import('../POST.js');
    const res = makeRes();
    const longUrl = 'https://example.com/' + 'x'.repeat(600);
    await handler(makeReq({ email: 'urltrunc@example.com', url: longUrl }), res);
    expect(res._status).toBe(200);
    const entry = lastEntry();
    expect((entry.url as string).length).toBe(500);
  });

  it('captures x-forwarded-for IP in the written entry', async () => {
    const { default: handler } = await import('../POST.js');
    const res = makeRes();
    await handler(
      makeReq(
        { email: 'ipcheck@example.com' },
        { 'x-forwarded-for': '203.0.113.42, 10.0.0.1' },
      ),
      res,
    );
    expect(res._status).toBe(200);
    const entry = lastEntry();
    // Should capture only the first IP from the forwarded chain
    expect(entry.ip).toBe('203.0.113.42');
  });

  it('returns 500 when appendFile throws', async () => {
    fsState.shouldThrow = true;
    const { default: handler } = await import('../POST.js');
    const res = makeRes();
    await handler(makeReq({ email: 'fail@example.com' }), res);
    expect(res._status).toBe(500);
    expect((res._body as { error: string }).error).toBe('failed');
  });

  it('written entry is valid JSONL (newline-terminated)', async () => {
    const { default: handler } = await import('../POST.js');
    const res = makeRes();
    await handler(makeReq({ email: 'jsonl@example.com' }), res);
    expect(res._status).toBe(200);
    const raw = fsState.appended[0]!;
    expect(raw.endsWith('\n')).toBe(true);
    // Must be parseable JSON
    expect(() => JSON.parse(raw.trim())).not.toThrow();
  });

  it('email is trimmed before validation and storage', async () => {
    const { default: handler } = await import('../POST.js');
    const res = makeRes();
    await handler(makeReq({ email: '  trimmed@example.com  ' }), res);
    expect(res._status).toBe(200);
    const entry = lastEntry();
    expect(entry.email).toBe('trimmed@example.com');
  });

  it('non-string jobId is stored as null', async () => {
    const { default: handler } = await import('../POST.js');
    const res = makeRes();
    await handler(makeReq({ email: 'nonstringjob@example.com', jobId: 12345 }), res);
    expect(res._status).toBe(200);
    const entry = lastEntry();
    expect(entry.jobId).toBeNull();
  });
});
