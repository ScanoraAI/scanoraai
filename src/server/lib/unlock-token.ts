/**
 * Signed unlock tokens for guest checkout.
 *
 * The report page must not be unlockable by writing a flag into localStorage:
 * anyone could do that. After a verified payment the server issues a token
 * that binds the report id to the paid order, signed with BETTER_AUTH_SECRET.
 * The client can only present it, never mint it.
 */
import crypto from 'node:crypto';
import { getSecret } from '@/lib/secrets';

export interface UnlockClaims {
  /** report id */
  r: string;
  /** razorpay order id */
  o: string;
  /** customer email the order was recorded against */
  e: string;
  /** expiry, epoch ms */
  x: number;
}

const TOKEN_TTL_MS = 7 * 24 * 60 * 60 * 1000;

function signingKey(): string | null {
  try {
    const secret = getSecret('BETTER_AUTH_SECRET');
    return secret && secret.length >= 16 ? secret : null;
  } catch {
    return null;
  }
}

export function issueUnlockToken(input: { reportId: string; orderId: string; email: string }): string | null {
  const key = signingKey();
  if (!key || !input.reportId) return null;
  const claims: UnlockClaims = {
    r: input.reportId,
    o: input.orderId,
    e: input.email,
    x: Date.now() + TOKEN_TTL_MS,
  };
  const body = Buffer.from(JSON.stringify(claims), 'utf8').toString('base64url');
  const sig = crypto.createHmac('sha256', key).update(body).digest('base64url');
  return `${body}.${sig}`;
}

export function verifyUnlockToken(token: unknown, reportId: string): boolean {
  const key = signingKey();
  if (!key || typeof token !== 'string' || !reportId) return false;
  const parts = token.split('.');
  if (parts.length !== 2 || !parts[0] || !parts[1]) return false;
  const expected = crypto.createHmac('sha256', key).update(parts[0]).digest('base64url');
  const a = Buffer.from(expected, 'utf8');
  const b = Buffer.from(parts[1], 'utf8');
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return false;
  try {
    const claims = JSON.parse(Buffer.from(parts[0], 'base64url').toString('utf8')) as UnlockClaims;
    return claims.r === reportId && typeof claims.x === 'number' && claims.x > Date.now();
  } catch {
    return false;
  }
}
