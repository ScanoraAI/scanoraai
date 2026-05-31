/**
 * Razorpay Checkout.js loader + helper (client-only).
 *
 * Usage:
 *   import { openRazorpayCheckout } from '@/lib/razorpay/checkout';
 *   await openRazorpayCheckout({ orderId, amount, currency, keyId, customer, ... });
 *
 * Loads https://checkout.razorpay.com/v1/checkout.js once, opens the modal,
 * and resolves on success / rejects on dismiss or failure. The caller is
 * responsible for POSTing the success payload to /api/razorpay/verify-payment.
 */

declare global {
  interface Window {
    Razorpay?: new (options: RazorpayOptions) => RazorpayInstance;
  }
}

export interface RazorpaySuccess {
  razorpay_payment_id: string;
  razorpay_order_id: string;
  razorpay_signature: string;
}

interface RazorpayOptions {
  key: string;
  amount: number;
  currency: string;
  name: string;
  description?: string;
  order_id: string;
  prefill?: { name?: string; email?: string; contact?: string };
  notes?: Record<string, string>;
  theme?: { color?: string };
  handler: (response: RazorpaySuccess) => void;
  modal?: { ondismiss?: () => void; escape?: boolean };
}

interface RazorpayInstance {
  open: () => void;
  on: (event: string, handler: (resp: { error: { description?: string } }) => void) => void;
}

const SCRIPT_SRC = 'https://checkout.razorpay.com/v1/checkout.js';
let scriptPromise: Promise<void> | null = null;

function loadScript(): Promise<void> {
  if (typeof window === 'undefined') {
    return Promise.reject(new Error('Razorpay can only be opened in the browser.'));
  }
  if (window.Razorpay) return Promise.resolve();
  if (scriptPromise) return scriptPromise;

  scriptPromise = new Promise<void>((resolve, reject) => {
    const existing = document.querySelector<HTMLScriptElement>(`script[src="${SCRIPT_SRC}"]`);
    if (existing) {
      existing.addEventListener('load', () => resolve());
      existing.addEventListener('error', () => reject(new Error('Failed to load Razorpay Checkout.')));
      return;
    }
    const s = document.createElement('script');
    s.src = SCRIPT_SRC;
    s.async = true;
    s.onload = () => resolve();
    s.onerror = () => {
      scriptPromise = null;
      reject(new Error('Failed to load Razorpay Checkout.'));
    };
    document.head.appendChild(s);
  });
  return scriptPromise;
}

export interface OpenCheckoutParams {
  keyId: string;
  orderId: string;
  amount: number;
  currency: string;
  name: string;
  description?: string;
  prefill?: { name?: string; email?: string; contact?: string };
  notes?: Record<string, string>;
  themeColor?: string;
}

export async function openRazorpayCheckout(params: OpenCheckoutParams): Promise<RazorpaySuccess> {
  await loadScript();
  if (!window.Razorpay) throw new Error('Razorpay not available.');

  return new Promise<RazorpaySuccess>((resolve, reject) => {
    const rzp = new window.Razorpay!({
      key: params.keyId,
      amount: params.amount,
      currency: params.currency,
      name: params.name,
      ...(params.description !== undefined && { description: params.description }),
      order_id: params.orderId,
      ...(params.prefill !== undefined && { prefill: params.prefill }),
      ...(params.notes !== undefined && { notes: params.notes }),
      theme: { color: params.themeColor ?? '#6366F1' },
      handler: (response) => resolve(response),
      modal: {
        ondismiss: () => reject(new Error('cancelled')),
        escape: true,
      },
    });

    rzp.on('payment.failed', (resp) => {
      reject(new Error(resp.error?.description ?? 'Payment failed.'));
    });

    rzp.open();
  });
}
