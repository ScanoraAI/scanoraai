/**
 * Field-level AES-256-GCM encryption for site credentials.
 *
 * Key derivation: PBKDF2-SHA256 from BETTER_AUTH_SECRET + fixed salt.
 * Each field gets a unique random IV — same plaintext encrypts differently
 * every time, preventing ciphertext comparison attacks.
 *
 * Wire format (stored in DB): "<iv_hex>:<authTag_hex>:<ciphertext_hex>"
 *
 * NEVER log, email, or return decrypted values outside the admin panel.
 */

import { createCipheriv, createDecipheriv, pbkdf2Sync, randomBytes } from 'crypto';
import { getSecret } from '@/lib/secrets';

const ALGORITHM = 'aes-256-gcm';
const KEY_LEN = 32;       // 256 bits
const IV_LEN = 12;        // 96 bits — GCM standard
const TAG_LEN = 16;       // 128-bit auth tag
const PBKDF2_ITER = 100_000;
const SALT = Buffer.from('scanoraai-credentials-v1', 'utf8');

let _key: Buffer | null = null;

function getKey(): Buffer {
  if (_key) return _key;
  const secret = String(getSecret('BETTER_AUTH_SECRET') ?? '');
  if (!secret) throw new Error('BETTER_AUTH_SECRET not set — cannot encrypt credentials');
  _key = pbkdf2Sync(secret, SALT, PBKDF2_ITER, KEY_LEN, 'sha256');
  return _key;
}

export function encrypt(plaintext: string): string {
  if (!plaintext) return '';
  const key = getKey();
  const iv = randomBytes(IV_LEN);
  const cipher = createCipheriv(ALGORITHM, key, iv, { authTagLength: TAG_LEN });
  const encrypted = Buffer.concat([cipher.update(plaintext, 'utf8'), cipher.final()]);
  const tag = cipher.getAuthTag();
  return `${iv.toString('hex')}:${tag.toString('hex')}:${encrypted.toString('hex')}`;
}

export function decrypt(ciphertext: string): string {
  if (!ciphertext) return '';
  const parts = ciphertext.split(':');
  if (parts.length !== 3) throw new Error('Invalid ciphertext format');
  const [ivHex, tagHex, dataHex] = parts as [string, string, string];
  const key = getKey();
  const iv = Buffer.from(ivHex, 'hex');
  const tag = Buffer.from(tagHex, 'hex');
  const data = Buffer.from(dataHex, 'hex');
  const decipher = createDecipheriv(ALGORITHM, key, iv, { authTagLength: TAG_LEN });
  decipher.setAuthTag(tag);
  return decipher.update(data).toString('utf8') + decipher.final('utf8');
}

/** Encrypt only if value is non-empty, otherwise return null. */
export function encryptField(value: string | undefined | null): string | null {
  if (!value || !value.trim()) return null;
  return encrypt(value.trim());
}

/** Decrypt only if value is non-empty, otherwise return empty string. */
export function decryptField(value: string | null | undefined): string {
  if (!value) return '';
  try {
    return decrypt(value);
  } catch {
    return '[decryption error]';
  }
}
