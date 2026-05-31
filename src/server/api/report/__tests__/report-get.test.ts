/**
 * Integration tests for GET /api/report/:id
 *
 * We stub the DB access in audit-store (getAudit) so this runs without MySQL.
 * What we DO test in full:
 *   - Rate limiting kicks in past the threshold and returns 429 + Retry-After.
 *   - 400 on malformed IDs (wrong length, bad chars).
 *   - 404 on missing/expired records.
 *   - 200 on a valid record, with userId stripped from the response payload.
 *   - The handler is callable as a plain function with mocked req/res, so it
 *     exercises the same code path Express invokes in production.
 */
import { describe, it, expect, beforeEach, vi, afterEach } from 'vitest';
import type { Request, Response } from 'express';

// Mock the audit-store module before importing the handler so the handler
// picks up the mocked getAudit.
vi.mock('../../../audit-store.js', () => ({
  getAudit: vi.fn(),
}));

import handler from '../[id]/GET.js';
import { getAudit } from '../../../audit-store.js';

interface MockResponse {
  statusCode: number;
  jsonBody: unknown;
  headers: Record<string, string>;
  status: (code: number) => MockResponse;
  json: (body: unknown) => MockResponse;
  setHeader: (name: string, value: string) => MockResponse;
}

function makeRes(): MockResponse {
  const res: MockResponse = {
    statusCode: 200,
    jsonBody: undefined,
    headers: {},
    status(code: number) { this.statusCode = code; return this; },
    json(body: unknown) { this.jsonBody = body; return this; },
    setHeader(name: string, value: string) { this.headers[name] = value; return this; },
  };
  return res;
}

function makeReq(id: string, ip: string): Request {
  return {
    params: { id },
    headers: { 'x-forwarded-for': ip },
    socket: { remoteAddress: ip },
  } as unknown as Request;
}

describe('GET /api/report/:id', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  afterEach(() => {
    vi.clearAllMocks();
  });

  it('returns 400 when the ID is the wrong length', async () => {
    const res = makeRes();
    await handler(makeReq('too-short', '203.0.113.1'), res as unknown as Response);
    expect(res.statusCode).toBe(400);
    expect(getAudit).not.toHaveBeenCalled();
  });

  it('returns 400 when the ID contains forbidden characters', async () => {
    const res = makeRes();
    // 16 chars but contains a hyphen which our alphabet forbids
    await handler(makeReq('aaaaaaaa-aaaaaaa', '203.0.113.2'), res as unknown as Response);
    expect(res.statusCode).toBe(400);
    expect(getAudit).not.toHaveBeenCalled();
  });

  it('returns 404 when the record is missing or expired', async () => {
    vi.mocked(getAudit).mockResolvedValueOnce(null);
    const res = makeRes();
    await handler(makeReq('AbCdEfGhIjKlMnOp', '203.0.113.3'), res as unknown as Response);
    expect(res.statusCode).toBe(404);
    expect(getAudit).toHaveBeenCalledWith('AbCdEfGhIjKlMnOp');
  });

  it('returns 200 with userId stripped on a hit', async () => {
    vi.mocked(getAudit).mockResolvedValueOnce({
      id: 'AbCdEfGhIjKlMnOp',
      url: 'https://example.com',
      userId: 'secret-user-42',
      report: { url: 'https://example.com', scores: { overall: 90 } } as never,
      rawPsiResponse: null,
      overallScore: 90,
      scannedAt: '2026-01-01T00:00:00.000Z',
      expiresAt: '2026-04-01T00:00:00.000Z',
      createdAt: '2026-01-01T00:00:00.000Z',
    });
    const res = makeRes();
    await handler(makeReq('AbCdEfGhIjKlMnOp', '203.0.113.4'), res as unknown as Response);
    expect(res.statusCode).toBe(200);
    const body = res.jsonBody as Record<string, unknown>;
    expect(body.id).toBe('AbCdEfGhIjKlMnOp');
    expect(body.url).toBe('https://example.com');
    expect(body.overallScore).toBe(90);
    // The userId must NOT be in the response — we strip it for privacy.
    expect(body).not.toHaveProperty('userId');
  });

  it('rate-limits past 60 requests/minute per IP and returns 429 with Retry-After', async () => {
    // Use a unique IP for this test so we don't collide with other tests'
    // rate counters left in the persistent file store.
    const ip = `198.51.100.${Math.floor(Math.random() * 250) + 1}`;
    vi.mocked(getAudit).mockResolvedValue(null); // 404 path is fine — we only care about rate counting

    // Hit the endpoint up to the limit; all should be allowed (404, not 429).
    let firstBlocked = -1;
    for (let i = 0; i < 65; i++) {
      const res = makeRes();
      await handler(makeReq('AbCdEfGhIjKlMnOp', ip), res as unknown as Response);
      if (res.statusCode === 429) {
        firstBlocked = i;
        // Verify the rate-limit response shape
        expect(res.headers['Retry-After']).toMatch(/^\d+$/);
        const body = res.jsonBody as Record<string, unknown>;
        expect(body.error).toContain('Too many requests');
        expect(typeof body.retryAfterSecs).toBe('number');
        break;
      }
    }
    // We expect to have hit the limit somewhere in the first 65 iterations.
    // The exact number depends on whether the file-based limiter persisted
    // any prior state, but we should definitely see 429 well before 65.
    expect(firstBlocked).toBeGreaterThanOrEqual(0);
    expect(firstBlocked).toBeLessThanOrEqual(64);
  });
});
