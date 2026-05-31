/**
 * DELETE /api/admin/users/:userId
 * Delete a user account. Admin only. Cannot delete self.
 */
import type { Request, Response } from 'express';
import { db } from '../../../../db/client.js';
import { user } from '../../../../db/schema.js';
import { requireAdmin } from '../../../../admin-middleware.js';
import { eq } from 'drizzle-orm';

export default async function handler(req: Request, res: Response): Promise<void> {
  const admin = await requireAdmin(req, res);
  if (!admin) return;

  const { userId } = req.params as { userId: string };

  if (userId === admin.userId) {
    res.status(400).json({ error: 'You cannot delete your own account' }); return;
  }

  await db!.delete(user).where(eq(user.id, userId));
  res.json({ success: true });
}
