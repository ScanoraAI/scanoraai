import { describe, expect, it } from 'vitest';
import { boundDecodedResponse, createSafeFetcher, MAX_DECODED_BODY_BYTES, ResponseTooLargeError } from '../ssrf-guard.js';
import { evaluatePreScanGate } from '../../../lib/pre-scan-gate.js';
import { isValidWebUrl } from '../../../lib/url-validation.js';

const signal = () => new AbortController().signal;
function fixture(sizes: number[], headers: Record<string,string> = {}) {
  let canceled = false;
  let next = 0;
  const stream = new ReadableStream<Uint8Array>({
    pull(controller) {
      if (next === sizes.length) controller.close();
      else controller.enqueue(new Uint8Array(sizes[next++]!).fill(65));
    },
    cancel() { canceled = true; },
  });
  const response = new Response(stream, { headers });
  Object.defineProperties(response, { url: { value: 'https://public.example/result' }, redirected: { value: true } });
  return { response, canceled: () => canceled };
}

describe('decoded outbound probe body limit (no network)', () => {
  it('retains the full exact-boundary response and observed URL metadata', async () => {
    const f = fixture([3, 3]);
    const response = await boundDecodedResponse(f.response, signal(), 6);
    expect(await response.text()).toBe('AAAAAA');
    expect(response.url).toBe('https://public.example/result');
    expect(response.redirected).toBe(true);
  });
  it('counts decoded bytes independently of claimed compressed Content-Length and cancels upstream', async () => {
    const f = fixture([3, 4, 2], { 'Content-Length': '1', 'Content-Encoding': 'gzip' });
    await expect(boundDecodedResponse(f.response, signal(), 6)).rejects.toBeInstanceOf(ResponseTooLargeError);
    expect(f.canceled()).toBe(true);
    await expect(boundDecodedResponse(new Response('🙂🙂'), signal(), 7)).rejects.toBeInstanceOf(ResponseTooLargeError);
  });
  it('preserves no-body HEAD/status responses', async () => {
    const response = new Response(null, { status: 204 });
    expect(await boundDecodedResponse(response, signal(), 6)).toBe(response);
  });
  it('cancels stalled reads on caller/deadline abort', async () => {
    const ac = new AbortController();
    let canceled = false;
    const response = new Response(new ReadableStream({ cancel() { canceled = true; } }));
    const pending = boundDecodedResponse(response, ac.signal, 6);
    ac.abort(new Error('deadline'));
    await expect(pending).rejects.toThrow('deadline');
    expect(canceled).toBe(true);
  });
  it('enforces the production limit before any caller receives a successful response', async () => {
    const resolve = async () => [{ address: '93.184.216.34', family: 4 as const }];
    const f = fixture([MAX_DECODED_BODY_BYTES, 1, 1]);
    const sf = createSafeFetcher(resolve, async () => f.response);
    await expect(sf('https://public.example')).rejects.toBeInstanceOf(ResponseTooLargeError);
    expect(f.canceled()).toBe(true);
    const small = createSafeFetcher(resolve, async () => fixture([3]).response);
    expect(await (await small('https://public.example')).text()).toBe('AAA');
  });
  it('reports explicit no-score oversize gate, and URL validator supplies normalized value', () => {
    const result = evaluatePreScanGate({ originalHost: 'public.example', finalUrl: 'https://public.example', statusCode: 200, failureReason: 'oversize', pageTitle: 'Legitimate', html: '<html/>', contentLength: 9 });
    expect(result).toMatchObject({ go: false, gate: 'oversize', message: expect.stringContaining('No scores') });
    expect(isValidWebUrl('not a url').valid).toBe(false);
    expect(isValidWebUrl('EXAMPLE.COM/path').normalized).toBe('https://example.com/path');
  });
});
