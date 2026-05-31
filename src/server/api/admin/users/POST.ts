/**
 * POST /api/admin/users
 * Create a new user with a specified role. Admin only.
 */
import type { Request, Response } from 'express';
import { db } from '../../../db/client.js';
import { user } from '../../../db/schema.js';
import { requireAdmin } from '../../../admin-middleware.js';
import { getAuth } from '@/lib/auth/auth.js';
import { eq } from 'drizzle-orm';

export default async function handler(req: Request, res: Response): Promise<void> {
  const admin = await requireAdmin(req, res);
  if (!admin) return;

  const { name, email, password, role } = req.body as {
    name: string; email: string; password: string; role: 'admin' | 'staff' | 'user';
  };

  if (!email || !password || !name) {
    res.status(400).json({ error: 'name, email, and password are required' }); return;
  }
  if (!['admin', 'staff', 'user'].includes(role)) {
    res.status(400).json({ error: 'role must be admin, staff, or user' }); return;
  }
  if (password.length < 8) {
    res.status(400).json({ error: 'Password must be at least 8 characters' }); return;
  }

  // Use BetterAuth to create the account (handles password hashing)
  const auth = getAuth();
  const result = await auth.api.signUpEmail({
    body: { name, email, password },
  });

  if (!result || !('user' in result)) {
    res.status(400).json({ error: 'Failed to create user — email may already be in use' }); return;
  }

  const newUser = result.user as { id: string };

  // Set role flags
  if (role !== 'user') {
    await db!.update(user)
      .set({
        isAdmin: role === 'admin',
        isStaff: role === 'staff',
      })
      .where(eq(user.id, newUser.id));
  }

  const [created] = await db!
    .select({ id: user.id, name: user.name, email: user.email, isAdmin: user.isAdmin, isStaff: user.isStaff, createdAt: user.createdAt })
    .from(user)
    .where(eq(user.id, newUser.id));

  res.status(201).json({ success: true, user: created });
}
