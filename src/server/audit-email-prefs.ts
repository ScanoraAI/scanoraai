/**
 * audit-email-prefs.ts
 *
 * Manages per-user audit email preferences.
 * Uses a separate table so we never touch BetterAuth's user table.
 *
 * - generateUnsubscribeToken()  — creates a signed token for one-click unsubscribe
 * - isOptedOut()                — checks if a user has unsubscribed
 * - optOut()                    — marks a user as opted out via token
 */
import { randomBytes, createHmac } from 'node:crypto';
import { db } from './db/client.js';
import { sql } from 'drizzle-orm';

// ── Ensure table exists ───────────────────────────────────────────────────────
let _tableEnsured = false;
async function ensureTable(): Promise<void> {
  if (_tableEnsured) return;
  try {
    await db.execute(sql.raw(`
      CREATE TABLE IF NOT EXISTS \`audit_email_prefs\` (
        \`user_id\`            varchar(36)  NOT NULL,
        \`opted_out\`          tinyint(1)   NOT NULL DEFAULT 0,
        \`unsubscribe_token\`  varchar(64)  NOT NULL,
        \`updated_at\`         timestamp    NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        PRIMARY KEY (\`user_id\`)
      )
    `));
    _tableEnsured = true;
  } catch {
    // Table may already exist — fine
    _tableEnsured = true;
  }
}

// ── Token generation ──────────────────────────────────────────────────────────
const TOKEN_SECRET = 'scanoraai-unsub-v1';

export function generateUnsubscribeToken(userId: string): string {
  const rand = randomBytes(16).toString('hex');
  const sig  = createHmac('sha256', TOKEN_SECRET).update(`${userId}:${rand}`).digest('hex').slice(0, 16);
  return `${rand}${sig}`;
}

export async function getOrCreateToken(userId: string): Promise<string> {
  await ensureTable();
  const rows = await db.execute(
    sql.raw(`SELECT unsubscribe_token, opted_out FROM audit_email_prefs WHERE user_id = '${userId.replace(/'/g, '')}' LIMIT 1`)
  ) as unknown as Array<Array<{ unsubscribe_token: string; opted_out: number }>>;
  const row = (rows[0] as unknown as Array<{ unsubscribe_token: string; opted_out: number }>)?.[0];
  if (row?.unsubscribe_token) return row.unsubscribe_token;

  const token = generateUnsubscribeToken(userId);
  await db.execute(
    sql.raw(`INSERT IGNORE INTO audit_email_prefs (user_id, opted_out, unsubscribe_token) VALUES ('${userId.replace(/'/g, '')}', 0, '${token}')`)
  );
  return token;
}

export async function isOptedOut(userId: string): Promise<boolean> {
  await ensureTable();
  const rows = await db.execute(
    sql.raw(`SELECT opted_out FROM audit_email_prefs WHERE user_id = '${userId.replace(/'/g, '')}' LIMIT 1`)
  ) as unknown as Array<Array<{ opted_out: number }>>;
  const row = (rows[0] as unknown as Array<{ opted_out: number }>)?.[0];
  return row?.opted_out === 1;
}

export async function optOutByToken(token: string): Promise<{ ok: boolean; alreadyOptedOut?: boolean }> {
  await ensureTable();
  if (!token || token.length > 64) return { ok: false };
  const safeToken = token.replace(/[^a-f0-9]/g, '');
  const rows = await db.execute(
    sql.raw(`SELECT user_id, opted_out FROM audit_email_prefs WHERE unsubscribe_token = '${safeToken}' LIMIT 1`)
  ) as unknown as Array<Array<{ user_id: string; opted_out: number }>>;
  const row = (rows[0] as unknown as Array<{ user_id: string; opted_out: number }>)?.[0];
  if (!row) return { ok: false };
  if (row.opted_out === 1) return { ok: true, alreadyOptedOut: true };
  await db.execute(
    sql.raw(`UPDATE audit_email_prefs SET opted_out = 1 WHERE user_id = '${row.user_id.replace(/'/g, '')}'`)
  );
  return { ok: true };
}
