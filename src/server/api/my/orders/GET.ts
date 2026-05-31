/**
 * GET /api/my/orders
 *
 * Returns the authenticated user's orders, sorted newest first.
 * Used by the customer dashboard at /my-orders.
 *
 * Matching strategy: returns orders where `user_id` equals the session user id
 * OR `customer_email` equals the session user's email (covers orders placed
 * before login, or where the email matched but session was missing).
 */
import type { Request, Response } from 'express';
import { eq, or, desc } from 'drizzle-orm';
import { db } from '../../../db/client.js';
import { orders, siteCredentials } from '../../../db/schema.js';
import { requireUser } from '../../../user-session.js';

const STATUS_LABEL: Record<string, string> = {
  awaiting_credentials: 'Awaiting site credentials',
  in_progress: 'Rebuild in progress',
  delivered: 'Delivered',
  refunded: 'Refunded',
};

const STATUS_PROGRESS: Record<string, number> = {
  awaiting_credentials: 25,
  in_progress: 60,
  delivered: 100,
  refunded: 0,
};

export default async function handler(req: Request, res: Response): Promise<void> {
  const user = await requireUser(req, res);
  if (!user) return;

  try {
    const rows = await db!.select({
      id: orders.id,
      razorpayOrderId: orders.razorpayOrderId,
      razorpayPaymentId: orders.razorpayPaymentId,
      siteUrl: orders.siteUrl,
      tierName: orders.tierName,
      amountPaid: orders.amountPaid,
      currency: orders.currency,
      status: orders.status,
      credentialsReceived: orders.credentialsReceived,
      paidAt: orders.paidAt,
      deliveredAt: orders.deliveredAt,
      createdAt: orders.createdAt,
      updatedAt: orders.updatedAt,
    })
      .from(orders)
      .where(or(
        eq(orders.userId, user.userId),
        eq(orders.customerEmail, user.email),
      ))
      .orderBy(desc(orders.createdAt))
      .limit(50);

    // For each order, look up whether site_credentials exists (without leaking
    // any encrypted values).
    const orderIds = rows.map(r => r.id);
    const credRows = orderIds.length
      ? await db!.select({ orderId: siteCredentials.orderId, submittedAt: siteCredentials.submittedAt })
          .from(siteCredentials)
      : [];
    const credByOrder = new Map(credRows.map(c => [c.orderId, c]));

    const enriched = rows.map(o => {
      const cred = credByOrder.get(o.id);
      const formattedAmount = o.amountPaid != null && o.currency
        ? `${(o.amountPaid / 100).toFixed(2)} ${o.currency}`
        : null;
      return {
        id: o.id,
        razorpayOrderId: o.razorpayOrderId,
        siteUrl: o.siteUrl,
        tierName: o.tierName,
        amountPaid: o.amountPaid,
        currency: o.currency,
        formattedAmount,
        status: o.status,
        statusLabel: STATUS_LABEL[o.status] ?? o.status,
        progressPercent: STATUS_PROGRESS[o.status] ?? 0,
        credentialsReceived: o.credentialsReceived,
        credentialsSubmittedAt: cred?.submittedAt ?? null,
        paidAt: o.paidAt,
        deliveredAt: o.deliveredAt,
        createdAt: o.createdAt,
        updatedAt: o.updatedAt,
      };
    });

    res.json({ orders: enriched });
  } catch (err) {
    console.error(JSON.stringify({
      event: 'my.orders.error',
      error: err instanceof Error ? err.message : String(err),
    }));
    res.status(500).json({ error: 'Failed to load your orders.' });
  }
}
