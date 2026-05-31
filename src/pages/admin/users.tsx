/**
 * /admin/users — User management dashboard
 * List all users, change roles, add new users, delete users.
 */
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Helmet } from '@dr.pogodin/react-helmet';
import { authClient } from '@/lib/auth/auth-client';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from '@/components/ui/select';
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription,
} from '@/components/ui/dialog';
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import {
  ShoppingBag, RefreshCw, LogOut, UserPlus, Trash2, Shield, User, Briefcase,
  CheckCircle2, AlertCircle, ArrowLeft,
} from 'lucide-react';

type Role = 'admin' | 'staff' | 'user';

interface UserRow {
  id: string;
  name: string;
  email: string;
  isAdmin: boolean;
  isStaff: boolean;
  emailVerified: boolean;
  createdAt: string;
}

const ROLE_BADGE: Record<Role, string> = {
  admin: 'bg-indigo-500/15 text-indigo-300 border-indigo-500/30',
  staff: 'bg-purple-500/15 text-purple-300 border-purple-500/30',
  user:  'bg-slate-500/15 text-slate-400 border-slate-500/30',
};

function getRole(u: UserRow): Role {
  if (u.isAdmin) return 'admin';
  if (u.isStaff) return 'staff';
  return 'user';
}

export default function AdminUsersPage() {
  const { data: session, isPending } = authClient.useSession();
  const [users, setUsers] = useState<UserRow[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [toast, setToast] = useState('');

  // Add user modal
  const [addOpen, setAddOpen] = useState(false);
  const [addForm, setAddForm] = useState({ name: '', email: '', password: '', role: 'user' as Role });
  const [addError, setAddError] = useState('');
  const [addLoading, setAddLoading] = useState(false);

  // Delete confirm
  const [deleteUserId, setDeleteUserId] = useState<string | null>(null);
  const [deleteLoading, setDeleteLoading] = useState(false);

  const me = session?.user as { id: string; email: string; isAdmin?: boolean } | undefined;
  const isAdmin = me?.isAdmin === true;

  useEffect(() => { if (isAdmin) void loadUsers(); }, [isAdmin]);

  function showToast(msg: string) {
    setToast(msg);
    setTimeout(() => setToast(''), 3000);
  }

  async function loadUsers() {
    setLoading(true); setError('');
    try {
      const res = await fetch('/api/admin/users', { credentials: 'include' });
      const data = await res.json() as { users?: UserRow[]; error?: string };
      if (!res.ok) { setError(data.error ?? 'Failed to load users.'); return; }
      setUsers(data.users ?? []);
    } catch { setError('Network error.'); }
    finally { setLoading(false); }
  }

  async function changeRole(userId: string, role: Role) {
    try {
      const res = await fetch(`/api/admin/users/${userId}/role`, {
        method: 'PATCH', headers: { 'Content-Type': 'application/json' },
        credentials: 'include', body: JSON.stringify({ role }),
      });
      const data = await res.json() as { error?: string };
      if (!res.ok) { showToast(data.error ?? 'Failed to update role'); return; }
      setUsers(prev => prev.map(u => u.id === userId
        ? { ...u, isAdmin: role === 'admin', isStaff: role === 'staff' }
        : u
      ));
      showToast('Role updated');
    } catch { showToast('Network error'); }
  }

  async function addUser() {
    setAddError(''); setAddLoading(true);
    try {
      const res = await fetch('/api/admin/users', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        credentials: 'include', body: JSON.stringify(addForm),
      });
      const data = await res.json() as { user?: UserRow; error?: string };
      if (!res.ok) { setAddError(data.error ?? 'Failed to create user'); return; }
      setUsers(prev => [data.user!, ...prev]);
      setAddOpen(false);
      setAddForm({ name: '', email: '', password: '', role: 'user' });
      showToast('User created successfully');
    } catch { setAddError('Network error'); }
    finally { setAddLoading(false); }
  }

  async function deleteUser() {
    if (!deleteUserId) return;
    setDeleteLoading(true);
    try {
      const res = await fetch(`/api/admin/users/${deleteUserId}`, {
        method: 'DELETE', credentials: 'include',
      });
      const data = await res.json() as { error?: string };
      if (!res.ok) { showToast(data.error ?? 'Failed to delete user'); return; }
      setUsers(prev => prev.filter(u => u.id !== deleteUserId));
      showToast('User deleted');
    } catch { showToast('Network error'); }
    finally { setDeleteLoading(false); setDeleteUserId(null); }
  }

  if (isPending) return (
    <div className="min-h-screen bg-[#0d0f1a] flex items-center justify-center">
      <div className="w-6 h-6 border-2 border-indigo-500 border-t-transparent rounded-full animate-spin" />
    </div>
  );

  if (!session || !isAdmin) return (
    <div className="min-h-screen bg-[#0d0f1a] flex items-center justify-center px-4">
      <Helmet><title>Access Denied — ScanoraAI</title><meta name="robots" content="noindex" /></Helmet>
      <div className="text-center">
        <AlertCircle className="w-10 h-10 text-red-400 mx-auto mb-4" />
        <h1 className="text-xl font-bold text-white mb-4">Admin access required</h1>
        <Link to="/login"><Button className="bg-indigo-600 hover:bg-indigo-500">Sign in</Button></Link>
      </div>
    </div>
  );

  const admins = users.filter(u => u.isAdmin).length;
  const staff  = users.filter(u => u.isStaff).length;
  const regular = users.filter(u => !u.isAdmin && !u.isStaff).length;

  return (
    <div className="min-h-screen bg-[#0d0f1a] py-8 px-4 sm:px-6">
      <Helmet><title>Users — ScanoraAI Admin</title><meta name="robots" content="noindex" /></Helmet>

      {/* Toast */}
      {toast && (
        <div className="fixed top-4 right-4 z-50 flex items-center gap-2 bg-[#1a1a2e] border border-green-500/30 text-green-300 text-sm px-4 py-3 rounded-xl shadow-xl">
          <CheckCircle2 className="w-4 h-4" /> {toast}
        </div>
      )}

      <div className="max-w-5xl mx-auto">

        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-8">
          <div className="flex items-center gap-3">
            <Link to="/admin/orders">
              <button className="text-slate-500 hover:text-slate-300 transition-colors">
                <ArrowLeft className="w-5 h-5" />
              </button>
            </Link>
            <div>
              <h1 className="text-2xl font-bold text-white">User Management</h1>
              <p className="text-sm text-slate-400 mt-0.5">{users.length} total accounts</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Link to="/admin/orders">
              <Button variant="outline" size="sm" className="border-[#2d2d4e] text-slate-300 bg-[#1a1a2e] hover:bg-[#252544]">
                <ShoppingBag className="w-4 h-4 mr-2" /> Orders
              </Button>
            </Link>
            <Button onClick={() => setAddOpen(true)} size="sm" className="bg-indigo-600 hover:bg-indigo-500">
              <UserPlus className="w-4 h-4 mr-2" /> Add User
            </Button>
            <Button onClick={() => authClient.signOut()} variant="outline" size="sm" className="border-[#2d2d4e] text-slate-300 bg-[#1a1a2e] hover:bg-[#252544]">
              <LogOut className="w-4 h-4 mr-2" /> Sign out
            </Button>
          </div>
        </div>

        {/* Role summary cards */}
        <div className="grid grid-cols-3 gap-4 mb-8">
          <RoleCard icon={<Shield className="w-4 h-4" />} label="Admins" count={admins} color="indigo"
            desc="Full access to all panels and settings" />
          <RoleCard icon={<Briefcase className="w-4 h-4" />} label="Staff" count={staff} color="purple"
            desc="Can view orders, cannot change roles" />
          <RoleCard icon={<User className="w-4 h-4" />} label="Customers" count={regular} color="slate"
            desc="Regular users — access to their own orders" />
        </div>

        {/* Role permissions legend */}
        <div className="bg-[#1a1a2e] border border-[#2d2d4e] rounded-xl p-4 mb-6">
          <h3 className="text-xs uppercase tracking-wider text-slate-500 font-semibold mb-3">Permission Matrix</h3>
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead>
                <tr className="text-slate-500">
                  <th className="text-left py-1.5 pr-4 font-medium">Permission</th>
                  <th className="text-center py-1.5 px-3 font-medium text-indigo-400">Admin</th>
                  <th className="text-center py-1.5 px-3 font-medium text-purple-400">Staff</th>
                  <th className="text-center py-1.5 px-3 font-medium text-slate-400">User</th>
                </tr>
              </thead>
              <tbody className="text-slate-400">
                {[
                  ['View all orders', true, true, false],
                  ['Update order status', true, true, false],
                  ['View credentials', true, false, false],
                  ['Add admin notes', true, true, false],
                  ['Manage users & roles', true, false, false],
                  ['View own orders', true, true, true],
                  ['Edit own profile', true, true, true],
                ].map(([perm, admin, staff, user]) => (
                  <tr key={String(perm)} className="border-t border-[#2d2d4e]/50">
                    <td className="py-1.5 pr-4">{String(perm)}</td>
                    <td className="text-center py-1.5 px-3">{admin ? <span className="text-green-400">✓</span> : <span className="text-slate-700">—</span>}</td>
                    <td className="text-center py-1.5 px-3">{staff ? <span className="text-green-400">✓</span> : <span className="text-slate-700">—</span>}</td>
                    <td className="text-center py-1.5 px-3">{user ? <span className="text-green-400">✓</span> : <span className="text-slate-700">—</span>}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {error && <div className="bg-red-500/10 border border-red-500/30 rounded-lg p-4 text-red-300 text-sm mb-6">{error}</div>}

        {/* Users table */}
        <div className="bg-[#1a1a2e] border border-[#2d2d4e] rounded-xl overflow-hidden">
          <div className="flex items-center justify-between px-4 py-3 border-b border-[#2d2d4e]">
            <span className="text-sm font-medium text-white">All Users</span>
            <Button onClick={loadUsers} variant="ghost" size="sm" className="text-slate-400 hover:text-white h-7 px-2">
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            </Button>
          </div>
          {loading && users.length === 0 ? (
            <div className="p-12 text-center text-slate-500">Loading users…</div>
          ) : users.length === 0 ? (
            <div className="p-12 text-center text-slate-500">No users found.</div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-[#0d0f1a] border-b border-[#2d2d4e]">
                  <tr className="text-left text-xs uppercase tracking-wider text-slate-400">
                    <th className="px-4 py-3 font-medium">User</th>
                    <th className="px-4 py-3 font-medium">Role</th>
                    <th className="px-4 py-3 font-medium">Joined</th>
                    <th className="px-4 py-3 font-medium text-right">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {users.map(u => {
                    const role = getRole(u);
                    const isSelf = u.id === me?.id;
                    return (
                      <tr key={u.id} className="border-b border-[#2d2d4e] hover:bg-[#0d0f1a]/50">
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-3">
                            <div className="w-8 h-8 rounded-full bg-indigo-500/20 border border-indigo-500/30 flex items-center justify-center text-indigo-300 text-xs font-bold shrink-0">
                              {(u.name || u.email).charAt(0).toUpperCase()}
                            </div>
                            <div>
                              <div className="text-white font-medium flex items-center gap-1.5">
                                {u.name || '—'}
                                {isSelf && <span className="text-[10px] text-indigo-400 bg-indigo-500/10 border border-indigo-500/20 px-1.5 py-0.5 rounded">you</span>}
                              </div>
                              <div className="text-xs text-slate-500">{u.email}</div>
                            </div>
                          </div>
                        </td>
                        <td className="px-4 py-3">
                          <Select value={role} onValueChange={v => changeRole(u.id, v as Role)} disabled={isSelf}>
                            <SelectTrigger className={`h-7 text-xs border w-28 ${ROLE_BADGE[role]}`}>
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent className="bg-[#1a1a2e] border-[#2d2d4e] text-white">
                              <SelectItem value="admin">
                                <span className="flex items-center gap-1.5"><Shield className="w-3 h-3 text-indigo-400" /> Admin</span>
                              </SelectItem>
                              <SelectItem value="staff">
                                <span className="flex items-center gap-1.5"><Briefcase className="w-3 h-3 text-purple-400" /> Staff</span>
                              </SelectItem>
                              <SelectItem value="user">
                                <span className="flex items-center gap-1.5"><User className="w-3 h-3 text-slate-400" /> User</span>
                              </SelectItem>
                            </SelectContent>
                          </Select>
                        </td>
                        <td className="px-4 py-3 text-xs text-slate-500">
                          {new Date(u.createdAt).toLocaleDateString()}
                        </td>
                        <td className="px-4 py-3 text-right">
                          {!isSelf && (
                            <Button size="sm" variant="outline" onClick={() => setDeleteUserId(u.id)}
                              className="h-7 w-7 p-0 border-[#2d2d4e] text-slate-600 hover:text-red-400 hover:border-red-500/30 bg-[#0d0f1a]">
                              <Trash2 className="w-3.5 h-3.5" />
                            </Button>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      {/* Add User modal */}
      <Dialog open={addOpen} onOpenChange={open => { setAddOpen(open); if (!open) { setAddError(''); setAddForm({ name: '', email: '', password: '', role: 'user' }); } }}>
        <DialogContent className="bg-[#1a1a2e] border-[#2d2d4e] text-white max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2"><UserPlus className="w-4 h-4 text-indigo-400" /> Add New User</DialogTitle>
            <DialogDescription className="text-slate-400 text-xs">Create an account and assign a role immediately</DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-1.5">
              <Label className="text-slate-300 text-sm">Full Name</Label>
              <Input value={addForm.name} onChange={e => setAddForm({ ...addForm, name: e.target.value })}
                placeholder="Jane Smith" className="bg-[#0d0f1a] border-[#2d2d4e] text-white placeholder-slate-600" />
            </div>
            <div className="space-y-1.5">
              <Label className="text-slate-300 text-sm">Email</Label>
              <Input type="email" value={addForm.email} onChange={e => setAddForm({ ...addForm, email: e.target.value })}
                placeholder="jane@example.com" className="bg-[#0d0f1a] border-[#2d2d4e] text-white placeholder-slate-600" required />
            </div>
            <div className="space-y-1.5">
              <Label className="text-slate-300 text-sm">Password</Label>
              <Input type="password" value={addForm.password} onChange={e => setAddForm({ ...addForm, password: e.target.value })}
                placeholder="Min 8 characters" minLength={8} className="bg-[#0d0f1a] border-[#2d2d4e] text-white placeholder-slate-600" required />
            </div>
            <div className="space-y-1.5">
              <Label className="text-slate-300 text-sm">Role</Label>
              <Select value={addForm.role} onValueChange={v => setAddForm({ ...addForm, role: v as Role })}>
                <SelectTrigger className="bg-[#0d0f1a] border-[#2d2d4e] text-white">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent className="bg-[#1a1a2e] border-[#2d2d4e] text-white">
                  <SelectItem value="admin"><span className="flex items-center gap-2"><Shield className="w-3.5 h-3.5 text-indigo-400" /> Admin — full access</span></SelectItem>
                  <SelectItem value="staff"><span className="flex items-center gap-2"><Briefcase className="w-3.5 h-3.5 text-purple-400" /> Staff — view orders, no credentials</span></SelectItem>
                  <SelectItem value="user"><span className="flex items-center gap-2"><User className="w-3.5 h-3.5 text-slate-400" /> User — customer account</span></SelectItem>
                </SelectContent>
              </Select>
            </div>
            {addError && (
              <div className="flex items-center gap-2 text-sm text-red-400 bg-red-500/10 border border-red-500/20 rounded-lg p-3">
                <AlertCircle className="w-4 h-4 shrink-0" /> {addError}
              </div>
            )}
            <div className="flex justify-end gap-2 pt-2">
              <Button variant="outline" size="sm" onClick={() => setAddOpen(false)} className="border-[#2d2d4e] text-slate-300">Cancel</Button>
              <Button size="sm" onClick={addUser} disabled={addLoading || !addForm.email || !addForm.password}
                className="bg-indigo-600 hover:bg-indigo-500">
                {addLoading ? 'Creating…' : 'Create User'}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Delete confirm */}
      <AlertDialog open={deleteUserId !== null} onOpenChange={open => { if (!open) setDeleteUserId(null); }}>
        <AlertDialogContent className="bg-[#1a1a2e] border-[#2d2d4e] text-white">
          <AlertDialogHeader>
            <AlertDialogTitle>Delete this user?</AlertDialogTitle>
            <AlertDialogDescription className="text-slate-400">
              This will permanently delete the account and all associated sessions. Their orders will remain in the system.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className="bg-[#0d0f1a] border-[#2d2d4e] text-slate-300 hover:bg-[#252544]">Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={deleteUser} disabled={deleteLoading}
              className="bg-red-600 hover:bg-red-500 text-white">
              {deleteLoading ? 'Deleting…' : 'Delete User'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

function RoleCard({ icon, label, count, color, desc }: {
  icon: React.ReactNode; label: string; count: number;
  color: 'indigo' | 'purple' | 'slate'; desc: string;
}) {
  const colors = {
    indigo: 'bg-indigo-500/10 border-indigo-500/20 text-indigo-400',
    purple: 'bg-purple-500/10 border-purple-500/20 text-purple-400',
    slate:  'bg-slate-500/10 border-slate-500/20 text-slate-400',
  };
  return (
    <div className="bg-[#1a1a2e] border border-[#2d2d4e] rounded-xl p-4">
      <div className={`inline-flex items-center justify-center w-8 h-8 rounded-lg border mb-3 ${colors[color]}`}>{icon}</div>
      <div className="text-2xl font-bold text-white">{count}</div>
      <div className="text-sm font-medium text-slate-300 mt-0.5">{label}</div>
      <div className="text-xs text-slate-600 mt-1">{desc}</div>
    </div>
  );
}
