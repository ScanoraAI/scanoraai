/**
 * /admin/orders — Operator dashboard (enhanced)
 * Stats overview · Priority flags · Admin notes · Bulk status · Credential reveal
 */
import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { Helmet } from '@dr.pogodin/react-helmet';
import { authClient } from '@/lib/auth/auth-client';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from '@/components/ui/select';
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription,
} from '@/components/ui/dialog';
import {
  Lock, Eye, EyeOff, RefreshCw, Mail, CheckCircle2, AlertCircle, Copy,
  LogOut, Star, StickyNote, Users, ShoppingBag, Clock, TrendingUp, CheckCheck,
  ChevronDown, X, Search, FileSearch, LayoutDashboard, Database,
} from 'lucide-react';

type OrderStatus = 'awaiting_credentials' | 'in_progress' | 'delivered' | 'refunded';
type CredStatus  = 'pending' | 'received' | 'expired';

interface Order {
  id: number;
  razorpayOrderId: string;
  customerName: string | null;
  customerEmail: string;
  customerPhone: string | null;
  siteUrl: string;
  tierName: string | null;
  amountPaid: number | null;
  currency: string | null;
  status: OrderStatus;
  credentialsReceived: boolean;
  credentialStatus: CredStatus;
  paidAt: string | null;
  createdAt: string;
  adminNotes: string | null;
  priority: boolean;
  intakeNotes: string | null;
}

interface Credentials {
  orderId: number;
  siteUrl: string;
  submittedAt: string;
  expiresAt: string | null;
  sftp: { host: string; port: string; user: string; password: string; sshKey: string };
  wordpress: { adminUrl: string; appPassword: string };
  stagingUrls: string;
  permissionGranted: boolean;
}

const STATUS_COLORS: Record<OrderStatus, string> = {
  awaiting_credentials: 'bg-amber-500/15 text-amber-300 border-amber-500/30',
  in_progress:          'bg-indigo-500/15 text-indigo-300 border-indigo-500/30',
  delivered:            'bg-green-500/15 text-green-300 border-green-500/30',
  refunded:             'bg-slate-500/15 text-slate-300 border-slate-500/30',
};
const CRED_COLORS: Record<CredStatus, string> = {
  pending:  'bg-slate-500/15 text-slate-400 border-slate-500/30',
  received: 'bg-green-500/15 text-green-300 border-green-500/30',
  expired:  'bg-red-500/15 text-red-300 border-red-500/30',
};

export default function AdminOrdersPage() {
  const { data: session, isPending } = authClient.useSession();

  // Auth
  const [authForm, setAuthForm] = useState({ email: '', password: '' });
  const [authError, setAuthError] = useState('');
  const [authSubmitting, setAuthSubmitting] = useState(false);

  // Data
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | OrderStatus>('all');
  const [search, setSearch] = useState('');

  // Selection for bulk actions
  const [selected, setSelected] = useState<Set<number>>(new Set());
  const [bulkStatus, setBulkStatus] = useState<OrderStatus | ''>('');
  const [bulkLoading, setBulkLoading] = useState(false);

  // Notes modal
  const [notesOrderId, setNotesOrderId] = useState<number | null>(null);
  const [notesText, setNotesText] = useState('');
  const [notesSaving, setNotesSaving] = useState(false);

  // Credentials modal
  const [credsOpen, setCredsOpen] = useState(false);
  const [credsLoading, setCredsLoading] = useState(false);
  const [credsError, setCredsError] = useState('');
  const [creds, setCreds] = useState<Credentials | null>(null);
  const [showSecrets, setShowSecrets] = useState(false);
  const [activeOrderId, setActiveOrderId] = useState<number | null>(null);
  const [secondsUntilClose, setSecondsUntilClose] = useState(60);
  const inactivityRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const lastActivityRef = useRef<number>(Date.now());

  const user = session?.user as { id: string; email: string; name: string; isAdmin?: boolean } | undefined;
  const isAdmin = user?.isAdmin === true;

  useEffect(() => { if (isAdmin) void loadOrders(); }, [isAdmin]);

  async function loadOrders() {
    setLoading(true); setError('');
    try {
      const res = await fetch('/api/admin/orders', { credentials: 'include' });
      const data = await res.json() as { orders?: Order[]; error?: string };
      if (!res.ok) { setError(data.error ?? 'Failed to load orders.'); return; }
      setOrders((data.orders ?? []).slice().reverse());
      setSelected(new Set());
    } catch { setError('Network error.'); }
    finally { setLoading(false); }
  }

  async function handleAuth(e: React.FormEvent) {
    e.preventDefault(); setAuthError(''); setAuthSubmitting(true);
    try {
      const result = await authClient.signIn.email({ email: authForm.email, password: authForm.password });
      if (result.error) setAuthError(result.error.message ?? 'Sign-in failed.');
    } catch (err) { setAuthError(err instanceof Error ? err.message : 'Authentication failed.'); }
    finally { setAuthSubmitting(false); }
  }

  async function updateStatus(orderId: number, status: OrderStatus) {
    try {
      const res = await fetch(`/api/admin/orders/${orderId}/status`, {
        method: 'PATCH', headers: { 'Content-Type': 'application/json' },
        credentials: 'include', body: JSON.stringify({ status }),
      });
      if (res.ok) await loadOrders();
    } catch { /* ignore */ }
  }

  async function togglePriority(orderId: number, current: boolean) {
    try {
      await fetch(`/api/admin/orders/${orderId}/priority`, {
        method: 'PATCH', headers: { 'Content-Type': 'application/json' },
        credentials: 'include', body: JSON.stringify({ priority: !current }),
      });
      setOrders(prev => prev.map(o => o.id === orderId ? { ...o, priority: !current } : o));
    } catch { /* ignore */ }
  }

  async function saveNotes() {
    if (notesOrderId == null) return;
    setNotesSaving(true);
    try {
      await fetch(`/api/admin/orders/${notesOrderId}/notes`, {
        method: 'PATCH', headers: { 'Content-Type': 'application/json' },
        credentials: 'include', body: JSON.stringify({ notes: notesText }),
      });
      setOrders(prev => prev.map(o => o.id === notesOrderId ? { ...o, adminNotes: notesText || null } : o));
      setNotesOrderId(null);
    } catch { /* ignore */ }
    finally { setNotesSaving(false); }
  }

  async function runBulkStatus() {
    if (!bulkStatus || selected.size === 0) return;
    setBulkLoading(true);
    try {
      await fetch('/api/admin/orders/bulk-status', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ orderIds: Array.from(selected), status: bulkStatus }),
      });
      setBulkStatus(''); setSelected(new Set());
      await loadOrders();
    } catch { /* ignore */ }
    finally { setBulkLoading(false); }
  }

  async function viewCredentials(orderId: number) {
    setCredsOpen(true); setCredsLoading(true); setCredsError('');
    setCreds(null); setShowSecrets(false); setActiveOrderId(orderId);
    lastActivityRef.current = Date.now(); setSecondsUntilClose(60);
    try {
      const res = await fetch(`/api/admin/orders/${orderId}/credentials`, { credentials: 'include' });
      const data = await res.json() as Credentials | { error: string };
      if (!res.ok) setCredsError((data as { error: string }).error || 'Failed.');
      else setCreds(data as Credentials);
    } catch { setCredsError('Network error.'); }
    finally { setCredsLoading(false); }
  }

  async function logCredAction(action: 'reveal_field' | 'copy_field' | 'reveal_all' | 'modal_autoclose', field: string) {
    if (activeOrderId == null) return;
    try {
      await fetch(`/api/admin/orders/${activeOrderId}/credentials/audit`, {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        credentials: 'include', body: JSON.stringify({ action, field }),
      });
    } catch { console.warn('audit log failed', action, field); }
  }

  useEffect(() => {
    if (!credsOpen) {
      if (inactivityRef.current) { clearInterval(inactivityRef.current); inactivityRef.current = null; }
      return;
    }
    lastActivityRef.current = Date.now(); setSecondsUntilClose(60);
    inactivityRef.current = setInterval(() => {
      const idleMs = Date.now() - lastActivityRef.current;
      const remaining = Math.max(0, 60 - Math.floor(idleMs / 1000));
      setSecondsUntilClose(remaining);
      if (remaining === 0) {
        void logCredAction('modal_autoclose', '*');
        setCredsOpen(false); setCreds(null); setShowSecrets(false); setActiveOrderId(null);
      }
    }, 1000);
    return () => { if (inactivityRef.current) clearInterval(inactivityRef.current); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [credsOpen]);

  function bumpActivity() { lastActivityRef.current = Date.now(); setSecondsUntilClose(60); }

  const toggleSelect = (id: number) => setSelected(prev => {
    const next = new Set(prev);
    next.has(id) ? next.delete(id) : next.add(id);
    return next;
  });
  const toggleSelectAll = () => {
    if (selected.size === filtered.length) setSelected(new Set());
    else setSelected(new Set(filtered.map(o => o.id)));
  };

  // ── Loading ──
  if (isPending) return (
    <div className="min-h-screen bg-[#0d0f1a] flex items-center justify-center">
      <div className="w-6 h-6 border-2 border-indigo-500 border-t-transparent rounded-full animate-spin" />
    </div>
  );

  // ── Not signed in ──
  if (!session) return (
    <div className="min-h-screen bg-[#0d0f1a] flex items-center justify-center px-4">
      <Helmet><title>Admin Sign In — ScanoraAI</title><meta name="robots" content="noindex" /></Helmet>
      <div className="w-full max-w-sm">
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-12 h-12 bg-indigo-500/15 border border-indigo-500/30 rounded-xl mb-4">
            <Lock className="w-5 h-5 text-indigo-400" />
          </div>
          <h1 className="text-2xl font-bold text-white">Operator access</h1>
          <p className="text-sm text-slate-400 mt-2">Sign in to manage orders</p>
        </div>
        <form onSubmit={handleAuth} className="space-y-4 bg-[#1a1a2e] border border-[#2d2d4e] rounded-xl p-6">
          <div className="space-y-1.5">
            <Label className="text-slate-300 text-sm">Email</Label>
            <Input type="email" value={authForm.email} onChange={e => setAuthForm({ ...authForm, email: e.target.value })}
              className="bg-[#0d0f1a] border-[#2d2d4e] text-white" required />
          </div>
          <div className="space-y-1.5">
            <Label className="text-slate-300 text-sm">Password</Label>
            <Input type="password" value={authForm.password} onChange={e => setAuthForm({ ...authForm, password: e.target.value })}
              className="bg-[#0d0f1a] border-[#2d2d4e] text-white" minLength={8} required />
          </div>
          {authError && <div className="flex items-center gap-2 text-sm text-red-400"><AlertCircle className="w-4 h-4 shrink-0" />{authError}</div>}
          <Button type="submit" disabled={authSubmitting} className="w-full bg-indigo-600 hover:bg-indigo-500">
            {authSubmitting ? '…' : 'Sign in'}
          </Button>
        </form>
      </div>
    </div>
  );

  // ── Not admin ──
  if (!isAdmin) return (
    <div className="min-h-screen bg-[#0d0f1a] flex items-center justify-center px-4">
      <Helmet><title>Access Denied — ScanoraAI</title><meta name="robots" content="noindex" /></Helmet>
      <div className="max-w-md text-center">
        <div className="inline-flex items-center justify-center w-12 h-12 bg-red-500/15 border border-red-500/30 rounded-xl mb-4">
          <AlertCircle className="w-5 h-5 text-red-400" />
        </div>
        <h1 className="text-xl font-bold text-white mb-2">Admin access required</h1>
        <p className="text-sm text-slate-400 mb-6">Signed in as <span className="text-white">{user?.email}</span>, but this account is not flagged as admin.</p>
        <Button onClick={() => authClient.signOut()} variant="outline" className="border-[#2d2d4e] text-slate-300">
          <LogOut className="w-4 h-4 mr-2" /> Sign out
        </Button>
      </div>
    </div>
  );

  // ── Admin dashboard ──
  const counts = {
    all: orders.length,
    awaiting_credentials: orders.filter(o => o.status === 'awaiting_credentials').length,
    in_progress: orders.filter(o => o.status === 'in_progress').length,
    delivered: orders.filter(o => o.status === 'delivered').length,
    refunded: orders.filter(o => o.status === 'refunded').length,
  };
  const totalRevenue = orders.filter(o => o.status !== 'refunded')
    .reduce((s, o) => s + (o.amountPaid ?? 0), 0);

  const filtered = orders
    .filter(o => statusFilter === 'all' || o.status === statusFilter)
    .filter(o => {
      if (!search) return true;
      const q = search.toLowerCase();
      return (
        o.customerEmail.toLowerCase().includes(q) ||
        (o.customerName ?? '').toLowerCase().includes(q) ||
        o.siteUrl.toLowerCase().includes(q) ||
        o.razorpayOrderId.toLowerCase().includes(q)
      );
    })
    .sort((a, b) => {
      // Priority orders float to top
      if (a.priority && !b.priority) return -1;
      if (!a.priority && b.priority) return 1;
      return 0;
    });

  return (
    <div className="min-h-screen bg-[#0d0f1a] py-8 px-4 sm:px-6">
      <Helmet><title>Orders — ScanoraAI Admin</title><meta name="robots" content="noindex" /></Helmet>

      <div className="max-w-7xl mx-auto">

        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-8">
          <div>
            <h1 className="text-2xl font-bold text-white">Admin Panel</h1>
            <p className="text-sm text-slate-400 mt-1">Signed in as <span className="text-slate-200">{user?.email}</span></p>
          </div>
          <div className="flex items-center gap-2 flex-wrap">
            <Link to="/admin">
              <Button variant="outline" size="sm" className="border-[#2d2d4e] text-slate-300 bg-[#1a1a2e] hover:bg-[#252544]">
                <LayoutDashboard className="w-4 h-4 mr-2" /> Dashboard
              </Button>
            </Link>
            <Link to="/admin/users">
              <Button variant="outline" size="sm" className="border-[#2d2d4e] text-slate-300 bg-[#1a1a2e] hover:bg-[#252544]">
                <Users className="w-4 h-4 mr-2" /> Users
              </Button>
            </Link>
            <Link to="/admin/audit-log">
              <Button variant="outline" size="sm" className="border-[#2d2d4e] text-slate-300 bg-[#1a1a2e] hover:bg-[#252544]">
                <FileSearch className="w-4 h-4 mr-2" /> Audit Log
              </Button>
            </Link>
            <Link to="/admin/database">
              <Button variant="outline" size="sm" className="border-[#2d2d4e] text-slate-300 bg-[#1a1a2e] hover:bg-[#252544]">
                <Database className="w-4 h-4 mr-2" /> Database
              </Button>
            </Link>
            <Button onClick={loadOrders} variant="outline" size="sm" className="border-[#2d2d4e] text-slate-300 bg-[#1a1a2e] hover:bg-[#252544]">
              <RefreshCw className={`w-4 h-4 mr-2 ${loading ? 'animate-spin' : ''}`} /> Refresh
            </Button>
            <Button onClick={() => authClient.signOut()} variant="outline" size="sm" className="border-[#2d2d4e] text-slate-300 bg-[#1a1a2e] hover:bg-[#252544]">
              <LogOut className="w-4 h-4 mr-2" /> Sign out
            </Button>
          </div>
        </div>

        {/* Stats cards */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mb-8">
          <StatCard icon={<ShoppingBag className="w-4 h-4" />} label="Total Orders" value={counts.all} color="indigo" />
          <StatCard icon={<Clock className="w-4 h-4" />} label="In Progress" value={counts.in_progress + counts.awaiting_credentials} color="amber" />
          <StatCard icon={<CheckCheck className="w-4 h-4" />} label="Delivered" value={counts.delivered} color="green" />
          <StatCard icon={<TrendingUp className="w-4 h-4" />} label="Revenue" value={`$${(totalRevenue / 100).toFixed(0)}`} color="purple" />
        </div>

        {/* Filters + search */}
        <div className="flex flex-col sm:flex-row gap-3 mb-4">
          <div className="flex flex-wrap gap-2">
            {(['all', 'awaiting_credentials', 'in_progress', 'delivered', 'refunded'] as const).map(f => (
              <button key={f} onClick={() => setStatusFilter(f)}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition ${
                  statusFilter === f
                    ? 'bg-indigo-500/20 border-indigo-500/40 text-indigo-200'
                    : 'bg-[#1a1a2e] border-[#2d2d4e] text-slate-400 hover:text-slate-200'
                }`}>
                {f.replace(/_/g, ' ')} <span className="opacity-60 ml-1">{counts[f]}</span>
              </button>
            ))}
          </div>
          <div className="relative sm:ml-auto">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-slate-500" />
            <input
              value={search} onChange={e => setSearch(e.target.value)}
              placeholder="Search orders…"
              className="pl-8 pr-3 py-1.5 text-xs rounded-lg bg-[#1a1a2e] border border-[#2d2d4e] text-slate-200 placeholder-slate-600 focus:outline-none focus:border-indigo-500/50 w-full sm:w-56"
            />
          </div>
        </div>

        {/* Bulk action bar */}
        {selected.size > 0 && (
          <div className="flex items-center gap-3 mb-4 p-3 bg-indigo-500/10 border border-indigo-500/30 rounded-xl">
            <span className="text-sm text-indigo-300 font-medium">{selected.size} selected</span>
            <Select value={bulkStatus} onValueChange={v => setBulkStatus(v as OrderStatus)}>
              <SelectTrigger className="h-8 text-xs w-44 bg-[#1a1a2e] border-[#2d2d4e] text-slate-200">
                <SelectValue placeholder="Set status…" />
              </SelectTrigger>
              <SelectContent className="bg-[#1a1a2e] border-[#2d2d4e] text-white">
                <SelectItem value="awaiting_credentials">awaiting credentials</SelectItem>
                <SelectItem value="in_progress">in progress</SelectItem>
                <SelectItem value="delivered">delivered</SelectItem>
                <SelectItem value="refunded">refunded</SelectItem>
              </SelectContent>
            </Select>
            <Button size="sm" onClick={runBulkStatus} disabled={!bulkStatus || bulkLoading}
              className="h-8 text-xs bg-indigo-600 hover:bg-indigo-500">
              {bulkLoading ? '…' : 'Apply'}
            </Button>
            <button onClick={() => setSelected(new Set())} className="ml-auto text-slate-500 hover:text-slate-300">
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        {error && (
          <div className="bg-red-500/10 border border-red-500/30 rounded-lg p-4 text-red-300 text-sm mb-6">{error}</div>
        )}

        {/* Orders table */}
        <div className="bg-[#1a1a2e] border border-[#2d2d4e] rounded-xl overflow-hidden">
          {loading && orders.length === 0 ? (
            <div className="p-12 text-center text-slate-500">Loading orders…</div>
          ) : filtered.length === 0 ? (
            <div className="p-12 text-center text-slate-500">No orders found.</div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-[#0d0f1a] border-b border-[#2d2d4e]">
                  <tr className="text-left text-xs uppercase tracking-wider text-slate-400">
                    <th className="px-3 py-3">
                      <input type="checkbox"
                        checked={selected.size === filtered.length && filtered.length > 0}
                        onChange={toggleSelectAll}
                        className="rounded border-[#2d2d4e] bg-[#0d0f1a] accent-indigo-500"
                      />
                    </th>
                    <th className="px-3 py-3 font-medium w-6"></th>
                    <th className="px-4 py-3 font-medium">Customer</th>
                    <th className="px-4 py-3 font-medium">Site</th>
                    <th className="px-4 py-3 font-medium">Tier / Paid</th>
                    <th className="px-4 py-3 font-medium">Creds</th>
                    <th className="px-4 py-3 font-medium">Status</th>
                    <th className="px-4 py-3 font-medium text-right">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filtered.map(o => (
                    <tr key={o.id}
                      className={`border-b border-[#2d2d4e] hover:bg-[#0d0f1a]/50 transition-colors ${o.priority ? 'bg-amber-500/[0.03]' : ''}`}>
                      <td className="px-3 py-3">
                        <input type="checkbox" checked={selected.has(o.id)} onChange={() => toggleSelect(o.id)}
                          className="rounded border-[#2d2d4e] bg-[#0d0f1a] accent-indigo-500" />
                      </td>
                      {/* Priority star */}
                      <td className="px-3 py-3">
                        <button onClick={() => togglePriority(o.id, o.priority)} title={o.priority ? 'Remove priority' : 'Mark priority'}>
                          <Star className={`w-3.5 h-3.5 transition-colors ${o.priority ? 'fill-amber-400 text-amber-400' : 'text-slate-600 hover:text-amber-400'}`} />
                        </button>
                      </td>
                      <td className="px-4 py-3">
                        <div className="text-white font-medium">{o.customerName ?? '—'}</div>
                        <div className="text-xs text-slate-500">{o.customerEmail}</div>
                        {o.customerPhone && <div className="text-xs text-slate-500">{o.customerPhone}</div>}
                      </td>
                      <td className="px-4 py-3 text-slate-300 max-w-[180px]">
                        <div className="truncate text-xs" title={o.siteUrl}>{o.siteUrl}</div>
                        {o.adminNotes && (
                          <div className="mt-1 text-[10px] text-amber-400/80 flex items-center gap-1 truncate" title={o.adminNotes}>
                            <StickyNote className="w-2.5 h-2.5 shrink-0" />{o.adminNotes}
                          </div>
                        )}
                      </td>
                      <td className="px-4 py-3 text-slate-300">
                        <div className="text-xs">{o.tierName ?? '—'}</div>
                        <div className="text-xs text-slate-500">
                          {o.amountPaid != null && o.currency ? `${(o.amountPaid / 100).toFixed(2)} ${o.currency}` : '—'}
                        </div>
                        <div className="text-[10px] text-slate-600">{o.paidAt ? new Date(o.paidAt).toLocaleDateString() : '—'}</div>
                      </td>
                      <td className="px-4 py-3">
                        <span className={`inline-block px-2 py-0.5 text-[10px] rounded border font-medium ${CRED_COLORS[o.credentialStatus]}`}>
                          {o.credentialStatus}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <Select value={o.status} onValueChange={v => updateStatus(o.id, v as OrderStatus)}>
                          <SelectTrigger className={`h-8 text-xs border ${STATUS_COLORS[o.status]} w-[160px]`}>
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent className="bg-[#1a1a2e] border-[#2d2d4e] text-white">
                            <SelectItem value="awaiting_credentials">awaiting credentials</SelectItem>
                            <SelectItem value="in_progress">in progress</SelectItem>
                            <SelectItem value="delivered">delivered</SelectItem>
                            <SelectItem value="refunded">refunded</SelectItem>
                          </SelectContent>
                        </Select>
                      </td>
                      <td className="px-4 py-3 text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          {/* Notes */}
                          <Button size="sm" variant="outline" title="Admin notes"
                            onClick={() => { setNotesOrderId(o.id); setNotesText(o.adminNotes ?? ''); }}
                            className={`h-8 w-8 p-0 border-[#2d2d4e] bg-[#0d0f1a] hover:bg-[#252544] ${o.adminNotes ? 'text-amber-400' : 'text-slate-500'}`}>
                            <StickyNote className="w-3.5 h-3.5" />
                          </Button>
                          {/* Credentials */}
                          {o.credentialsReceived && (
                            <Button size="sm" variant="outline" onClick={() => viewCredentials(o.id)}
                              className="h-8 text-xs border-[#2d2d4e] text-slate-300 bg-[#0d0f1a] hover:bg-[#252544]">
                              <Eye className="w-3 h-3 mr-1" /> Creds
                            </Button>
                          )}
                          {/* Quick deliver */}
                          {o.status !== 'delivered' && (
                            <Button size="sm" onClick={() => updateStatus(o.id, 'delivered')}
                              className="h-8 text-xs bg-green-600 hover:bg-green-500">
                              <Mail className="w-3 h-3 mr-1" /> Deliver
                            </Button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      {/* Notes modal */}
      <Dialog open={notesOrderId !== null} onOpenChange={open => { if (!open) setNotesOrderId(null); }}>
        <DialogContent className="bg-[#1a1a2e] border-[#2d2d4e] text-white max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2"><StickyNote className="w-4 h-4 text-amber-400" /> Admin Notes</DialogTitle>
            <DialogDescription className="text-slate-400 text-xs">Internal notes — never shown to customers</DialogDescription>
          </DialogHeader>
          <Textarea
            value={notesText}
            onChange={e => setNotesText(e.target.value)}
            placeholder="Add internal notes about this order…"
            rows={5}
            className="bg-[#0d0f1a] border-[#2d2d4e] text-white placeholder-slate-600 resize-none"
          />
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="outline" size="sm" onClick={() => setNotesOrderId(null)} className="border-[#2d2d4e] text-slate-300">Cancel</Button>
            <Button size="sm" onClick={saveNotes} disabled={notesSaving} className="bg-indigo-600 hover:bg-indigo-500">
              {notesSaving ? 'Saving…' : 'Save notes'}
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Credentials modal */}
      <Dialog open={credsOpen} onOpenChange={open => {
        setCredsOpen(open);
        if (!open) { setCreds(null); setShowSecrets(false); setActiveOrderId(null); }
      }}>
        <DialogContent
          className="bg-[#1a1a2e] border-[#2d2d4e] text-white max-w-2xl max-h-[85vh] overflow-y-auto"
          onMouseMove={bumpActivity} onKeyDown={bumpActivity} onScroll={bumpActivity}
        >
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2"><Lock className="w-4 h-4 text-indigo-400" /> Site Credentials</DialogTitle>
            <DialogDescription className="text-slate-400">
              {creds && <>{creds.siteUrl} · Submitted {new Date(creds.submittedAt).toLocaleDateString()}{creds.expiresAt && <> · Expires {new Date(creds.expiresAt).toLocaleDateString()}</>}</>}
            </DialogDescription>
          </DialogHeader>

          {credsLoading && <div className="py-8 text-center text-slate-500">Decrypting…</div>}
          {credsError && <div className="bg-red-500/10 border border-red-500/30 rounded p-3 text-red-300 text-sm">{credsError}</div>}

          {creds && (
            <div className="space-y-4">
              <div className="flex justify-between items-center bg-amber-500/10 border border-amber-500/30 rounded p-3 text-amber-300 text-xs">
                <div className="flex items-center gap-2">
                  <AlertCircle className="w-4 h-4" />
                  Every reveal and copy is audit-logged. Auto-closes in {secondsUntilClose}s.
                </div>
                <button onClick={() => { bumpActivity(); setShowSecrets(s => { const next = !s; if (next) void logCredAction('reveal_all', '*'); return next; }); }}
                  className="flex items-center gap-1 text-amber-200 hover:text-white">
                  {showSecrets ? <><EyeOff className="w-3 h-3" /> Hide</> : <><Eye className="w-3 h-3" /> Reveal</>}
                </button>
              </div>
              <CredSection title="SFTP / Hosting">
                <CredRow label="Host"     value={creds.sftp.host}     show={showSecrets} fieldName="sftp_host"     onAudit={logCredAction} onActivity={bumpActivity} />
                <CredRow label="Port"     value={creds.sftp.port}     show={showSecrets} fieldName="sftp_port"     onAudit={logCredAction} onActivity={bumpActivity} />
                <CredRow label="User"     value={creds.sftp.user}     show={showSecrets} fieldName="sftp_user"     onAudit={logCredAction} onActivity={bumpActivity} />
                <CredRow label="Password" value={creds.sftp.password} show={showSecrets} fieldName="sftp_password" onAudit={logCredAction} onActivity={bumpActivity} sensitive />
                {creds.sftp.sshKey && <CredRow label="SSH Key" value={creds.sftp.sshKey} show={showSecrets} fieldName="sftp_ssh_key" onAudit={logCredAction} onActivity={bumpActivity} sensitive multiline />}
              </CredSection>
              {(creds.wordpress.adminUrl || creds.wordpress.appPassword) && (
                <CredSection title="WordPress">
                  <CredRow label="Admin URL"    value={creds.wordpress.adminUrl}    show={showSecrets} fieldName="wp_admin_url"    onAudit={logCredAction} onActivity={bumpActivity} />
                  <CredRow label="App Password" value={creds.wordpress.appPassword} show={showSecrets} fieldName="wp_app_password" onAudit={logCredAction} onActivity={bumpActivity} sensitive />
                </CredSection>
              )}
              {creds.stagingUrls && (
                <CredSection title="Staging URLs">
                  <CredRow label="URLs" value={creds.stagingUrls} show={showSecrets} fieldName="staging_urls" onAudit={logCredAction} onActivity={bumpActivity} multiline />
                </CredSection>
              )}
              <div className="flex items-center gap-2 text-xs text-green-400 pt-2">
                <CheckCircle2 className="w-4 h-4" /> Customer authorized changes to this site
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}

// ── Sub-components ────────────────────────────────────────────────────────────

function StatCard({ icon, label, value, color }: { icon: React.ReactNode; label: string; value: string | number; color: 'indigo' | 'amber' | 'green' | 'purple' }) {
  const colors = {
    indigo: 'bg-indigo-500/10 border-indigo-500/20 text-indigo-400',
    amber:  'bg-amber-500/10 border-amber-500/20 text-amber-400',
    green:  'bg-green-500/10 border-green-500/20 text-green-400',
    purple: 'bg-purple-500/10 border-purple-500/20 text-purple-400',
  };
  return (
    <div className="bg-[#1a1a2e] border border-[#2d2d4e] rounded-xl p-4">
      <div className={`inline-flex items-center justify-center w-8 h-8 rounded-lg border mb-3 ${colors[color]}`}>{icon}</div>
      <div className="text-2xl font-bold text-white">{value}</div>
      <div className="text-xs text-slate-500 mt-0.5">{label}</div>
    </div>
  );
}

function CredSection({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="bg-[#0d0f1a] border border-[#2d2d4e] rounded-lg p-4">
      <h3 className="text-xs uppercase tracking-wider text-indigo-400 font-semibold mb-3">{title}</h3>
      <div className="space-y-2">{children}</div>
    </div>
  );
}

type AuditAction = 'reveal_field' | 'copy_field' | 'reveal_all' | 'modal_autoclose';

function CredRow({ label, value, show, sensitive, multiline, fieldName, onAudit, onActivity }: {
  label: string; value: string; show: boolean;
  sensitive?: boolean; multiline?: boolean;
  fieldName: string;
  onAudit: (action: AuditAction, field: string) => void;
  onActivity: () => void;
}) {
  const [individuallyRevealed, setIndividuallyRevealed] = useState(false);
  const visible = show || individuallyRevealed;
  if (!value) return null;
  const display = sensitive && !visible ? '••••••••••' : value;
  const copy = () => { onActivity(); void navigator.clipboard?.writeText(value); onAudit('copy_field', fieldName); };
  const toggleReveal = () => { onActivity(); setIndividuallyRevealed(prev => { const next = !prev; if (next) onAudit('reveal_field', fieldName); return next; }); };
  return (
    <div className="flex items-start gap-3 text-sm">
      <div className="w-28 shrink-0 text-slate-500 pt-0.5">{label}</div>
      <div className={`flex-1 font-mono text-xs text-slate-200 break-all ${multiline ? 'whitespace-pre-wrap' : ''}`}>{display}</div>
      <div className="flex items-center gap-2 shrink-0">
        {sensitive && (
          <button onClick={toggleReveal} className="text-slate-500 hover:text-slate-200" title={visible ? 'Hide' : 'Reveal'}>
            {visible ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
          </button>
        )}
        <button onClick={copy} className="text-slate-500 hover:text-slate-200" title="Copy"><Copy className="w-3.5 h-3.5" /></button>
      </div>
    </div>
  );
}

// Suppress unused import warning
const _unused = ChevronDown;
void _unused;
