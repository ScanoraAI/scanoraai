/**
 * DELETE /api/my/profile
 *
 * Permanently deletes the authenticated user's account.
 * Cascades to: session, account (auth provider links).
 * Does NOT cascade to: orders, audit_results — those rows have nullable userId
 * and are deliberately preserved for legal/accounting reasons; we just null
 * out the user_id link so they remain in the system but unattributed.
 *
 * Body: { confirmEmail: string } — must match the user's email exactly.
 *
 * Admin accounts cannot be self-deleted (returns 403). Ask another admin to
 * remove the role first.
 */
import type { Request, Response } from 'express';
import { eq, sql } from 'drizzle-orm';
import { db } from '../../../db/client.js';
import {
  user as userTable, orders, auditResults, siteAudits,
} from '../../../db/schema.js';
import { requireUser } from '../../../user-session.js';

export default async function handler(req: Request, res: Response): Promise<void> {
  const u = await requireUser(req, res);
  if (!u) return;

  const body = (req.body ?? {}) as { confirmEmail?: unknown };
  const confirm = typeof body.confirmEmail === 'string' ? body.confirmEmail.trim() : '';

  try {
    // Look up the row so we can validate isAdmin and confirm email match
    const rows = await db.select({
      id: userTable.id, email: userTable.email, isAdmin: userTable.isAdmin,
    }).from(userTable).where(eq(userTable.id, u.userId)).limit(1);

    const row = rows[0];
    if (!row) {
      res.status(404).json({ error: 'Account not found.' });
      return;
    }
    if (row.isAdmin) {
      res.status(403).json({
        error: 'Admin accounts cannot be self-deleted. Ask another admin to remove the role first.',
      });
      return;
    }
    if (confirm.toLowerCase() !== row.email.toLowerCase()) {
      res.status(400).json({ error: 'Email confirmation does not match.' });
      return;
    }

    // Null out user_id on rows we want to preserve (anonymise rather than delete)
    await db.update(orders).set({ userId: null }).where(eq(orders.userId, u.userId));
    await db.update(auditResults).set({ userId: sql`NULL` }).where(eq(auditResults.userId, u.userId));
    await db.update(siteAudits).set({ userId: sql`NULL` }).where(eq(siteAudits.userId, u.userId));

    // Delete the user — sessions and accounts cascade via FK
    await db.delete(userTable).where(eq(userTable.id, u.userId));

    console.log(JSON.stringify({
      event: 'my.profile.delete', userId: u.userId, email: row.email,
    }));

    res.json({ success: true });
  } catch (err) {
    console.error(JSON.stringify({
      event: 'my.profile.delete.error',
      error: err instanceof Error ? err.message : String(err),
    }));
    res.status(500).json({ error: 'Failed to delete account.' });
  }
}
