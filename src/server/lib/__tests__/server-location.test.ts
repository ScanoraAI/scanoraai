/**
 * server-location tests.
 *
 * These cover the behaviours that matter for honesty:
 *   - The SERVER_LOCATION override always wins (operators can pin a city).
 *   - A successful lookup returns "City, Country" formatted output.
 *   - A failed lookup returns "Unknown location" — never a fabricated city.
 *   - The result is cached: a second call doesn't hit the network again.
 */
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import {
  getServerLocation,
  getCachedServerLocation,
  _resetServerLocationCacheForTests,
} from '../server-location.js';

describe('server-location', () => {
  const originalFetch = global.fetch;
  const originalOverride = process.env['SERVER_LOCATION'];

  beforeEach(() => {
    _resetServerLocationCacheForTests();
    delete process.env['SERVER_LOCATION'];
  });

  afterEach(() => {
    global.fetch = originalFetch;
    if (originalOverride === undefined) delete process.env['SERVER_LOCATION'];
    else process.env['SERVER_LOCATION'] = originalOverride;
    _resetServerLocationCacheForTests();
  });

  it('honours the SERVER_LOCATION env override without hitting the network', async () => {
    process.env['SERVER_LOCATION'] = 'Frankfurt, Germany';
    const fetchSpy = vi.fn();
    global.fetch = fetchSpy as unknown as typeof fetch;

    const loc = await getServerLocation();
    expect(loc).toBe('Frankfurt, Germany');
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it('formats a successful lookup as "City, Country"', async () => {
    global.fetch = vi.fn(async () =>
      new Response(JSON.stringify({ city: 'Singapore', country_name: 'Singapore' }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      }),
    ) as unknown as typeof fetch;

    const loc = await getServerLocation();
    expect(loc).toBe('Singapore, Singapore');
  });

  it('falls back to "Unknown location" when the API fails', async () => {
    global.fetch = vi.fn(async () => new Response('rate limited', { status: 429 })) as unknown as typeof fetch;
    const loc = await getServerLocation();
    expect(loc).toBe('Unknown location');
  });

  it('falls back to "Unknown location" when the API throws', async () => {
    global.fetch = vi.fn(async () => {
      throw new Error('network down');
    }) as unknown as typeof fetch;
    const loc = await getServerLocation();
    expect(loc).toBe('Unknown location');
  });

  it('falls back to "Unknown location" on { error: true } responses', async () => {
    global.fetch = vi.fn(async () =>
      new Response(JSON.stringify({ error: true, reason: 'reserved' }), { status: 200 }),
    ) as unknown as typeof fetch;
    const loc = await getServerLocation();
    expect(loc).toBe('Unknown location');
  });

  it('caches the first successful answer', async () => {
    const fetchSpy = vi.fn(async () =>
      new Response(JSON.stringify({ city: 'Mumbai', country_name: 'India' }), { status: 200 }),
    );
    global.fetch = fetchSpy as unknown as typeof fetch;

    const a = await getServerLocation();
    const b = await getServerLocation();
    expect(a).toBe('Mumbai, India');
    expect(b).toBe('Mumbai, India');
    expect(fetchSpy).toHaveBeenCalledTimes(1);
    expect(getCachedServerLocation()).toBe('Mumbai, India');
  });

  it('coalesces concurrent calls into a single network request', async () => {
    let resolve: (v: Response) => void = () => {};
    const pending = new Promise<Response>((r) => {
      resolve = r;
    });
    const fetchSpy = vi.fn(async () => pending);
    global.fetch = fetchSpy as unknown as typeof fetch;

    const a = getServerLocation();
    const b = getServerLocation();
    const c = getServerLocation();

    resolve(new Response(JSON.stringify({ city: 'Tokyo', country_name: 'Japan' }), { status: 200 }));

    const [ra, rb, rc] = await Promise.all([a, b, c]);
    expect(ra).toBe('Tokyo, Japan');
    expect(rb).toBe('Tokyo, Japan');
    expect(rc).toBe('Tokyo, Japan');
    expect(fetchSpy).toHaveBeenCalledTimes(1);
  });

  it('handles partial responses (city only or country only)', async () => {
    global.fetch = vi.fn(async () =>
      new Response(JSON.stringify({ country_name: 'Netherlands' }), { status: 200 }),
    ) as unknown as typeof fetch;
    const loc = await getServerLocation();
    expect(loc).toBe('Netherlands');
  });
});
