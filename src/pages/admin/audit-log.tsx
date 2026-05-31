/**
 * /admin/audit-log — Credential access audit log viewer
 * Immutable record of every credential reveal/copy/auto-close action.
 */
import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Helmet } from '@dr.pogodin/react-helmet';
import { authClient } from '@/lib/auth/auth-client';
import { Button } from '@/components/ui/button';
import {
  ArrowLeft, RefreshCw, ShoppingBag, Users, AlertCircle, Eye, Copy,
  Clock, FileSearch, Search, Filter,
} from 'lucide-react';

interface LogRow {
  id: number;
  orderId: number;
  adminUserId: string | null;
  adminEmail: string | null;
  action: string;
  ipAddress: string | null;
  userAgent: string | null;
  viewedAt: string;
  siteUrl: string | null;
  customerEmail: string | null;
}

const ACTION_LABEL: Record<string, { label: string; color: string; icon: React.ReactNode }> = {
  view_credentials:    { label: 'Opened modal',  color: 'bg-indigo-500/15 text-indigo-300 border-indigo-500/30',  icon: <Eye className="w-3 h-3" /> },
  reveal_field:        { label: 'Revealed field', color: 'bg-amber-500/15 text-amber-300 border-amber-500/30',     icon: <Eye className="w-3 h-3" /> },
  reveal_all:          { label: 'Revealed all',   color: 'bg-orange-500/15 text-orange-300 border-orange-500/30',  icon: <Eye className="w-3 h-3" /> },
  copy_field:          { label: 'Copied field',   color: 'bg-purple-500/15 text-purple-300 border-purple-500/30',  icon: <Copy className="w-3 h-3" /> },
  modal_autoclose:     { label: 'Auto-closed',    color: 'bg-slate-500/15 text-slate-400 border-slate-500/30',     icon: <Clock className="w-3 h-3" /> },
};

function formatRelativeTime(iso: string): string {
  const ms = Date.now() - new Date(iso).getTime();
  const secs = Math.floor(ms / 1000);
  if (secs < 60) return `${secs}s ago`;
  const mins = Math.floor(secs / 60);
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  const days = Math.floor(hrs / 24);
  if (days < 7) return `${days}d ago`;
  return new Date(iso).toLocaleDateString();
}

export default function AdminAuditLogPage() {
  const { data: session, isPending } = authClient.useSession();
  const me = session?.user as { id: string; email: string; isAdmin?: boolean } | undefined;
  const isAdmin = me?.isAdmin === true;

  const [logs, setLogs] = useState<LogRow[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [actionFilter, setActionFilter] = useState<string>('all');

  useEffect(() => { if (isAdmin) void load(); }, [isAdmin]);

  async function load() {
    setLoading(true); setError('');
    try {
      const res = await fetch('/api/admin/audit-log?limit=500', { credentials: 'include' });
      const data = await res.json() as { logs?: LogRow[]; error?: string };
      if (!res.ok) { setError(data.error ?? 'Failed to load audit log.'); return; }
      setLogs(data.logs ?? []);
    } catch { setError('Network error.'); }
    finally { setLoading(false); }
  }

  const filtered = useMemo(() => {
    return logs.filter(l => {
      if (actionFilter !== 'all' && l.action !== actionFilter) return false;
      if (!search) return true;
      const q = search.toLowerCase();
      return (
        (l.adminEmail ?? '').toLowerCase().includes(q) ||
        (l.siteUrl ?? '').toLowerCase().includes(q) ||
        (l.customerEmail ?? '').toLowerCase().includes(q) ||
        String(l.orderId).includes(q) ||
        (l.ipAddress ?? '').includes(q)
      );
    });
  }, [logs, search, actionFilter]);

  // Stats
  const stats = useMemo(() => {
    const today = new Date(); today.setHours(0, 0, 0, 0);
    const todayMs = today.getTime();
    const last24 = logs.filter(l => new Date(l.viewedAt).getTime() >= todayMs).length;
    const reveals = logs.filter(l => l.action.startsWith('reveal')).length;
    const copies  = logs.filter(l => l.action === 'copy_field').length;
    const uniqueAdmins = new Set(logs.map(l => l.adminEmail).filter(Boolean)).size;
    return { last24, reveals, copies, uniqueAdmins };
  }, [logs]);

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

  return (
    <div className="min-h-screen bg-[#0d0f1a] py-8 px-4 sm:px-6">
      <Helmet><title>Audit Log — ScanoraAI Admin</title><meta name="robots" content="noindex" /></Helmet>

      <div className="max-w-6xl mx-auto">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-8">
          <div className="flex items-center gap-3">
            <Link to="/admin/orders">
              <button className="text-slate-500 hover:text-slate-300 transition-colors">
                <ArrowLeft className="w-5 h-5" />
              </button>
            </Link>
            <div>
              <h1 className="text-2xl font-bold text-white flex items-center gap-2">
                <FileSearch className="w-6 h-6 text-indigo-400" /> Credential Audit Log
              </h1>
              <p className="text-sm text-slate-400 mt-0.5">Immutable record of every credential access action</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Link to="/admin/orders">
              <Button variant="outline" size="sm" className="border-[#2d2d4e] text-slate-300 bg-[#1a1a2e] hover:bg-[#252544]">
                <ShoppingBag className="w-4 h-4 mr-2" /> Orders
              </Button>
            </Link>
            <Link to="/admin/users">
              <Button variant="outline" size="sm" className="border-[#2d2d4e] text-slate-300 bg-[#1a1a2e] hover:bg-[#252544]">
                <Users className="w-4 h-4 mr-2" /> Users
              </Button>
            </Link>
            <Button onClick={load} variant="outline" size="sm" className="border-[#2d2d4e] text-slate-300 bg-[#1a1a2e] hover:bg-[#252544]">
              <RefreshCw className={`w-4 h-4 mr-2 ${loading ? 'animate-spin' : ''}`} /> Refresh
            </Button>
          </div>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mb-6">
          <StatCard label="Total events" value={logs.length} color="indigo" />
          <StatCard label="Today" value={stats.last24} color="amber" />
          <StatCard label="Reveals" value={stats.reveals} color="orange" />
          <StatCard label="Copies" value={stats.copies} color="purple" />
        </div>

        {/* Filters */}
        <div className="flex flex-col sm:flex-row gap-3 mb-4">
          <div className="flex flex-wrap gap-2">
            {['all', 'view_credentials', 'reveal_field', 'reveal_all', 'copy_field', 'modal_autoclose'].map(f => (
              <button
                key={f}
                onClick={() => setActionFilter(f)}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition ${
                  actionFilter === f
                    ? 'bg-indigo-500/20 border-indigo-500/40 text-indigo-200'
                    : 'bg-[#1a1a2e] border-[#2d2d4e] text-slate-400 hover:text-slate-200'
                }`}
              >
                {f === 'all' ? <><Filter className="w-3 h-3 inline mr-1" /> All</> : (ACTION_LABEL[f]?.label ?? f)}
              </button>
            ))}
          </div>
          <div className="relative sm:ml-auto">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-slate-500" />
            <input
              value={search} onChange={e => setSearch(e.target.value)}
              placeholder="Search admin, site, IP…"
              className="pl-8 pr-3 py-1.5 text-xs rounded-lg bg-[#1a1a2e] border border-[#2d2d4e] text-slate-200 placeholder-slate-600 focus:outline-none focus:border-indigo-500/50 w-full sm:w-64"
            />
          </div>
        </div>

        {error && <div className="bg-red-500/10 border border-red-500/30 rounded-lg p-4 text-red-300 text-sm mb-6">{error}</div>}

        {/* Log table */}
        <div className="bg-[#1a1a2e] border border-[#2d2d4e] rounded-xl overflow-hidden">
          {loading && logs.length === 0 ? (
            <div className="p-12 text-center text-slate-500">Loading audit log…</div>
          ) : filtered.length === 0 ? (
            <div className="p-12 text-center text-slate-500">
              {logs.length === 0 ? 'No credential access events recorded yet.' : 'No events match the current filter.'}
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-[#0d0f1a] border-b border-[#2d2d4e]">
                  <tr className="text-left text-xs uppercase tracking-wider text-slate-400">
                    <th className="px-4 py-3 font-medium">When</th>
                    <th className="px-4 py-3 font-medium">Admin</th>
                    <th className="px-4 py-3 font-medium">Action</th>
                    <th className="px-4 py-3 font-medium">Order / Site</th>
                    <th className="px-4 py-3 font-medium">IP</th>
                  </tr>
                </thead>
                <tbody>
                  {filtered.map(l => {
                    const meta = ACTION_LABEL[l.action] ?? { label: l.action, color: 'bg-slate-500/15 text-slate-400 border-slate-500/30', icon: null };
                    return (
                      <tr key={l.id} className="border-b border-[#2d2d4e] hover:bg-[#0d0f1a]/50">
                        <td className="px-4 py-3 whitespace-nowrap">
                          <div className="text-slate-200 text-xs">{formatRelativeTime(l.viewedAt)}</div>
                          <div className="text-slate-600 text-[10px]">{new Date(l.viewedAt).toLocaleString()}</div>
                        </td>
                        <td className="px-4 py-3">
                          <div className="text-slate-200 text-xs">{l.adminEmail ?? <span className="text-slate-600">unknown</span>}</div>
                        </td>
                        <td className="px-4 py-3">
                          <span className={`inline-flex items-center gap-1 px-2 py-0.5 text-[10px] rounded border font-medium ${meta.color}`}>
                            {meta.icon}{meta.label}
                          </span>
                        </td>
                        <td className="px-4 py-3">
                          <div className="text-slate-200 text-xs">#{l.orderId}</div>
                          <div className="text-slate-600 text-[10px] truncate max-w-[220px]" title={l.siteUrl ?? ''}>
                            {l.siteUrl ?? '—'}
                          </div>
                        </td>
                        <td className="px-4 py-3">
                          <code className="text-slate-500 text-[11px] font-mono">{l.ipAddress ?? '—'}</code>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>

        <p className="text-center text-xs text-slate-600 mt-4">
          Showing the most recent {Math.min(logs.length, 500)} events. Older events are retained but not displayed here.
        </p>
      </div>
    </div>
  );
}

function StatCard({ label, value, color }: { label: string; value: number; color: 'indigo' | 'amber' | 'orange' | 'purple' }) {
  const colors = {
    indigo: 'bg-indigo-500/10 border-indigo-500/20 text-indigo-400',
    amber:  'bg-amber-500/10 border-amber-500/20 text-amber-400',
    orange: 'bg-orange-500/10 border-orange-500/20 text-orange-400',
    purple: 'bg-purple-500/10 border-purple-500/20 text-purple-400',
  };
  return (
    <div className="bg-[#1a1a2e] border border-[#2d2d4e] rounded-xl p-4">
      <div className={`text-2xl font-bold text-white`}>{value}</div>
      <div className={`text-xs mt-1 ${colors[color].split(' ').find(c => c.startsWith('text-'))}`}>{label}</div>
    </div>
  );
}
