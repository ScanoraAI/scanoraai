/**
 * Razorpay Utility Functions
 *
 * Helper functions for Razorpay order creation and payment signature verification.
 * Server-only — uses the active key_secret which must NEVER reach the client.
 *
 * The KEY_ID is public-by-design (it's sent to checkout.js on the client) and
 * is exposed via /api/razorpay/create-order — DO NOT add KEY_ID to the
 * bundle-leak forbidden-patterns list.
 *
 * ─── Live vs Test mode ────────────────────────────────────────────────────────
 * If BOTH `LIVE_API_KEY` and `LIVE_SECRET_KEY` are configured, those are used
 * (production / live mode). Otherwise we fall back to `RAZORPAY_KEY_ID` /
 * `RAZORPAY_KEY_SECRET` (test mode). This makes the test → live cutover a
 * pure secrets-panel change with no code edits and no redeploy required —
 * the next request will pick up the live keys via the singleton reset below.
 */
import Razorpay from 'razorpay';
import crypto from 'node:crypto';
import { getSecret } from '@/lib/secrets';

let razorpayInstance: Razorpay | null = null;
let cachedKeyId: string | null = null;
let cachedKeySecret: string | null = null;

/**
 * Resolve the active Razorpay key pair.
 * Prefers LIVE_API_KEY / LIVE_SECRET_KEY when BOTH are present.
 * Falls back to RAZORPAY_KEY_ID / RAZORPAY_KEY_SECRET (test mode).
 *
 * Throws when neither pair is fully configured.
 */
function safeSecret(name: string): string {
  try { return String(getSecret(name) ?? '').trim(); } catch { return ''; }
}
export function getRazorpayDiagnostics(): { configured: boolean; mode: 'live'|'test'|'unconfigured'; keyPrefixMode: 'live'|'test'|'unknown'; modeMismatch: boolean; source: 'LIVE_API_KEY+LIVE_SECRET_KEY'|'RAZORPAY_KEY_ID+RAZORPAY_KEY_SECRET'|'none' } {
  const liveId = safeSecret('LIVE_API_KEY'), liveSecret = safeSecret('LIVE_SECRET_KEY');
  const testId = safeSecret('RAZORPAY_KEY_ID'), testSecret = safeSecret('RAZORPAY_KEY_SECRET');
  const usingLive = !!(liveId && liveSecret), usingTest = !usingLive && !!(testId && testSecret);
  const keyId = usingLive ? liveId : usingTest ? testId : '';
  const keyPrefixMode = keyId.startsWith('rzp_live_') ? 'live' : keyId.startsWith('rzp_test_') ? 'test' : 'unknown';
  const mode = usingLive ? 'live' : usingTest ? 'test' : 'unconfigured';
  return { configured: mode !== 'unconfigured', mode, keyPrefixMode, modeMismatch: keyPrefixMode !== 'unknown' && mode !== 'unconfigured' && keyPrefixMode !== mode,
    source: usingLive ? 'LIVE_API_KEY+LIVE_SECRET_KEY' : usingTest ? 'RAZORPAY_KEY_ID+RAZORPAY_KEY_SECRET' : 'none' };
}
function getActiveKeys(): { keyId: string; keySecret: string; mode: 'live' | 'test' } {
  const liveId = safeSecret('LIVE_API_KEY');
  const liveSecret = safeSecret('LIVE_SECRET_KEY');
  if (liveId && liveSecret) {
    return { keyId: liveId, keySecret: liveSecret, mode: 'live' };
  }

  const testId = safeSecret('RAZORPAY_KEY_ID');
  const testSecret = safeSecret('RAZORPAY_KEY_SECRET');
  if (testId && testSecret) {
    return { keyId: testId, keySecret: testSecret, mode: 'test' };
  }

  throw new Error(
    'Razorpay not configured. Add either LIVE_API_KEY + LIVE_SECRET_KEY (live mode) or RAZORPAY_KEY_ID + RAZORPAY_KEY_SECRET (test mode) via the secrets panel.',
  );
}

/**
 * Get configured Razorpay instance (singleton).
 * Throws if credentials are not configured.
 *
 * The singleton is invalidated automatically when the active key pair changes
 * (e.g. user flips test → live in the secrets panel and the next request
 * resolves to a different key id) — no manual restart required.
 */
export function getRazorpay(): Razorpay {
  const { keyId, keySecret } = getActiveKeys();
  if (!razorpayInstance || keyId !== cachedKeyId || keySecret !== cachedKeySecret) {
    razorpayInstance = new Razorpay({ key_id: keyId, key_secret: keySecret });
    cachedKeyId = keyId;
    cachedKeySecret = keySecret;
  }
  return razorpayInstance;
}

/**
 * Public Razorpay key ID — safe to send to the client.
 * Used by /api/razorpay/create-order so the client can open Razorpay Checkout.
 */
export function getPublicKeyId(): string {
  return getActiveKeys().keyId;
}

/**
 * Returns the active mode. Useful for log lines and the startup banner.
 */
export function getRazorpayMode(): 'live' | 'test' | 'unconfigured' {
  try {
    return getActiveKeys().mode;
  } catch {
    return 'unconfigured';
  }
}

/**
 * Verify a Razorpay payment signature returned by Checkout.js after success.
 *
 * Per Razorpay docs:
 *   expected = HMAC-SHA256(order_id + "|" + payment_id, KEY_SECRET)
 *   verified  = constant-time-equal(expected, razorpay_signature)
 *
 * Returns true only on a match. NEVER mark an order paid without this.
 */
export function verifyPaymentSignature(params: {
  orderId: string;
  paymentId: string;
  signature: string;
}): boolean {
  let keySecret: string;
  try {
    keySecret = getActiveKeys().keySecret;
  } catch {
    return false;
  }

  const expected = crypto
    .createHmac('sha256', keySecret)
    .update(`${params.orderId}|${params.paymentId}`)
    .digest('hex');

  const a = Buffer.from(expected, 'utf8');
  const b = Buffer.from(params.signature, 'utf8');
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

/**
 * Verify a Razorpay webhook signature.
 *
 * Per Razorpay docs the webhook signature is:
 *   HMAC-SHA256(rawBody, RAZORPAY_WEBHOOK_SECRET)
 *
 * Compare with the value in the X-Razorpay-Signature header.
 *
 * Note: the webhook secret is independent of test/live mode — it's whatever
 * value was configured when you created the webhook in the Razorpay Dashboard.
 */
export function verifyWebhookSignature(rawBody: Buffer | string, signature: string): boolean {
  const webhookSecret = safeSecret('RAZORPAY_WEBHOOK_SECRET');
  if (!webhookSecret) return false;
  const body = Buffer.isBuffer(rawBody) ? rawBody : Buffer.from(String(rawBody), 'utf8');
  const expected = crypto.createHmac('sha256', webhookSecret).update(body).digest('hex');
  const a = Buffer.from(expected, 'utf8');
  const b = Buffer.from(signature, 'utf8');
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}
