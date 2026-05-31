/**
 * Integration tests for POST /api/competitor-benchmark.
 *
 * We mock fetchLighthouse so we don't burn real PSI quota and so we can
 * deterministically simulate both PSI success and PSI failure on either
 * side.
 *
 * Coverage:
 *   - Validation: 400 on missing URL, malformed URL, javascript: URL, same URL
 *   - Both URLs valid + PSI available → 200 with benchmark payload
 *   - One side null → 200 with that side's rows marked incomparable
 *   - Rate limit triggers 429 + Retry-After
 */
import { describe, it, expect, beforeEach, vi, afterEach } from 'vitest';
import type { Request, Response } from 'express';
import type { LighthouseMetrics } from '../../../../lib/pagespeed.js';

vi.mock('../../../../lib/pagespeed.js', () => ({
  fetchLighthouse: vi.fn(),
}));

import handler from '../POST.js';
import { fetchLighthouse } from '../../../../lib/pagespeed.js';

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
    setHeader(n, v) { this.headers[n] = v; return this; },
  };
  return res;
}

function makeReq(body: unknown, ip: string): Request {
  return {
    body,
    headers: { 'x-forwarded-for': ip },
    socket: { remoteAddress: ip },
  } as unknown as Request;
}

function fakeMetrics(over: Partial<LighthouseMetrics>): LighthouseMetrics {
  return {
    performanceScore: 80,
    accessibilityScore: 90,
    seoScore: 90,
    bestPracticesScore: 90,
    lcpMs: 2_500,
    fcpMs: 1_500,
    tbtMs: 200,
    clsScore: 0.05,
    speedIndex: 3_000,
    strategy: 'mobile',
    source: 'lighthouse',
    runCount: 5,
    allPerformanceScores: [80, 80, 80, 80, 80],
    scoreMedian: 80,
    scoreMin: 80,
    scoreMax: 80,
    scoreVariance: 0,
    highVariance: false,
    crux: { available: true, inpMs: 200 },
    ...over,
  };
}

/** Generate a fresh IP for each test so the rate-limit counter starts clean.
 *  The rate limiter is file-backed and persists across the whole test run,
 *  so we need IPs that are unique not just within this file but across the
 *  entire suite — random + counter handles that. */
let ipCounter = 0;
function freshIp(): string {
  ipCounter += 1;
  // Use a 16-bit random component + counter so collisions are vanishingly
  // unlikely even when tests reuse this helper across many runs.
  const a = Math.floor(Math.random() * 250) + 1;
  const b = Math.floor(Math.random() * 250) + 1;
  return `203.0.113.${a}.${b}.${ipCounter}`;
}

describe('POST /api/competitor-benchmark', () => {
  beforeEach(() => { vi.clearAllMocks(); });
  afterEach(() => { vi.clearAllMocks(); });

  it('returns 400 when userUrl is missing', async () => {
    const res = makeRes();
    await handler(makeReq({ rivalUrl: 'https://rival.com' }, freshIp()), res as unknown as Response);
    expect(res.statusCode).toBe(400);
    expect(fetchLighthouse).not.toHaveBeenCalled();
  });

  it('returns 400 when rivalUrl is missing', async () => {
    const res = makeRes();
    await handler(makeReq({ userUrl: 'https://example.com' }, freshIp()), res as unknown as Response);
    expect(res.statusCode).toBe(400);
  });

  it('returns 400 when a URL is malformed', async () => {
    const res = makeRes();
    await handler(makeReq({ userUrl: 'not-a-url', rivalUrl: 'https://rival.com' }, freshIp()), res as unknown as Response);
    expect(res.statusCode).toBe(400);
  });

  it('returns 400 when a URL uses an unsupported protocol', async () => {
    const res = makeRes();
    // javascript: protocol must be rejected
    await handler(makeReq({ userUrl: 'javascript:alert(1)', rivalUrl: 'https://rival.com' }, freshIp()), res as unknown as Response);
    expect(res.statusCode).toBe(400);
    expect(fetchLighthouse).not.toHaveBeenCalled();
  });

  it('returns 400 when the two URLs are identical', async () => {
    const res = makeRes();
    await handler(makeReq({ userUrl: 'https://example.com', rivalUrl: 'https://example.com' }, freshIp()), res as unknown as Response);
    expect(res.statusCode).toBe(400);
    expect((res.jsonBody as { error: string }).error).toMatch(/different/i);
  });

  it('returns 200 with a benchmark when both PSI calls succeed', async () => {
    vi.mocked(fetchLighthouse).mockImplementation((url: string) => {
      if (url.includes('example.com')) return Promise.resolve(fakeMetrics({ lcpMs: 1_500, performanceScore: 95 }));
      return Promise.resolve(fakeMetrics({ lcpMs: 4_000, performanceScore: 50 }));
    });
    const res = makeRes();
    await handler(makeReq({ userUrl: 'https://example.com', rivalUrl: 'https://rival.com' }, freshIp()), res as unknown as Response);
    expect(res.statusCode).toBe(200);
    const body = res.jsonBody as { benchmark: { metrics: Array<{ metric: string; verdict: string }>; userOverallWinner: boolean; headline: string } };
    expect(body.benchmark.metrics).toHaveLength(6);
    expect(body.benchmark.metrics.find((m) => m.metric === 'LCP')!.verdict).toBe('user-wins');
    expect(body.benchmark.userOverallWinner).toBe(true);
    expect(fetchLighthouse).toHaveBeenCalledTimes(2);
  });

  it('returns 200 with incomparable rows when PSI fails on one side', async () => {
    vi.mocked(fetchLighthouse).mockImplementation((url: string) => {
      if (url.includes('example.com')) return Promise.resolve(fakeMetrics({}));
      return Promise.resolve(null); // rival PSI failed
    });
    const res = makeRes();
    await handler(makeReq({ userUrl: 'https://example.com', rivalUrl: 'https://rival.com' }, freshIp()), res as unknown as Response);
    expect(res.statusCode).toBe(200);
    const body = res.jsonBody as { benchmark: { metrics: Array<{ verdict: string }>; headline: string } };
    expect(body.benchmark.metrics.every((m) => m.verdict === 'incomparable')).toBe(true);
    expect(body.benchmark.headline).toMatch(/no metrics could be compared/i);
  });

  it('rate-limits past 1 request per 10 minutes per IP', async () => {
    vi.mocked(fetchLighthouse).mockResolvedValue(fakeMetrics({}));
    const ip = freshIp();
    const res1 = makeRes();
    await handler(makeReq({ userUrl: 'https://example.com', rivalUrl: 'https://rival.com' }, ip), res1 as unknown as Response);
    expect(res1.statusCode).toBe(200);

    const res2 = makeRes();
    await handler(makeReq({ userUrl: 'https://example.com', rivalUrl: 'https://rival.com' }, ip), res2 as unknown as Response);
    expect(res2.statusCode).toBe(429);
    expect(res2.headers['Retry-After']).toMatch(/^\d+$/);
    const body = res2.jsonBody as { retryAfterSecs: number };
    expect(typeof body.retryAfterSecs).toBe('number');
  });

  it('returns 500 with detail when fetchLighthouse throws unexpectedly', async () => {
    vi.mocked(fetchLighthouse).mockRejectedValueOnce(new Error('boom'));
    const res = makeRes();
    await handler(makeReq({ userUrl: 'https://example.com', rivalUrl: 'https://rival.com' }, freshIp()), res as unknown as Response);
    expect(res.statusCode).toBe(500);
    expect((res.jsonBody as { detail: string }).detail).toBe('boom');
  });
});
