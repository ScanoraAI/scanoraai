/**
 * Response decoding in the pinned transport.
 *
 * The pinned transport writes the request by hand, so it also owns what the
 * fetch layer used to do: a caller that asks for gzip, deflate or br gets
 * compressed bytes back. Returning them undecoded made every audit of a
 * compressing site parse binary as HTML (null titles, no schema, no canonical).
 *
 * The rule now is stricter than decoding: a body we cannot decode, or an
 * encoding we do not support, is a terminal `decode` failure. A scan must never
 * report a normal result over bytes it could not read.
 */
import { describe, it, expect } from 'vitest';
import { brotliCompressSync, gzipSync, deflateSync } from 'node:zlib';
import { decodeBody, PinnedRequestError } from '../pinned-request';

const HTML = '<!doctype html><html><head><title>Scanora</title></head><body>hello</body></html>';

const codeOf = (fn: () => unknown): string | null => {
  try {
    fn();
    return null;
  } catch (err) {
    return err instanceof PinnedRequestError ? err.code : 'not-a-pinned-error';
  }
};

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
    expect(codeOf(() => decodeBody(bomb, 'gzip', 64 * 1024))).toBe('size');
  });

  it('fails with decode, never passes through, when the encoding is unsupported', () => {
    // Behaviour changed deliberately: this used to hand back the wire bytes.
    // Wire bytes labelled as the page are exactly the misleading audit the
    // failure mode must prevent, so it is now a terminal failure.
    expect(codeOf(() => decodeBody(Buffer.from('x'), 'zstd', 1024))).toBe('decode');
    expect(codeOf(() => decodeBody(Buffer.from('x'), 'compress', 1024))).toBe('decode');
  });

  it('fails with decode when a supported encoding does not actually decode', () => {
    expect(codeOf(() => decodeBody(Buffer.from('not gzip at all'), 'gzip', 1024))).toBe('decode');
    expect(codeOf(() => decodeBody(Buffer.from([0x1f, 0x8b, 0x00]), 'gzip', 1024))).toBe('decode');
  });
});
