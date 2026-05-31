/**
 * AES-256-GCM credential encryption tests.
 *
 * What we're guaranteeing:
 *   1. encrypt → decrypt is the identity for any UTF-8 string we'd realistically store
 *      (SFTP creds, SSH PEM keys, WP app passwords, Unicode customer notes).
 *   2. Each encrypt() call uses a fresh random IV — same plaintext encrypts
 *      differently every time. (Without this, ciphertext comparison leaks
 *      whether two fields hold the same value.)
 *   3. Tampering with any of {iv, authTag, ciphertext} causes decryption to throw —
 *      i.e. GCM auth tag is actually being checked. This is the property that
 *      stops an attacker who has DB write access from silently swapping in a
 *      different password.
 *   4. Wire format is the documented "iv:tag:ct" hex triple.
 *   5. encryptField returns null for empty input (so DB stores NULL, not "").
 *   6. decryptField returns "[decryption error]" instead of throwing — the admin
 *      panel must keep rendering even if one row is corrupt.
 */
import { describe, it, expect, beforeEach, vi } from 'vitest';

// Stable secret so the derived key is deterministic within the test.
vi.mock('@/lib/secrets', () => ({
  getSecret: (name: string) => (name === 'BETTER_AUTH_SECRET' ? 'test_secret_super_long_value_xxxxxx' : ''),
}));

// Import after the mock is registered.
const mod = await import('../credentials-crypto.js');
const { encrypt, decrypt, encryptField, decryptField } = mod;

describe('credentials-crypto', () => {
  beforeEach(() => {
    // The module caches a derived key on the module scope; we don't reset it
    // because every test uses the same mocked secret.
  });

  it('round-trips a simple ASCII string', () => {
    const ct = encrypt('sftp_password_123');
    expect(decrypt(ct)).toBe('sftp_password_123');
  });

  it('round-trips a multi-line PEM key', () => {
    const pem = '-----BEGIN OPENSSH PRIVATE KEY-----\nb3BlbnNzaC1rZXktdjEAAAAA\n-----END OPENSSH PRIVATE KEY-----\n';
    const ct = encrypt(pem);
    expect(decrypt(ct)).toBe(pem);
  });

  it('round-trips Unicode + emoji', () => {
    const v = 'café 🚀 日本語 — fin.';
    expect(decrypt(encrypt(v))).toBe(v);
  });

  it('produces a fresh IV on every call (randomized ciphertext)', () => {
    const a = encrypt('same plaintext');
    const b = encrypt('same plaintext');
    expect(a).not.toBe(b);
    // But both decrypt to the original.
    expect(decrypt(a)).toBe('same plaintext');
    expect(decrypt(b)).toBe('same plaintext');
  });

  it('uses the documented "iv:tag:ct" hex triple wire format', () => {
    const ct = encrypt('hello');
    const parts = ct.split(':');
    expect(parts).toHaveLength(3);
    const [iv, tag, body] = parts as [string, string, string];
    // 12-byte IV = 24 hex chars; 16-byte tag = 32 hex chars; body must be hex.
    expect(iv).toMatch(/^[0-9a-f]{24}$/);
    expect(tag).toMatch(/^[0-9a-f]{32}$/);
    expect(body).toMatch(/^[0-9a-f]+$/);
  });

  it('throws when ciphertext body has been tampered', () => {
    const ct = encrypt('sensitive');
    const [iv, tag, body] = ct.split(':') as [string, string, string];
    const flipped = (body[0] === '0' ? '1' : '0') + body.slice(1);
    expect(() => decrypt(`${iv}:${tag}:${flipped}`)).toThrow();
  });

  it('throws when auth tag has been tampered', () => {
    const ct = encrypt('sensitive');
    const [iv, tag, body] = ct.split(':') as [string, string, string];
    const flipped = (tag[0] === '0' ? '1' : '0') + tag.slice(1);
    expect(() => decrypt(`${iv}:${flipped}:${body}`)).toThrow();
  });

  it('throws when IV has been tampered', () => {
    const ct = encrypt('sensitive');
    const [iv, tag, body] = ct.split(':') as [string, string, string];
    const flipped = (iv[0] === '0' ? '1' : '0') + iv.slice(1);
    expect(() => decrypt(`${flipped}:${tag}:${body}`)).toThrow();
  });

  it('throws on malformed wire format', () => {
    expect(() => decrypt('not-a-valid-ciphertext')).toThrow(/format/i);
    expect(() => decrypt('only:two')).toThrow(/format/i);
  });

  it('encryptField returns null for empty/whitespace input', () => {
    expect(encryptField('')).toBeNull();
    expect(encryptField(null)).toBeNull();
    expect(encryptField(undefined)).toBeNull();
    expect(encryptField('   ')).toBeNull();
  });

  it('encryptField trims input before encrypting', () => {
    const ct = encryptField('  with-spaces  ');
    expect(ct).not.toBeNull();
    expect(decrypt(ct!)).toBe('with-spaces');
  });

  it('decryptField returns empty string for null/undefined', () => {
    expect(decryptField(null)).toBe('');
    expect(decryptField(undefined)).toBe('');
  });

  it('decryptField returns "[decryption error]" for corrupt ciphertext (does not throw)', () => {
    const ct = encrypt('valid');
    const [iv, tag, body] = ct.split(':') as [string, string, string];
    const corrupt = `${iv}:${tag}:${(body[0] === '0' ? '1' : '0') + body.slice(1)}`;
    expect(decryptField(corrupt)).toBe('[decryption error]');
  });

  // ── Additional edge-case tests ─────────────────────────────────────────

  it('encrypt("") returns "" (empty passthrough — encryptField handles null storage)', () => {
    // The low-level encrypt() has an early-return for falsy input.
    // encryptField() is the public API that maps empty → null;
    // encrypt() itself is used internally and must not blow up on empty.
    expect(encrypt('')).toBe('');
  });

  it('decrypt("") returns "" (symmetric with encrypt)', () => {
    expect(decrypt('')).toBe('');
  });

  it('round-trips a very long RSA-4096 private key (>3 KB)', () => {
    // Simulate a realistic 4096-bit PEM key body (base64 lines).
    const lines = Array.from({ length: 50 }, (_, i) =>
      Buffer.from(`line${i}`.repeat(12)).toString('base64').slice(0, 64),
    );
    const bigPem = `-----BEGIN RSA PRIVATE KEY-----\n${lines.join('\n')}\n-----END RSA PRIVATE KEY-----\n`;
    expect(bigPem.length).toBeGreaterThan(3000);
    const ct = encrypt(bigPem);
    expect(decrypt(ct)).toBe(bigPem);
  });

  it('ciphertext body length scales with plaintext length', () => {
    const short = encrypt('a');
    const long  = encrypt('a'.repeat(1000));
    const shortBodyLen = short.split(':')[2]!.length;
    const longBodyLen  = long.split(':')[2]!.length;
    // AES-CTR mode: ciphertext is same length as plaintext.
    expect(longBodyLen).toBeGreaterThan(shortBodyLen);
  });

  it('encryptField round-trips through decryptField', () => {
    const plaintext = 'sftp_user_roundtrip_test';
    const ct = encryptField(plaintext);
    expect(ct).not.toBeNull();
    expect(decryptField(ct)).toBe(plaintext);
  });

  it('two different plaintexts never produce the same ciphertext', () => {
    const a = encrypt('password_one');
    const b = encrypt('password_two');
    expect(a).not.toBe(b);
    // And they decrypt to their respective originals.
    expect(decrypt(a)).toBe('password_one');
    expect(decrypt(b)).toBe('password_two');
  });

  it('IV is exactly 12 bytes (24 hex) — GCM-standard length', () => {
    // Lock the IV length so a future refactor can't silently switch to a
    // non-standard size that would break interop with stored ciphertexts.
    const ct = encrypt('iv length check');
    const iv = ct.split(':')[0]!;
    expect(iv.length).toBe(24);
  });

  it('auth tag is exactly 16 bytes (32 hex) — 128-bit GCM tag', () => {
    // Locks TAG_LEN. A shorter tag would weaken the integrity guarantee.
    const ct = encrypt('tag length check');
    const tag = ct.split(':')[1]!;
    expect(tag.length).toBe(32);
  });

  it('round-trips a 100 KB plaintext (well beyond any real credential field)', () => {
    // Stress test: even though no real credential is this big, we want to
    // know the crypto path handles large payloads without truncation or
    // memory issues. Useful future-proofing if we ever store larger blobs
    // (full WP backups, exported configs, etc.).
    const huge = 'x'.repeat(100 * 1024);
    const ct = encrypt(huge);
    const back = decrypt(ct);
    expect(back.length).toBe(huge.length);
    expect(back).toBe(huge);
  });
});

// ── Key-derivation guard — needs a fresh module load with a different mock.
describe('credentials-crypto — key derivation guard', () => {
  it('throws a clear error when BETTER_AUTH_SECRET is unset', async () => {
    // The key is cached on the module scope after first use, so we have to
    // reset modules and re-mock the secrets helper to return empty.
    vi.resetModules();
    vi.doMock('@/lib/secrets', () => ({
      getSecret: (_name: string) => '',
    }));
    const fresh = await import('../credentials-crypto.js');
    expect(() => fresh.encrypt('anything')).toThrow(/BETTER_AUTH_SECRET/);
    vi.doUnmock('@/lib/secrets');
    vi.resetModules();
  });
});
