/**
 * Pending checkout records.
 *
 * A row is written when a Razorpay order is created, before any money moves,
 * so that a repeated create-order call (double click, retried request, flaky
 * network) returns the SAME Razorpay order instead of minting a second one.
 * verify-payment and the webhook flip the row to paid.
 *
 * The table is created on first use with CREATE TABLE IF NOT EXISTS so a
 * deploy needs no migration step.
 */
import { sql } from 'drizzle-orm';
import { db } from '../db/client.js';

let ensured = false;

export async function ensurePendingOrdersTable(): Promise<void> {
  if (ensured) return;
  await db.execute(sql`
    CREATE TABLE IF NOT EXISTS pending_orders (
      id INT AUTO_INCREMENT PRIMARY KEY,
      idempotency_key VARCHAR(128) NOT NULL,
      razorpay_order_id VARCHAR(255) NOT NULL,
      plan_ids VARCHAR(255) NOT NULL,
      amount_minor INT NOT NULL,
      currency VARCHAR(8) NOT NULL,
      status VARCHAR(32) NOT NULL DEFAULT 'created',
      created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
      UNIQUE KEY uniq_pending_idem (idempotency_key)
    )
  `);
  ensured = true;
}

export interface PendingOrder {
  idempotencyKey: string;
  razorpayOrderId: string;
  planIds: string;
  amountMinor: number;
  currency: string;
  status: string;
}

export async function findPendingOrder(idempotencyKey: string): Promise<PendingOrder | null> {
  const rows = (await db.execute(sql`
    SELECT idempotency_key, razorpay_order_id, plan_ids, amount_minor, currency, status
    FROM pending_orders
    WHERE idempotency_key = ${idempotencyKey}
    LIMIT 1
  `)) as unknown as Array<Array<Record<string, unknown>>>;
  const first = Array.isArray(rows) ? (rows[0] as unknown as Array<Record<string, unknown>>) : [];
  const row = Array.isArray(first) ? first[0] : undefined;
  if (!row) return null;
  return {
    idempotencyKey: String(row.idempotency_key),
    razorpayOrderId: String(row.razorpay_order_id),
    planIds: String(row.plan_ids),
    amountMinor: Number(row.amount_minor),
    currency: String(row.currency),
    status: String(row.status),
  };
}

export async function recordPendingOrder(input: {
  idempotencyKey: string;
  razorpayOrderId: string;
  planIds: string;
  amountMinor: number;
  currency: string;
}): Promise<void> {
  await db.execute(sql`
    INSERT INTO pending_orders (idempotency_key, razorpay_order_id, plan_ids, amount_minor, currency, status)
    VALUES (${input.idempotencyKey}, ${input.razorpayOrderId}, ${input.planIds}, ${input.amountMinor}, ${input.currency}, 'created')
  `);
}

export async function markPendingPaid(razorpayOrderId: string): Promise<void> {
  try {
    await db.execute(sql`
      UPDATE pending_orders SET status = 'paid' WHERE razorpay_order_id = ${razorpayOrderId} LIMIT 1
    `);
  } catch {
    /* non-fatal: the orders row is the source of truth */
  }
}

/**
 * orders.report_id — which audit report a purchase unlocks. Added on first
 * use so a deploy needs no migration step; a duplicate-column error means it
 * is already there and is ignored.
 */
let columnsEnsured = false;

export async function ensureOrdersReportColumn(): Promise<void> {
  if (columnsEnsured) return;
  try {
    await db.execute(sql`ALTER TABLE orders ADD COLUMN report_id VARCHAR(128) NULL`);
  } catch {
    /* already present */
  }
  columnsEnsured = true;
}
