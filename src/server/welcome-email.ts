/**
 * Welcome email — sent to a newly-signed-up user.
 *
 * Plain-text-leaning HTML, no emoji, no big CTAs. Goal is to build sender
 * reputation BEFORE any transactional/billing email goes out, which materially
 * reduces spam-folder rate for later order/credential emails.
 *
 * Called from BetterAuth's databaseHooks.user.create.after hook in
 * src/lib/auth/auth.ts — that path runs server-side immediately on user
 * creation, so it doesn't depend on the session-cookie being set on the
 * client (which is the failure mode of the previous client-side fire-and-
 * forget /api/welcome-email approach).
 *
 * The /api/welcome-email endpoint is also wired as a fallback. To avoid
 * double-sending when both fire (hook + client fallback after signup), we
 * keep an in-memory "recently sent" set keyed by userId with a 10-minute
 * TTL. The window is short enough that a manual "resend" days later
 * still works; long enough to cover any race between the two paths.
 */
import { sendEmail } from './email.js';

const RECENT_SENDS = new Map<string, number>();
const DEDUPE_WINDOW_MS = 10 * 60_000; // 10 minutes

function pruneExpired(now: number): void {
  for (const [k, ts] of RECENT_SENDS) {
    if (now - ts > DEDUPE_WINDOW_MS) RECENT_SENDS.delete(k);
  }
}

export async function sendWelcomeEmail(input: {
  email: string;
  name?: string | null;
  userId: string;
}): Promise<{ sent: boolean; deduped?: boolean }> {
  const { email, userId } = input;
  const now = Date.now();
  pruneExpired(now);

  const lastSent = RECENT_SENDS.get(userId);
  if (lastSent !== undefined && now - lastSent < DEDUPE_WINDOW_MS) {
    console.log(JSON.stringify({
      event: 'welcome_email.deduped',
      userId,
      email,
      ageMs: now - lastSent,
    }));
    return { sent: false, deduped: true };
  }

  // Mark as sent BEFORE awaiting the gateway so a second concurrent caller
  // (hook + fallback racing) doesn't both pass the dedupe check.
  RECENT_SENDS.set(userId, now);

  const firstName = (input.name?.split(' ')[0] ?? '').trim() || 'there';

  try {
    await sendEmail({
      to: email,
      subject: `Welcome to ScanoraAI`,
      html: `<!DOCTYPE html>
<html><head><meta charset="utf-8"><title>Welcome to ScanoraAI</title></head>
<body style="font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Helvetica,Arial,sans-serif;background:#ffffff;color:#1f2937;margin:0;padding:0;line-height:1.55">
<div style="max-width:560px;margin:0 auto;padding:32px 24px">
  <p style="margin:0 0 16px;font-size:16px">Hi ${escapeHtml(firstName)},</p>

  <p style="margin:0 0 16px;font-size:15px">
    Thanks for creating your ScanoraAI account. You can now run unlimited audits and order site rebuilds whenever you need them.
  </p>

  <p style="margin:0 0 16px;font-size:15px">
    A quick heads-up: future emails from us — order confirmations, progress updates, and delivery notices — will come from this same address. If this message landed in your spam or promotions folder, please mark it as <strong>"Not spam"</strong> or move it to your inbox so you don't miss anything important about your orders.
  </p>

  <p style="margin:0 0 16px;font-size:15px">A few things you can do next:</p>
  <ul style="margin:0 0 20px;padding-left:20px;font-size:15px;color:#374151">
    <li style="margin-bottom:6px">Run a free site audit at <a href="https://scanoraai.com" style="color:#4f46e5;text-decoration:underline">scanoraai.com</a></li>
    <li style="margin-bottom:6px">Browse rebuild plans at <a href="https://scanoraai.com/products" style="color:#4f46e5;text-decoration:underline">scanoraai.com/products</a></li>
    <li>View your order history anytime at <a href="https://scanoraai.com/my-orders" style="color:#4f46e5;text-decoration:underline">scanoraai.com/my-orders</a></li>
  </ul>

  <p style="margin:0 0 8px;font-size:15px">If you have any questions, just reply to this email — a real person reads every reply.</p>

  <p style="margin:24px 0 0;font-size:15px">— The ScanoraAI team</p>

  <hr style="border:none;border-top:1px solid #e5e7eb;margin:32px 0 16px">
  <p style="margin:0;font-size:12px;color:#6b7280">
    You're receiving this because you signed up at scanoraai.com. This is a one-time welcome message — we don't send marketing emails.
  </p>
</div>
</body></html>`,
    text: [
      `Hi ${firstName},`,
      ``,
      `Thanks for creating your ScanoraAI account. You can now run unlimited audits and order site rebuilds whenever you need them.`,
      ``,
      `A quick heads-up: future emails from us — order confirmations, progress updates, and delivery notices — will come from this same address. If this message landed in your spam or promotions folder, please mark it as "Not spam" or move it to your inbox so you don't miss anything important about your orders.`,
      ``,
      `A few things you can do next:`,
      `  - Run a free site audit at https://scanoraai.com`,
      `  - Browse rebuild plans at https://scanoraai.com/products`,
      `  - View your order history at https://scanoraai.com/my-orders`,
      ``,
      `If you have any questions, just reply to this email — a real person reads every reply.`,
      ``,
      `— The ScanoraAI team`,
      ``,
      `---`,
      `You're receiving this because you signed up at scanoraai.com. This is a one-time welcome message — we don't send marketing emails.`,
    ].join('\n'),
    replyTo: 'admin@scanoraai.com',
  });
  } catch (err) {
    // Clear the dedupe slot so a retry actually retries instead of being
    // silently suppressed for the next 10 minutes.
    RECENT_SENDS.delete(userId);
    throw err;
  }

  console.log(JSON.stringify({ event: 'welcome_email.sent', userId, email }));
  return { sent: true };
}

function escapeHtml(s: string): string {
  return s
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}
