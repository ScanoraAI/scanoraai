/**
 * GET /api/admin/users
 * List all users with role info. Admin only.
 */
import type { Request, Response } from 'express';
import { db } from '../../../db/client.js';
import { user } from '../../../db/schema.js';
import { requireAdmin } from '../../../admin-middleware.js';
import { desc } from 'drizzle-orm';

export default async function handler(req: Request, res: Response): Promise<void> {
  const admin = await requireAdmin(req, res);
  if (!admin) return;

  const users = await db!
    .select({
      id: user.id,
      name: user.name,
      email: user.email,
      isAdmin: user.isAdmin,
      isStaff: user.isStaff,
      emailVerified: user.emailVerified,
      createdAt: user.createdAt,
    })
    .from(user)
    .orderBy(desc(user.createdAt));

  res.json({ users });
}
