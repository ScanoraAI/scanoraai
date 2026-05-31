/**
 * Customer-facing order-confirmation email.
 *
 * Sent from BOTH the `/api/razorpay/verify-payment` happy path AND the
 * `/api/webhooks/razorpay` safety-net path. Whichever inserts the orders
 * row "first wins" — the other path is a no-op (idempotency check is on
 * `razorpayOrderId`). The customer therefore receives exactly one
 * confirmation email per order, even if both paths run.
 *
 * The reply-to is admin@scanoraai.com so anyone who hits "Reply" lands
 * in the operator inbox. The from-address is left unset; the Airo email
 * gateway picks the canonical sender for the verified domain (currently
 * scanoraai.com once the sending-domain DNS has been verified).
 */
import { sendEmail } from './email.js';

export interface CustomerOrderEmailInput {
  customerEmail: string;
  customerName?: string | null;
  customerPhone?: string | null;
  siteUrl: string;
  tierName?: string | null;
  /** Amount charged in the smallest currency unit (paise for INR). */
  amountPaid: number | null;
  currency: string;
  razorpayOrderId: string;
  razorpayPaymentId: string;
  /** Free-text intake notes echoed from checkout. Optional. */
  intakeNotes?: string | null;
}

const SITE_URL = 'https://scanoraai.com';
const ADMIN_REPLY_TO = 'admin@scanoraai.com';

function escapeHtml(s: string): string {
  return s
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function formatAmount(input: { amountPaid: number | null; currency: string }): string {
  if (input.amountPaid == null) return 'N/A';
  return `${(input.amountPaid / 100).toFixed(2)} ${input.currency}`;
}

/**
 * Send the customer-facing order-confirmation email. Errors are swallowed
 * by the caller — email failure must never abort the order flow.
 */
export async function sendCustomerOrderConfirmation(
  input: CustomerOrderEmailInput,
): Promise<void> {
  const firstName = (input.customerName?.split(' ')[0] ?? '').trim() || 'there';
  const formattedAmount = formatAmount({
    amountPaid: input.amountPaid,
    currency: input.currency,
  });
  const tierLabel = input.tierName ?? 'Site rebuild';
  const credentialsUrl = `${SITE_URL}/credentials?order=${encodeURIComponent(input.razorpayOrderId)}`;
  const myOrdersUrl = `${SITE_URL}/my-orders`;

  const subject = `Payment received — ${tierLabel} (Order ${input.razorpayOrderId})`;

  const text = [
    `Hi ${firstName},`,
    ``,
    `Thanks for your order — your payment has been received and your ScanoraAI rebuild is now in our queue.`,
    ``,
    `Order details`,
    `  Package:        ${tierLabel}`,
    `  Site URL:       ${input.siteUrl}`,
    `  Amount paid:    ${formattedAmount}`,
    `  Order ID:       ${input.razorpayOrderId}`,
    `  Payment ID:     ${input.razorpayPaymentId}`,
    ``,
    `What happens next`,
    `  1. We'll send a separate, secure link to collect the credentials we need to start work.`,
    `     (Watch your inbox — usually within a few hours, definitely within 24 hours.)`,
    `  2. Once we have credentials, we begin the rebuild and update you at every milestone.`,
    `  3. Typical delivery is 7–14 days from credentials received.`,
    ``,
    `If you need to share credentials right now, you can use this link:`,
    `${credentialsUrl}`,
    ``,
    `Track this order anytime at ${myOrdersUrl}`,
    ``,
    `Questions or changes? Just reply to this email — a real person reads every reply.`,
    ``,
    `— The ScanoraAI team`,
    `${SITE_URL}`,
    ``,
    `---`,
    `This is a transactional receipt for an order you placed at scanoraai.com.`,
    `If you didn't make this purchase, please reply immediately so we can investigate.`,
  ].join('\n');

  const html = `<!DOCTYPE html>
<html><head><meta charset="utf-8"><title>${escapeHtml(subject)}</title></head>
<body style="font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Helvetica,Arial,sans-serif;background:#ffffff;color:#1f2937;margin:0;padding:0;line-height:1.55">
<div style="max-width:560px;margin:0 auto;padding:32px 24px">
  <p style="margin:0 0 16px;font-size:16px">Hi ${escapeHtml(firstName)},</p>

  <p style="margin:0 0 16px;font-size:15px">
    Thanks for your order — your payment has been received and your ScanoraAI rebuild is now in our queue.
  </p>

  <h2 style="margin:24px 0 8px;font-size:14px;font-weight:700;color:#0f172a;letter-spacing:0.02em">Order details</h2>
  <table role="presentation" cellpadding="0" cellspacing="0" style="width:100%;border-collapse:collapse;margin:0 0 16px">
    <tr>
      <td style="padding:6px 0;font-size:14px;color:#64748b;width:130px">Package</td>
      <td style="padding:6px 0;font-size:14px;color:#0f172a;font-weight:600">${escapeHtml(tierLabel)}</td>
    </tr>
    <tr>
      <td style="padding:6px 0;font-size:14px;color:#64748b">Site URL</td>
      <td style="padding:6px 0;font-size:14px;color:#0f172a">${escapeHtml(input.siteUrl)}</td>
    </tr>
    <tr>
      <td style="padding:6px 0;font-size:14px;color:#64748b">Amount paid</td>
      <td style="padding:6px 0;font-size:14px;color:#0f172a;font-weight:600">${escapeHtml(formattedAmount)}</td>
    </tr>
    <tr>
      <td style="padding:6px 0;font-size:14px;color:#64748b">Order ID</td>
      <td style="padding:6px 0;font-size:13px;color:#475569;font-family:'SFMono-Regular',Menlo,Consolas,monospace">${escapeHtml(input.razorpayOrderId)}</td>
    </tr>
    <tr>
      <td style="padding:6px 0;font-size:14px;color:#64748b">Payment ID</td>
      <td style="padding:6px 0;font-size:13px;color:#475569;font-family:'SFMono-Regular',Menlo,Consolas,monospace">${escapeHtml(input.razorpayPaymentId)}</td>
    </tr>
  </table>

  <h2 style="margin:24px 0 8px;font-size:14px;font-weight:700;color:#0f172a;letter-spacing:0.02em">What happens next</h2>
  <ol style="margin:0 0 20px;padding-left:20px;font-size:15px;color:#374151">
    <li style="margin-bottom:6px">We'll send a separate, secure link to collect the credentials we need to start work — usually within a few hours, always within 24.</li>
    <li style="margin-bottom:6px">Once we have credentials, we begin the rebuild and update you at every milestone.</li>
    <li>Typical delivery is 7–14 days from credentials received.</li>
  </ol>

  <p style="margin:0 0 16px;font-size:15px">
    Need to share credentials right now? Use this link:
    <br>
    <a href="${escapeHtml(credentialsUrl)}" style="color:#4f46e5;text-decoration:underline;word-break:break-all">${escapeHtml(credentialsUrl)}</a>
  </p>

  <p style="margin:0 0 16px;font-size:15px">
    Track this order anytime at <a href="${escapeHtml(myOrdersUrl)}" style="color:#4f46e5;text-decoration:underline">${escapeHtml(myOrdersUrl)}</a>.
  </p>

  <p style="margin:0 0 8px;font-size:15px">Questions or changes? Just reply to this email — a real person reads every reply.</p>

  <p style="margin:24px 0 0;font-size:15px">— The ScanoraAI team</p>

  <hr style="border:none;border-top:1px solid #e5e7eb;margin:32px 0 16px">
  <p style="margin:0;font-size:12px;color:#6b7280">
    This is a transactional receipt for an order you placed at scanoraai.com.
    If you didn't make this purchase, please reply immediately so we can investigate.
  </p>
</div>
</body></html>`;

  await sendEmail({
    to: input.customerEmail,
    subject,
    html,
    text,
    replyTo: ADMIN_REPLY_TO,
  });
}
