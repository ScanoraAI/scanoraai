/**
 * PATCH /api/admin/users/:userId/role
 * Update a user's role (admin / staff / user). Admin only.
 */
import type { Request, Response } from 'express';
import { db } from '../../../../../db/client.js';
import { user } from '../../../../../db/schema.js';
import { requireAdmin } from '../../../../../admin-middleware.js';
import { eq } from 'drizzle-orm';

export default async function handler(req: Request, res: Response): Promise<void> {
  const admin = await requireAdmin(req, res);
  if (!admin) return;

  const { userId } = req.params as { userId: string };
  const { role } = req.body as { role: 'admin' | 'staff' | 'user' };

  if (!['admin', 'staff', 'user'].includes(role)) {
    res.status(400).json({ error: 'role must be admin, staff, or user' }); return;
  }

  // Prevent self-demotion
  if (userId === admin.userId && role !== 'admin') {
    res.status(400).json({ error: 'You cannot remove your own admin role' }); return;
  }

  await db!.update(user)
    .set({ isAdmin: role === 'admin', isStaff: role === 'staff', updatedAt: new Date() })
    .where(eq(user.id, userId));

  res.json({ success: true, userId, role });
}
