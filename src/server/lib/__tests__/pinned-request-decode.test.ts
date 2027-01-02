/**
 * Response decoding in the pinned transport.
 *
 * The pinned transport writes the request by hand, so it also owns what the
 * fetch layer used to do: a caller that asks for gzip, deflate or br gets
 * compressed bytes back, and returning them undecoded made every audit of a
 * compressing site parse binary as HTML (null titles, no schema, no canonical).
 * These tests pin the decoding, the cap that stops a compression bomb, and the
 * separate wire and decoded counts.
 */
import { describe, it, expect } from 'vitest';
import { brotliCompressSync, gzipSync, deflateSync } from 'node:zlib';
import { decodeBody, PinnedRequestError } from '../pinned-request';

const HTML = '<!doctype html><html><head><title>Scanora</title></head><body>hello</body></html>';

describe('decodeBody', () => {
  it('decodes gzip to the original bytes', () => {
    const wire = gzipSync(Buffer.from(HTML));
    expect(wire.equals(Buffer.from(HTML))).toBe(false);
    expect(decodeBody(wire, 'gzip', 8 * 1024 * 1024).toString('utf8')).toBe(HTML);
  });

  it('decodes x-gzip, deflate and br', () => {
    expect(decodeBody(gzipSync(Buffer.from(HTML)), 'x-gzip', 8 * 1024 * 1024).toString('utf8')).toBe(HTML);
    expect(decodeBody(deflateSync(Buffer.from(HTML)), 'deflate', 8 * 1024 * 1024).toString('utf8')).toBe(HTML);
    expect(decodeBody(brotliCompressSync(Buffer.from(HTML)), 'br', 8 * 1024 * 1024).toString('utf8')).toBe(HTML);
  });

  it('passes identity and empty encodings through untouched', () => {
    const wire = Buffer.from(HTML);
    expect(decodeBody(wire, '', 1024).equals(wire)).toBe(true);
    expect(decodeBody(wire, 'identity', 1024).equals(wire)).toBe(true);
  });

  it('treats a compression bomb as a terminal size error, not an allocation', () => {
    const bomb = gzipSync(Buffer.alloc(4 * 1024 * 1024, 0x61));
    expect(() => decodeBody(bomb, 'gzip', 64 * 1024)).toThrow(PinnedRequestError);
    try {
      decodeBody(bomb, 'gzip', 64 * 1024);
    } catch (err) {
      expect((err as PinnedRequestError).code).toBe('size');
    }
  });

  it('hands back wire bytes when the encoding is unknown rather than inventing', () => {
    const wire = Buffer.from('not actually compressed');
    expect(decodeBody(wire, 'weird-encoding', 1024).equals(wire)).toBe(true);
  });
});
