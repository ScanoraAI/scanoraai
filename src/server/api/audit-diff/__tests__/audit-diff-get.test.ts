/**
 * Integration tests for GET /api/audit-diff
 *
 * Mocks the audit-store so we run without a DB. Covers:
 *   - 400 on missing / malformed / identical IDs
 *   - 404 when one or both reports are missing
 *   - 400 when the URLs differ between the two runs
 *   - 200 happy path with the diff payload shape
 *   - The handler trusts the persisted shape and surfaces the diff
 */
import { describe, it, expect, beforeEach, vi, afterEach } from 'vitest';
import type { Request, Response } from 'express';

vi.mock('../../../audit-store.js', () => ({
  getAudit: vi.fn(),
}));

import handler from '../GET.js';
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
    status(code) { this.statusCode = code; return this; },
    json(body)   { this.jsonBody  = body; return this; },
    setHeader(name, value) { this.headers[name] = value; return this; },
  };
  return res;
}

function makeReq(query: Record<string, unknown>, ip: string): Request {
  return {
    query,
    headers: { 'x-forwarded-for': ip },
    socket: { remoteAddress: ip },
  } as unknown as Request;
}

const VALID_ID_A = 'AbCdEfGhIjKlMnOp';
const VALID_ID_B = 'QrStUvWxYz234567';

function buildSavedReport(id: string, url: string, scannedAt: string, score: number, signalIds: string[]) {
  return {
    id,
    url,
    userId: null,
    report: {
      url,
      domain: new URL(url).hostname,
      scannedAt,
      pageTitle: 'X',
      reachable: true,
      responseTimeMs: 100,
      metadata: {},
      scores: { overall: score, seo: score, design: score, ux: score, performance: score },
      grades: { overall: 'B', seo: 'B', design: 'B', ux: 'B', performance: 'B' },
      signals: signalIds.map((sid) => ({
        id: sid,
        category: 'seo',
        title: `Signal ${sid}`,
        description: 'd',
        severity: 'Medium',
        impact: 'Medium',
        detail: 'x',
        fixTime: '5m',
        scoreDeduction: 5,
        confidence: 'verified',
        confidenceLabel: 'VERIFIED',
        confidenceReason: 'r',
        priorityScore: 5,
        impactScore: 5,
        effortScore: 3,
      })),
      lighthouseAvailable: true,
    },
    rawPsiResponse: null,
    overallScore: score,
    scannedAt: new Date(scannedAt).toISOString(),
    expiresAt: null,
    createdAt: new Date(scannedAt).toISOString(),
  };
}

describe('GET /api/audit-diff', () => {
  beforeEach(() => { vi.clearAllMocks(); });
  afterEach(() => { vi.clearAllMocks(); });

  it('returns 400 when prev or curr is missing', async () => {
    const res = makeRes();
    await handler(makeReq({ prev: VALID_ID_A }, '203.0.113.1'), res as unknown as Response);
    expect(res.statusCode).toBe(400);
    expect(getAudit).not.toHaveBeenCalled();
  });

  it('returns 400 when an ID is malformed', async () => {
    const res = makeRes();
    await handler(makeReq({ prev: 'too-short', curr: VALID_ID_B }, '203.0.113.2'), res as unknown as Response);
    expect(res.statusCode).toBe(400);
    expect(getAudit).not.toHaveBeenCalled();
  });

  it('returns 400 when prev and curr are the same ID', async () => {
    const res = makeRes();
    await handler(makeReq({ prev: VALID_ID_A, curr: VALID_ID_A }, '203.0.113.3'), res as unknown as Response);
    expect(res.statusCode).toBe(400);
    expect((res.jsonBody as { error: string }).error).toMatch(/itself/i);
    expect(getAudit).not.toHaveBeenCalled();
  });

  it('returns 404 when one report is missing', async () => {
    vi.mocked(getAudit).mockImplementation((id: string) => {
      if (id === VALID_ID_A) return Promise.resolve(buildSavedReport(VALID_ID_A, 'https://example.com', '2026-05-01T00:00:00Z', 70, ['x']) as never);
      return Promise.resolve(null);
    });
    const res = makeRes();
    await handler(makeReq({ prev: VALID_ID_A, curr: VALID_ID_B }, '203.0.113.4'), res as unknown as Response);
    expect(res.statusCode).toBe(404);
    const body = res.jsonBody as { missing: { prev: boolean; curr: boolean } };
    expect(body.missing.prev).toBe(false);
    expect(body.missing.curr).toBe(true);
  });

  it('returns 400 when the two reports are for different URLs', async () => {
    vi.mocked(getAudit).mockImplementation((id: string) => {
      if (id === VALID_ID_A) return Promise.resolve(buildSavedReport(VALID_ID_A, 'https://example.com', '2026-05-01T00:00:00Z', 70, ['x']) as never);
      if (id === VALID_ID_B) return Promise.resolve(buildSavedReport(VALID_ID_B, 'https://other.com',   '2026-05-15T00:00:00Z', 80, ['x']) as never);
      return Promise.resolve(null);
    });
    const res = makeRes();
    await handler(makeReq({ prev: VALID_ID_A, curr: VALID_ID_B }, '203.0.113.5'), res as unknown as Response);
    expect(res.statusCode).toBe(400);
    expect((res.jsonBody as { error: string }).error).toMatch(/different URLs/i);
  });

  it('treats trailing-slash and case differences as the same URL', async () => {
    vi.mocked(getAudit).mockImplementation((id: string) => {
      if (id === VALID_ID_A) return Promise.resolve(buildSavedReport(VALID_ID_A, 'https://Example.com/', '2026-05-01T00:00:00Z', 70, ['a']) as never);
      if (id === VALID_ID_B) return Promise.resolve(buildSavedReport(VALID_ID_B, 'https://example.com',  '2026-05-15T00:00:00Z', 80, []) as never);
      return Promise.resolve(null);
    });
    const res = makeRes();
    await handler(makeReq({ prev: VALID_ID_A, curr: VALID_ID_B }, '203.0.113.6'), res as unknown as Response);
    expect(res.statusCode).toBe(200);
  });

  it('returns 200 with the diff payload on the happy path', async () => {
    vi.mocked(getAudit).mockImplementation((id: string) => {
      if (id === VALID_ID_A) return Promise.resolve(buildSavedReport(VALID_ID_A, 'https://example.com', '2026-05-01T00:00:00Z', 70, ['fix-me', 'still-broken']) as never);
      if (id === VALID_ID_B) return Promise.resolve(buildSavedReport(VALID_ID_B, 'https://example.com', '2026-05-15T00:00:00Z', 85, ['still-broken', 'new-issue']) as never);
      return Promise.resolve(null);
    });
    const res = makeRes();
    await handler(makeReq({ prev: VALID_ID_A, curr: VALID_ID_B }, '203.0.113.7'), res as unknown as Response);
    expect(res.statusCode).toBe(200);
    const body = res.jsonBody as {
      diff: {
        resolved: Array<{ id: string }>;
        introduced: Array<{ id: string }>;
        scoreDeltas: Array<{ category: string; delta: number }>;
        hasMeaningfulChange: boolean;
      };
      prev: { url: string };
      curr: { url: string };
    };
    expect(body.diff.resolved.map((r) => r.id)).toEqual(['fix-me']);
    expect(body.diff.introduced.map((r) => r.id)).toEqual(['new-issue']);
    expect(body.diff.scoreDeltas.find((d) => d.category === 'overall')!.delta).toBe(15);
    expect(body.diff.hasMeaningfulChange).toBe(true);
    expect(body.prev.url).toBe('https://example.com');
    expect(body.curr.url).toBe('https://example.com');
  });

  it('returns 404 when stored report is missing or unreadable', async () => {
    vi.mocked(getAudit).mockImplementation((id: string) => {
      const base = buildSavedReport(id, 'https://example.com', '2026-05-01T00:00:00Z', 70, []);
      return Promise.resolve({ ...base, report: null } as never);
    });
    const res = makeRes();
    await handler(makeReq({ prev: VALID_ID_A, curr: VALID_ID_B }, '203.0.113.8'), res as unknown as Response);
    expect(res.statusCode).toBe(404);
    expect((res.jsonBody as { error: string }).error).toMatch(/unreadable/i);
  });
});
